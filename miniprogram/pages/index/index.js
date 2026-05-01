const storage = require('../../utils/storage');
const { request, unwrapRecommendations } = require('../../utils/request');
const {
  demoAnalysisInput,
  demoPreferences,
  demoRecommendations
} = require('../../services/fallbackData');

const { KEYS } = storage;

Page({
  data: {
    sampleLoading: false,
    quickLoading: false,
    provinces: [{ code: 'guangdong', name: '广东' }],
    provinceNames: ['广东'],
    subjectTypes: ['物理类', '历史类', '理科', '文科'],
    quick: {
      province: '广东',
      provinceCode: 'guangdong',
      provinceName: '广东',
      subjectType: '物理类',
      score: ''
    },
    actions: [
      { key: 'recommend', icon: '荐', title: '智能推荐', desc: '根据分数生成冲稳保方案' },
      { key: 'school', icon: '校', title: '查学校', desc: '查看院校录取趋势' },
      { key: 'major', icon: '专', title: '查专业', desc: '了解专业要求和风险' },
      { key: 'scheme', icon: '表', title: '我的方案', desc: '管理参考志愿表' }
    ]
  },
  onLoad() {
    const cached = storage.get(KEYS.recentInput, null);
    if (cached && cached.score) {
      this.setData({
        'quick.score': cached.score,
        'quick.subjectType': cached.subjectType || '物理类',
        'quick.province': cached.province || '广东',
        'quick.provinceCode': cached.provinceCode || 'guangdong',
        'quick.provinceName': cached.provinceName || '广东'
      });
    }
    request({ url: '/provinces', loading: false, timeout: 5000 })
      .then((rows) => {
        if (Array.isArray(rows) && rows.length) {
          this.setData({ provinces: rows, provinceNames: rows.map((p) => p.name) });
        }
      })
      .catch(() => {});
  },
  start() {
    wx.navigateTo({ url: '/pages/input/input' });
  },
  onProvince(e) {
    const province = this.data.provinces[Number(e.detail.value)];
    this.setData({
      'quick.province': province.name,
      'quick.provinceCode': province.code,
      'quick.provinceName': province.name
    });
  },
  onSubject(e) {
    this.setData({ 'quick.subjectType': this.data.subjectTypes[Number(e.detail.value)] });
  },
  onScore(e) {
    this.setData({ 'quick.score': e.detail.value });
  },
  saveFallback(input, message) {
    storage.set(KEYS.recentInput, demoAnalysisInput);
    storage.set(KEYS.latestAnalysisInput, demoAnalysisInput);
    storage.set(KEYS.userPreferences, demoPreferences);
    storage.set(KEYS.latestRecommendations, demoRecommendations);
    if (message) wx.showToast({ title: message, icon: 'none' });
    wx.switchTab({ url: '/pages/recommend/recommend' });
  },
  saveAndRequest(input, preferences, loadingKey) {
    storage.set(KEYS.recentInput, input);
    storage.set(KEYS.latestAnalysisInput, input);
    storage.set(KEYS.userPreferences, preferences);
    this.setData({ [loadingKey]: true });
    request({
      url: '/recommendations',
      method: 'POST',
      data: { ...input, preferences },
      loading: false,
      timeout: 8000
    })
      .then((res) => {
        const data = unwrapRecommendations(res) || res;
        const items = data.items || [];
        const groups = data.groups || {};
        const total = items.length || (groups.sprint || []).length + (groups.stable || []).length + (groups.safe || []).length;
        if (!total) {
          this.saveFallback(demoAnalysisInput, '已使用演示数据生成参考方案');
          return;
        }
        storage.set(KEYS.latestRecommendations, data);
        wx.switchTab({ url: '/pages/recommend/recommend' });
      })
      .catch(() => {
        this.saveFallback(demoAnalysisInput, '已使用演示数据生成参考方案');
      })
      .finally(() => this.setData({ [loadingKey]: false }));
  },
  quickAnalyze() {
    const score = Number(this.data.quick.score);
    if (!this.data.quick.score) return wx.showToast({ title: '请输入分数', icon: 'none' });
    if (!Number.isFinite(score) || score < 0 || score > 750) {
      return wx.showToast({ title: '请输入有效分数', icon: 'none' });
    }
    let input = {
      ...demoAnalysisInput,
      province: this.data.quick.province,
      provinceCode: this.data.quick.provinceCode,
      provinceName: this.data.quick.provinceName,
      subjectType: this.data.quick.subjectType,
      score,
      rank: undefined
    };
    if (input.provinceName !== '广东' || input.subjectType !== '物理类') {
      wx.showToast({ title: '当前演示数据暂支持广东物理类', icon: 'none' });
      input = demoAnalysisInput;
    }
    this.saveAndRequest(input, demoPreferences, 'quickLoading');
  },
  viewSample() {
    this.saveAndRequest(demoAnalysisInput, demoPreferences, 'sampleLoading');
  },
  onActionSelect(e) {
    const key = e.detail.key;
    if (key === 'recommend') return wx.switchTab({ url: '/pages/recommend/recommend' });
    if (key === 'school') return wx.navigateTo({ url: '/pages/schoolList/schoolList' });
    if (key === 'major') return wx.navigateTo({ url: '/pages/majorList/majorList' });
    if (key === 'scheme') return wx.switchTab({ url: '/pages/scheme/scheme' });
  }
});

