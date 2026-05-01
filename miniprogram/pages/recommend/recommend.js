const storage = require('../../utils/storage');
const { request, unwrapRecommendations } = require('../../utils/request');
const {
  demoAnalysisInput,
  demoPreferences,
  demoRecommendations
} = require('../../services/fallbackData');

const { KEYS } = storage;

function itemKey(item) {
  return `${item.schoolId || ''}_${item.majorId || ''}_${item.majorGroupCode || ''}`;
}

function normalizeRecommendation(raw) {
  const data = unwrapRecommendations(raw) || {};
  const groups = data.groups || {};
  let items = data.items || [];
  if (!items.length && groups) {
    items = [...(groups.sprint || []), ...(groups.stable || []), ...(groups.safe || [])];
  }
  const normalizedItems = items.map((item) => ({ ...item, key: itemKey(item) }));
  const normalizedGroups = {
    sprint: groups.sprint || normalizedItems.filter((item) => item.riskType === 'sprint' || item.riskType === 'high_sprint'),
    stable: groups.stable || normalizedItems.filter((item) => item.riskType === 'stable'),
    safe: groups.safe || normalizedItems.filter((item) => item.riskType === 'safe')
  };
  const totalCount = normalizedGroups.sprint.length + normalizedGroups.stable.length + normalizedGroups.safe.length;
  return {
    ...data,
    groups: normalizedGroups,
    items: normalizedItems,
    summary: {
      ...(data.summary || {}),
      totalCount: data.summary && data.summary.totalCount !== undefined ? data.summary.totalCount : totalCount
    }
  };
}

function countGroups(data) {
  const groups = data && data.groups ? data.groups : {};
  return {
    all: (groups.sprint || []).length + (groups.stable || []).length + (groups.safe || []).length,
    sprint: (groups.sprint || []).length,
    stable: (groups.stable || []).length,
    safe: (groups.safe || []).length
  };
}

function normalizeInput(input = {}) {
  return {
    ...demoAnalysisInput,
    ...input,
    provinceName: input.provinceName || (input.province === 'guangdong' ? '广东' : input.province) || '广东',
    province: input.province || input.provinceCode || demoAnalysisInput.province
  };
}

