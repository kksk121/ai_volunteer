const storage = require('../../utils/storage');
const { request } = require('../../utils/request');
const {
  DEFAULT_ANALYSIS_INPUT,
  DEFAULT_PREFERENCES
} = require('../../constants/demoConfig');
const {
  demoAnalysisInput,
  demoPreferences,
  demoRecommendations
} = require('../../services/fallbackData');
const { normalizeRecommendationItem } = require('../../utils/recommendationFormat');

const { KEYS } = storage;

function show(value, fallback = '待补充') {
  return value === undefined || value === null || value === '' ? fallback : value;
}

function itemKey(item) {
  return `${item.schoolId || ''}_${item.majorId || ''}_${item.majorGroupCode || ''}`;
}

function normalizeItem(item = {}) {
  const normalized = normalizeRecommendationItem(item);
  const minRanks = normalized.minRanks;
  return {
    ...normalized,
    key: item.key || itemKey(item),
    minRanks,
    minRanksText: minRanks.length ? minRanks.join(' / ') : '待补充'
  };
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
  if (items.length && c.sprint / items.length > 0.45) list.push('冲刺志愿比例偏高，建议增加相对稳妥和保底志愿。');
  if (!list.length) list.push('当前参考方案结构相对均衡，仍需结合招生章程和当年计划辅助判断。');
  return list;
}

Page({
  data: {
    items: [],
    counts: { sprint: 0, stable: 0, safe: 0 },
    warnings: [],
    headerText: '浙江 · 普通类 · 2025 参考方案'
  },
  onLoad() {
    this.refresh();
  },
  onShow() {
    this.refresh();
  },
  refresh() {
    try {
      const cachedInput = storage.get(KEYS.latestAnalysisInput, DEFAULT_ANALYSIS_INPUT);
      const input = cachedInput.province === '浙江' || cachedInput.provinceName === '浙江' ? cachedInput : DEFAULT_ANALYSIS_INPUT;
      const items = storage.get(KEYS.volunteerSchemeItems, []).map(normalizeItem);
      this.setData({
        items,
        counts: count(items),
        warnings: warnings(items),
        headerText: `${input.provinceName || input.province || '浙江'} · ${input.subjectType || '普通类'} · ${input.year || 2025} 参考方案`
      });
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
        title: '我的浙江参考方案',
        ...input,
        items: this.data.items
      },
      timeout: 30000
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
    storage.set(KEYS.userPreferences, { ...DEFAULT_PREFERENCES, ...demoPreferences });
    storage.set(KEYS.latestRecommendations, { ...demoRecommendations, fetchedAt: Date.now() });
    wx.switchTab({ url: '/pages/recommend/recommend' });
  }
});
