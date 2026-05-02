const storage = require('../../utils/storage');
const { request } = require('../../utils/request');
const { normalizeRecommendationResponse } = require('../../utils/apiResponse');
const { normalizeRecommendationItem } = require('../../utils/recommendationFormat');
const { DEBUG } = require('../../config/index');
const {
  DEFAULT_ANALYSIS_INPUT,
  DEFAULT_PREFERENCES
} = require('../../constants/demoConfig');
const {
  demoAnalysisInput,
  demoPreferences,
  demoRecommendations
} = require('../../services/fallbackData');

const { KEYS } = storage;

function debugLog(...args) {
  if (DEBUG) console.log(...args);
}

function itemKey(item) {
  return `${item.schoolId || ''}_${item.majorId || ''}_${item.majorGroupCode || ''}`;
}

function countGroups(data) {
  const groups = data && data.groups ? data.groups : {};
  return {
    all: (data && data.items ? data.items.length : 0) || (groups.sprint || []).length + (groups.stable || []).length + (groups.safe || []).length,
    sprint: (groups.sprint || []).length,
    stable: (groups.stable || []).length,
    safe: (groups.safe || []).length
  };
}

function sourceFromDataStatus(dataStatus) {
  if (dataStatus === 'historical_demo') return 'api_historical_demo';
  if (dataStatus === 'fallback_local') return 'fallback_local';
  return 'api_cross_year_history';
}

function sourceTitle(sourceStatus) {
  return {
    api_cross_year_history: '真实接口 · 跨年历史推荐',
    api_historical_demo: '接口演示 · 同年历史回退',
    fallback_local: '本地演示数据'
  }[sourceStatus] || '真实接口 · 跨年历史推荐';
}

function sourceDesc(sourceStatus) {
  return {
    api_cross_year_history: '基于浙江 2022-2024 官方历史投档位次 + 2025 派生招生计划。',
    api_historical_demo: '当前历史数据不足，使用同年历史结果演示。',
    fallback_local: '后端暂不可用，当前数据仅用于流程展示。'
  }[sourceStatus] || '基于浙江 2022-2024 官方历史投档位次 + 2025 派生招生计划。';
}

function normalizeData(parsed, sourceOverride) {
  const summary = parsed.summary || {};
  const dataStatus = summary.dataStatus || (sourceOverride === 'fallback_local' ? 'fallback_local' : 'cross_year_history');
  const sourceStatus = sourceOverride || sourceFromDataStatus(dataStatus);
  const items = (parsed.items || []).map((item) => normalizeRecommendationItem({
    ...item,
    historyDataStatus: item.historyDataStatus || dataStatus,
    dataStatus: item.dataStatus || dataStatus
  })).map((item) => ({ ...item, key: item.key || itemKey(item) }));
  const groups = {
    sprint: items.filter((item) => item.riskType === 'sprint' || item.riskType === 'high_sprint'),
    stable: items.filter((item) => item.riskType === 'stable'),
    safe: items.filter((item) => item.riskType === 'safe')
  };
  const groupCounts = {
    sprint: groups.sprint.length,
    stable: groups.stable.length,
    safe: groups.safe.length
  };
  return {
    summary: {
      ...summary,
      dataStatus,
      totalCount: summary.totalCount !== undefined ? summary.totalCount : items.length,
      returnedCount: summary.returnedCount !== undefined ? summary.returnedCount : items.length,
      groupCounts
    },
    groups,
    items,
    source: sourceStatus === 'fallback_local' ? 'fallback' : 'api',
    sourceStatus,
    fetchedAt: Date.now()
  };
}

function normalizeInput(input = {}) {
  const merged = { ...DEFAULT_ANALYSIS_INPUT, ...input };
  if (merged.province !== DEFAULT_ANALYSIS_INPUT.province && merged.provinceName !== DEFAULT_ANALYSIS_INPUT.province) {
    return { ...DEFAULT_ANALYSIS_INPUT };
  }
  return {
    ...merged,
    provinceName: merged.provinceName || merged.province || DEFAULT_ANALYSIS_INPUT.province,
    province: merged.province || merged.provinceName || DEFAULT_ANALYSIS_INPUT.province
  };
}

function isZhejiangInput(input) {
  return input && (input.province === DEFAULT_ANALYSIS_INPUT.province || input.provinceName === DEFAULT_ANALYSIS_INPUT.province);
}