Page({
  data: {
    loading: false,
    error: '',
    summary: null,
    displayInput: demoAnalysisInput,
    strategyShort: '均衡型参考方案',
    dataStatus: 'mock/sample 演示数据',
    rawItems: [],
    items: [],
    keyword: '',
    activeTab: 'all',
    cityFilter: '',
    cityOptions: [{ label: '全部城市', value: '' }],
    sortDesc: true,
    sortLabel: '概率从高到低',
    addedMap: {},
    counts: { all: 0, sprint: 0, stable: 0, safe: 0 },
    tabCounts: { all: 0, sprint: 0, stable: 0, safe: 0 },
    tabs: [
      { key: 'all', label: '全部' },
      { key: 'sprint', label: '冲刺' },
      { key: 'stable', label: '稳妥' },
      { key: 'safe', label: '保底' }
    ]
  },
  onLoad() {
    this.bootstrap();
  },
  onShow() {
    this.refreshAddedMap();
  },
  bootstrap() {
    const cached = normalizeRecommendation(storage.get(KEYS.latestRecommendations, null));
    if (countGroups(cached).all > 0) {
      this.applyData(cached, storage.get(KEYS.latestAnalysisInput, demoAnalysisInput), '缓存数据');
      return;
    }
    const input = storage.get(KEYS.latestAnalysisInput, storage.get(KEYS.recentInput, demoAnalysisInput));
    this.requestRecommendations(input, 'user-api');
  },
  useFallback(input, reason) {
    const normalized = normalizeRecommendation(demoRecommendations);
    const displayInput = normalizeInput(input || demoAnalysisInput);
    storage.set(KEYS.latestAnalysisInput, displayInput);
    storage.set(KEYS.latestRecommendations, normalized);
    this.applyData(normalized, displayInput, 'fallback-local');
    if (reason) wx.showToast({ title: reason, icon: 'none' });
  },
  requestRecommendations(input, source) {
    const normalizedInput = normalizeInput(input);
    const preferences = storage.get(KEYS.userPreferences, demoPreferences);
    this.setData({ loading: true, error: '', displayInput: normalizedInput });
    storage.set(KEYS.latestAnalysisInput, normalizedInput);
    request({
      url: '/recommendations',
      method: 'POST',
      data: { ...normalizedInput, preferences },
      loading: false,
      timeout: 8000
    })
      .then((res) => {
        const data = normalizeRecommendation(res);
        const total = countGroups(data).all;
        if (!total) {
          this.useFallback(demoAnalysisInput, '当前条件暂无结果，已使用演示数据');
          return;
        }
        storage.set(KEYS.latestRecommendations, data);
        this.applyData(data, normalizedInput, source === 'user-api' ? 'user-api' : 'demo-api');
      })
      .catch(() => {
        this.useFallback(demoAnalysisInput, '已使用演示数据生成参考方案');
      })
      .finally(() => this.setData({ loading: false }));
  },
  applyData(data, input, dataStatus) {
    const rawItems = (data.items || []).map((item) => ({ ...item, key: item.key || itemKey(item) }));
    const cities = ['', ...Array.from(new Set(rawItems.map((item) => item.city).filter(Boolean)))];
    const counts = countGroups(data);
    const summary = data.summary || {};
    this.setData({
      summary,
      displayInput: normalizeInput(input),
      strategyShort: summary.strategy ? summary.strategy.replace('方案：', '') : '均衡型参考方案',
      dataStatus: dataStatus === 'fallback-local' ? '本地演示数据' : (dataStatus === 'user-api' ? '用户测算' : dataStatus),
      rawItems,
      counts,
      tabCounts: counts,
      cityOptions: cities.map((city) => ({ label: city || '全部城市', value: city })),
      error: ''
    }, () => {
      this.refreshAddedMap();
      this.applyFilter();
    });
  },
  refreshAddedMap() {
    const scheme = storage.get(KEYS.volunteerSchemeItems, []);
    const addedMap = {};
    scheme.forEach((item) => { addedMap[itemKey(item)] = true; });
    this.setData({ addedMap });
  },
  reload() {
    this.requestRecommendations(storage.get(KEYS.latestAnalysisInput, demoAnalysisInput), 'user-api');
  },
  loadSample() {
    storage.set(KEYS.userPreferences, demoPreferences);
    this.requestRecommendations(demoAnalysisInput, 'demo-api');
  },
  onTab(e) {
    this.setData({ activeTab: e.currentTarget.dataset.key }, this.applyFilter);
  },
  onKeyword(e) {
    this.setData({ keyword: e.detail || '' }, this.applyFilter);
  },
  toggleSort() {
    this.setData({
      sortDesc: !this.data.sortDesc,
      sortLabel: this.data.sortDesc ? '概率从低到高' : '概率从高到低'
    }, this.applyFilter);
  },
  onCity(e) {
    this.setData({ cityFilter: e.currentTarget.dataset.value || '' }, this.applyFilter);
  },
  applyFilter() {
    const keyword = (this.data.keyword || '').trim();
    let items = this.data.rawItems.filter((item) => {
      if (this.data.activeTab === 'sprint' && !(item.riskType === 'sprint' || item.riskType === 'high_sprint')) return false;
      if (this.data.activeTab !== 'all' && this.data.activeTab !== 'sprint' && item.riskType !== this.data.activeTab) return false;
      if (this.data.cityFilter && item.city !== this.data.cityFilter) return false;
      if (keyword) {
        const text = `${item.city || ''}${item.majorName || ''}${item.schoolLevel || ''}${item.schoolName || ''}`;
        if (!text.includes(keyword)) return false;
      }
      return true;
    });
    items = items.sort((a, b) => this.data.sortDesc ? (b.probability || 0) - (a.probability || 0) : (a.probability || 0) - (b.probability || 0));
    this.setData({ items });
  },
  addToScheme(e) {
    const item = { ...e.detail, key: itemKey(e.detail) };
    const scheme = storage.get(KEYS.volunteerSchemeItems, []);
    if (!scheme.find((x) => itemKey(x) === item.key)) {
      scheme.push(item);
      storage.set(KEYS.volunteerSchemeItems, scheme);
      this.setData({ [`addedMap.${item.key}`]: true });
      wx.showToast({ title: '已加入参考方案', icon: 'success' });
      return;
    }
    wx.showToast({ title: '已在参考方案中', icon: 'none' });
  }
});

