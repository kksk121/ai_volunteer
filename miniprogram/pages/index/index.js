const storage = require('../../utils/storage');
const { request, unwrap } = require('../../utils/request');
const { normalizeRecommendationResponse } = require('../../utils/apiResponse');
const { DEBUG } = require('../../config/index');
const {
  DEFAULT_ANALYSIS_INPUT,
  DEFAULT_PREFERENCES,
  DEFAULT_PROVINCE,
  DEFAULT_PROVINCE_CODE,
  DEFAULT_SUBJECT_TYPE,
  DEFAULT_SCORE,
  DEFAULT_BATCH,
  DEFAULT_YEAR,
  DEFAULT_RISK_PREFERENCE
} = require('../../constants/demoConfig');
const {
  demoAnalysisInput,
  demoPreferences,
  demoRecommendations
} = require('../../services/fallbackData');

const { KEYS } = storage;

function countRecommendations(data) {
  const items = data && data.items ? data.items : [];
  const groups = data && data.groups ? data.groups : {};
  return items.length || (groups.sprint || []).length + (groups.stable || []).length + (groups.safe || []).length;
}

function dataSourceFromStatus(dataStatus) {
  if (dataStatus === 'historical_demo') return 'api_historical_demo';
  if (dataStatus === 'fallback_local') return 'fallback_local';
  return 'api_cross_year_history';
}

function debugLog(...args) {
  if (DEBUG) console.log(...args);
}

function extractRank(res) {
  const data = unwrap(res) || res || {};
  return Number(data.rank || data.minRank || (data.summary && data.summary.rank) || 0) || undefined;
}

function isZhejiangInput(input) {
  return input && (input.province === DEFAULT_PROVINCE || input.provinceName === DEFAULT_PROVINCE);
}