Page({
  data: {
    loading: false,
    loadingText: '正在基于浙江历史数据生成参考方案，可能需要数秒...',
    error: '',
    summary: null,
    displayInput: DEFAULT_ANALYSIS_INPUT,
    strategyShort: '均衡型参考方案',
    dataStatus: '',
    sourceStatus: '',
    dataStatusTitle: '',
    dataStatusText: '',
    domainBlocked: false,
    domainBlockedMessage: '',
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
  onLoad(options = {}) {
    this.bootstrap(options);
  },
  onShow() {
    this.refreshAddedMap();
  },
  bootstrap(options = {}) {
    if (options.forceRefresh === '1') {
      storage.remove(KEYS.latestRecommendations);
    }
    const latestInput = storage.get(KEYS.latestAnalysisInput, null);
    const recentInput = storage.get(KEYS.recentInput, null);
    const input = isZhejiangInput(latestInput)
      ? latestInput
      : (isZhejiangInput(recentInput) ? recentInput : DEFAULT_ANALYSIS_INPUT);
    this.requestRecommendations(input);
  },
  useFallback(input, reason) {
    const domainBlocked = !!(reason && reason.domainBlocked);
    const reasonText = typeof reason === 'string' ? reason : (reason && reason.message) || 'request fail';
    debugLog('[recommend:useFallback]', reasonText);
    const parsed = normalizeRecommendationResponse(demoRecommendations);
    const normalized = normalizeData(parsed, 'fallback_local');
    const displayInput = normalizeInput(input || demoAnalysisInput);
    storage.set(KEYS.latestAnalysisInput, displayInput);
    storage.set(KEYS.latestRecommendations, normalized);
    this.setData({
      domainBlocked,
      domainBlockedMessage: domainBlocked
        ? '当前微信开发者工具未放开本地请求，所以无法访问 http://127.0.0.1:3000。已临时使用本地演示数据展示流程。'
        : ''
    });
    this.applyData(normalized, displayInput);
    if (reasonText) wx.showToast({ title: domainBlocked ? '本地请求被拦截' : '后端暂不可用，已切换本地演示数据', icon: 'none' });
  },
  requestRecommendations(input) {
    const normalizedInput = normalizeInput(input);
    const preferences = storage.get(KEYS.userPreferences, DEFAULT_PREFERENCES);
    debugLog('[recommend:input]', { ...normalizedInput, preferences });
    this.setData({ loading: true, error: '', displayInput: normalizedInput, domainBlocked: false, domainBlockedMessage: '' });
    storage.set(KEYS.latestAnalysisInput, normalizedInput);
    request({
      url: '/recommendations',
      method: 'POST',
      data: { ...normalizedInput, preferences },
      loading: false,
      timeout: 30000
    })
      .then((res) => {
        const parsed = normalizeRecommendationResponse(res);
        debugLog('[recommend:apiResult]', parsed);
        if (!parsed.ok) {
          this.useFallback(normalizedInput, parsed.message || '返回结构无法识别');
          return;
        }
        const total = countGroups(parsed).all;
        if (!total) {
          this.useFallback(normalizedInput, 'API 返回 items 和 groups 均为空');
          return;
        }
        const data = normalizeData(parsed);
        const dataStatus = data.summary.dataStatus;
        debugLog('[recommend:dataStatus]', dataStatus);
        const summaryRank = data.summary && data.summary.rank ? Number(data.summary.rank) : normalizedInput.rank;
        const finalInput = summaryRank ? { ...normalizedInput, rank: summaryRank } : normalizedInput;
        storage.set(KEYS.latestAnalysisInput, finalInput);
        storage.set(KEYS.latestRecommendations, data);
        this.applyData(data, finalInput);
      })
      .catch((err) => {
        this.useFallback(normalizedInput, err || 'request fail');
      })
      .finally(() => this.setData({ loading: false }));
  },
  applyData(data, input) {
    const rawItems = (data.items || []).map((item) => ({ ...item, key: item.key || itemKey(item) }));
    const cities = ['', ...Array.from(new Set(rawItems.map((item) => item.city).filter((city) => city && city !== '待补充')))];
    const counts = countGroups(data);
    const summary = data.summary || {};
    const dataStatus = summary.dataStatus || data.dataStatus || 'cross_year_history';
    const sourceStatus = data.sourceStatus || sourceFromDataStatus(dataStatus);
    const displayInput = normalizeInput({
      ...input,
      score: summary.score || input.score,
      rank: summary.rank || input.rank
    });
    this.setData({
      summary,
      displayInput,
      strategyShort: summary.strategy ? String(summary.strategy).replace('方案：', '') : '均衡型参考方案',
      dataStatus,
      sourceStatus,
      dataStatusTitle: sourceTitle(sourceStatus),
      dataStatusText: `${sourceStatus} · ${sourceDesc(sourceStatus)}`,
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
    storage.remove(KEYS.latestRecommendations);
    this.requestRecommendations(storage.get(KEYS.latestAnalysisInput, DEFAULT_ANALYSIS_INPUT));
  },
  clearRecommendationCache() {
    storage.remove(KEYS.latestRecommendations);
    wx.showToast({ title: '已清除推荐缓存', icon: 'success' });
    this.reload();
  },
  showDomainHelp() {
    wx.showModal({
      title: '本地请求配置说明',
      content: '开发环境请求本地后端时，请在微信开发者工具「详情 → 本地设置」勾选「不校验合法域名、web-view、TLS 版本以及 HTTPS 证书」，然后清缓存并重新编译。正式上线必须使用 HTTPS 后端并配置 request 合法域名。',
      showCancel: false
    });
  },
  loadSample() {
    storage.set(KEYS.userPreferences, demoPreferences);
    this.useFallback(demoAnalysisInput, '手动切换本地演示数据');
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
    const source = e.detail || {};
    const item = {
      ...normalizeRecommendationItem({
        ...source,
        dataStatus: source.historyDataStatus || this.data.dataStatus || 'cross_year_history'
      })
    };
    item.key = itemKey(item);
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
