const storage = require('../../utils/storage');
const { request } = require('../../utils/request');
const {
  demoAnalysisInput,
  demoPreferences,
  demoRecommendations
} = require('../../services/fallbackData');

const { KEYS } = storage;

function itemKey(item) {
  return `${item.schoolId || ''}_${item.majorId || ''}_${item.majorGroupCode || ''}`;
}

function count(items) {
  return {
    sprint: items.filter((item) => item.riskType === 'sprint' || item.riskType === 'high_sprint').length,
    stable: items.filter((item) => item.riskType === 'stable').length,
    safe: items.filter((item) => item.riskType === 'safe').length
  };
}

function warnings(items) {
  const c = count(items);
  const list = [];
  if (c.safe === 0) list.push('当前保底志愿偏少，建议增加风险较低的学校或专业。');
  if (items.length && c.sprint / items.length > 0.45) list.push('冲刺志愿比例偏高，建议增加稳妥和保底志愿。');
  if (!list.length) list.push('当前参考方案结构相对均衡，仍需结合官方招生计划判断。');
  return list;
}

Page({
  data: {
    items: [],
    counts: { sprint: 0, stable: 0, safe: 0 },
    warnings: []
  },
  onLoad() {
    this.refresh();
  },
  onShow() {
    this.refresh();
  },
  refresh() {
    try {
      const items = storage.get(KEYS.volunteerSchemeItems, []).map((item) => ({ ...item, key: itemKey(item) }));
      this.setData({ items, counts: count(items), warnings: warnings(items) });
    } catch (e) {
      this.setData({ items: [], counts: { sprint: 0, stable: 0, safe: 0 }, warnings: [] });
    }
  },
  persist(items) {
    storage.set(KEYS.volunteerSchemeItems, items);
    this.refresh();
  },
  moveUp(e) {
    const index = Number(e.currentTarget.dataset.index);
    if (index <= 0) return;
    const items = [...this.data.items];
    [items[index - 1], items[index]] = [items[index], items[index - 1]];
    this.persist(items);
  },
  moveDown(e) {
    const index = Number(e.currentTarget.dataset.index);
    if (index >= this.data.items.length - 1) return;
    const items = [...this.data.items];
    [items[index + 1], items[index]] = [items[index], items[index + 1]];
    this.persist(items);
  },
  removeItem(e) {
    const index = Number(e.currentTarget.dataset.index);
    wx.showModal({
      title: '删除志愿项',
      content: '确认从参考方案中删除这一项吗？',
      success: (res) => {
        if (res.confirm) {
          const items = this.data.items.filter((_, i) => i !== index);
          this.persist(items);
          wx.showToast({ title: '已删除', icon: 'success' });
        }
      }
    });
  },
  clearScheme() {
    wx.showModal({
      title: '清空参考方案',
      content: '确认清空当前已加入的志愿项吗？',
      success: (res) => {
        if (res.confirm) {
          this.persist([]);
          wx.showToast({ title: '已清空', icon: 'success' });
        }
      }
    });
  },
  save() {
    if (!this.data.items.length) return;
    if (!storage.get(KEYS.privacyAgreed, false)) {
      storage.set(KEYS.volunteerSchemeItems, this.data.items);
      return wx.showToast({ title: '已保存到本地设备', icon: 'success' });
    }
    const input = storage.get(KEYS.latestAnalysisInput, {});
    request({
      url: '/schemes',
      method: 'POST',
      data: {
        userId: 'anonymous_or_openid',
        title: '我的参考志愿方案',
        ...input,
        items: this.data.items
      }
    })
      .then(() => wx.showToast({ title: '已保存', icon: 'success' }))
      .catch(() => wx.showToast({ title: '已保存到本地设备', icon: 'success' }));
  },
  exportImage() {
    wx.showToast({ title: '导出图片开发中', icon: 'none' });
  },
  goRecommend() {
    wx.switchTab({ url: '/pages/recommend/recommend' });
  },
  viewSample() {
    storage.set(KEYS.latestAnalysisInput, demoAnalysisInput);
    storage.set(KEYS.recentInput, demoAnalysisInput);
    storage.set(KEYS.userPreferences, demoPreferences);
    request({ url: '/recommendations', method: 'POST', data: { ...demoAnalysisInput, preferences: demoPreferences }, loading: false })
      .then((data) => {
        storage.set(KEYS.latestRecommendations, data);
        wx.switchTab({ url: '/pages/recommend/recommend' });
      })
      .catch(() => {
        storage.set(KEYS.latestRecommendations, demoRecommendations);
        wx.showToast({ title: '当前使用演示数据', icon: 'none' });
        wx.switchTab({ url: '/pages/recommend/recommend' });
      });
  }
});