Page({
  data: {
    sampleLoading: false,
    quickLoading: false,
    provinces: [{ code: DEFAULT_PROVINCE_CODE, name: DEFAULT_PROVINCE }],
    provinceNames: [DEFAULT_PROVINCE],
    subjectTypes: [DEFAULT_SUBJECT_TYPE],
    quick: {
      province: DEFAULT_PROVINCE,
      provinceCode: DEFAULT_PROVINCE_CODE,
      provinceName: DEFAULT_PROVINCE,
      subjectType: DEFAULT_SUBJECT_TYPE,
      score: ''
    },
    actions: [
      { key: 'recommend', icon: '荐', title: '智能推荐', desc: '基于浙江真实数据生成参考方案' },
      { key: 'school', icon: '校', title: '查学校', desc: '查看院校录取趋势' },
      { key: 'major', icon: '专', title: '查专业', desc: '了解专业要求和风险' },
      { key: 'scheme', icon: '表', title: '我的方案', desc: '管理参考志愿表' }
    ]
  },
  onLoad() {
    const cached = storage.get(KEYS.recentInput, null);
    if (cached && cached.score && isZhejiangInput(cached)) {
      this.setData({
        'quick.score': cached.score,
        'quick.subjectType': cached.subjectType || DEFAULT_SUBJECT_TYPE,
        'quick.province': cached.province || DEFAULT_PROVINCE,
        'quick.provinceCode': cached.provinceCode || DEFAULT_PROVINCE_CODE,
        'quick.provinceName': cached.provinceName || cached.province || DEFAULT_PROVINCE
      });
    }
    request({ url: '/provinces', loading: false, timeout: 5000 })
      .then((rows) => {
        if (Array.isArray(rows) && rows.length) {
          const zhejiang = rows.find((p) => p.name === DEFAULT_PROVINCE || p.code === DEFAULT_PROVINCE_CODE);
          const ordered = zhejiang ? [zhejiang, ...rows.filter((p) => p !== zhejiang)] : rows;
          this.setData({ provinces: ordered, provinceNames: ordered.map((p) => p.name) });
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
    const fallbackInput = { ...demoAnalysisInput, score: input && input.score ? Number(input.score) : DEFAULT_SCORE };
    storage.set(KEYS.recentInput, fallbackInput);
    storage.set(KEYS.latestAnalysisInput, fallbackInput);
    storage.set(KEYS.userPreferences, demoPreferences);
    storage.set(KEYS.latestRecommendations, { ...demoRecommendations, fetchedAt: Date.now() });
    if (message) wx.showToast({ title: message, icon: 'none' });
    wx.switchTab({ url: '/pages/recommend/recommend' });
  },
  saveAndRequest(input, preferences, loadingKey) {
    storage.set(KEYS.recentInput, input);
    storage.set(KEYS.latestAnalysisInput, input);
    storage.set(KEYS.userPreferences, preferences);
    storage.remove(KEYS.latestRecommendations);
    this.setData({ [loadingKey]: true });

    const rankInput = {
      province: input.province,
      year: input.year,
      subjectType: input.subjectType,
      score: input.score
    };
    debugLog('[home:rankInput]', rankInput);
    request({
      url: '/rank/convert',
      method: 'POST',
      data: rankInput,
      loading: false,
      timeout: 30000
    })
      .then((rankRes) => {
        const rank = extractRank(rankRes);
        const inputWithRank = rank ? { ...input, rank } : input;
        storage.set(KEYS.recentInput, inputWithRank);
        storage.set(KEYS.latestAnalysisInput, inputWithRank);
        const recommendInput = { ...inputWithRank, preferences };
        debugLog('[home:recommendInput]', recommendInput);
        return request({
          url: '/recommendations',
          method: 'POST',
          data: recommendInput,
          loading: false,
          timeout: 30000
        }).then((recRes) => ({ recRes, inputWithRank }));
      })
      .then(({ recRes, inputWithRank }) => {
        const parsed = normalizeRecommendationResponse(recRes);
        debugLog('[home:recommendParsed]', parsed);
        if (!parsed.ok || !countRecommendations(parsed)) {
          this.saveFallback(inputWithRank, '后端暂不可用，已切换本地演示数据');
          return;
        }
        const dataStatus = parsed.summary.dataStatus || 'cross_year_history';
        const summaryRank = parsed.summary && parsed.summary.rank ? Number(parsed.summary.rank) : inputWithRank.rank;
        const finalInput = summaryRank ? { ...inputWithRank, rank: summaryRank } : inputWithRank;
        storage.set(KEYS.latestAnalysisInput, finalInput);
        storage.set(KEYS.latestRecommendations, {
          summary: parsed.summary,
          groups: parsed.groups,
          items: parsed.items,
          source: 'api',
          dataSource: dataSourceFromStatus(dataStatus),
          fetchedAt: Date.now()
        });
        wx.switchTab({ url: '/pages/recommend/recommend' });
      })
      .catch(() => {
        this.saveFallback(input, '后端暂不可用，已切换本地演示数据');
      })
      .finally(() => this.setData({ [loadingKey]: false }));
  },
  quickAnalyze() {
    const score = Number(this.data.quick.score);
    if (this.data.quick.score === '') return wx.showToast({ title: '请输入分数', icon: 'none' });
    if (!Number.isFinite(score) || score < 0 || score > 750) {
      return wx.showToast({ title: '请输入 0-750 之间的有效分数', icon: 'none' });
    }
    const input = {
      ...DEFAULT_ANALYSIS_INPUT,
      province: this.data.quick.provinceName || DEFAULT_PROVINCE,
      provinceCode: this.data.quick.provinceCode || DEFAULT_PROVINCE_CODE,
      provinceName: this.data.quick.provinceName || DEFAULT_PROVINCE,
      subjectType: this.data.quick.subjectType || DEFAULT_SUBJECT_TYPE,
      year: DEFAULT_YEAR,
      score,
      rank: undefined,
      batch: DEFAULT_BATCH,
      riskPreference: DEFAULT_RISK_PREFERENCE
    };
    this.saveAndRequest(input, DEFAULT_PREFERENCES, 'quickLoading');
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
