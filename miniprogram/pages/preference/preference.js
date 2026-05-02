const storage = require('../../utils/storage');
const { request, unwrap } = require('../../utils/request');
const { normalizeRecommendationResponse } = require('../../utils/apiResponse');
const {
  DEFAULT_ANALYSIS_INPUT,
  DEFAULT_PREFERENCES
} = require('../../constants/demoConfig');
const {
  demoRecommendations
} = require('../../services/fallbackData');

const { KEYS } = storage;

function splitText(text) {
  return String(text || '').split(/[,，\s]+/).map((item) => item.trim()).filter(Boolean);
}

function toMap(items) {
  return items.reduce((map, item) => {
    map[item] = true;
    return map;
  }, {});
}

function mergeSelected(map, customText) {
  return [...Object.keys(map).filter((key) => map[key]), ...splitText(customText)];
}

function countRecommendations(data) {
  const items = data && data.items ? data.items : [];
  const groups = data && data.groups ? data.groups : {};
  return items.length || (groups.sprint || []).length + (groups.stable || []).length + (groups.safe || []).length;
}

function extractRank(res) {
  const data = unwrap(res) || res || {};
  return Number(data.rank || data.minRank || (data.summary && data.summary.rank) || 0) || undefined;
}

Page({
  data: {
    loading: false,
    error: '',
    cityOptions: ['杭州', '宁波', '温州', '绍兴', '嘉兴', '金华'],
    majorOptions: ['计算机', '软件', '人工智能', '电子信息', '临床医学', '金融'],
    levelOptions: ['985', '211', '双一流', '公办本科', '普通本科'],
    selectedCitiesMap: toMap(DEFAULT_PREFERENCES.cities),
    selectedMajorMap: toMap(DEFAULT_PREFERENCES.majorKeywords),
    selectedLevelMap: toMap(DEFAULT_PREFERENCES.schoolLevels),
    customCities: '',
    customMajors: '',
    form: {
      publicOnly: DEFAULT_PREFERENCES.publicOnly,
      acceptPrivate: DEFAULT_PREFERENCES.acceptPrivate,
      acceptCooperation: DEFAULT_PREFERENCES.acceptCooperation,
      maxTuition: DEFAULT_PREFERENCES.maxTuition || '',
      obeyAdjustment: DEFAULT_PREFERENCES.obeyAdjustment
    }
  },
  onLoad() {
    const cached = storage.get(KEYS.userPreferences, null);
    if (!cached) return;
    this.setData({
      selectedCitiesMap: toMap(cached.cities || []),
      selectedMajorMap: toMap(cached.majorKeywords || []),
      selectedLevelMap: toMap(cached.schoolLevels || []),
      form: {
        publicOnly: cached.publicOnly !== undefined ? cached.publicOnly : DEFAULT_PREFERENCES.publicOnly,
        acceptPrivate: cached.acceptPrivate !== undefined ? cached.acceptPrivate : DEFAULT_PREFERENCES.acceptPrivate,
        acceptCooperation: cached.acceptCooperation !== undefined ? cached.acceptCooperation : DEFAULT_PREFERENCES.acceptCooperation,
        maxTuition: cached.maxTuition || '',
        obeyAdjustment: cached.obeyAdjustment !== undefined ? cached.obeyAdjustment : DEFAULT_PREFERENCES.obeyAdjustment
      }
    });
  },
  toggleCity(e) {
    const value = e.currentTarget.dataset.value;
    this.setData({ [`selectedCitiesMap.${value}`]: !this.data.selectedCitiesMap[value] });
  },
  toggleMajor(e) {
    const value = e.currentTarget.dataset.value;
    this.setData({ [`selectedMajorMap.${value}`]: !this.data.selectedMajorMap[value] });
  },
  toggleLevel(e) {
    const value = e.currentTarget.dataset.value;
    this.setData({ [`selectedLevelMap.${value}`]: !this.data.selectedLevelMap[value] });
  },
  onCustomCities(e) {
    this.setData({ customCities: e.detail.value });
  },
  onCustomMajors(e) {
    this.setData({ customMajors: e.detail.value });
  },
  onInput(e) {
    this.setData({ [`form.${e.currentTarget.dataset.key}`]: e.detail.value });
  },
  onSwitch(e) {
    this.setData({ [`form.${e.currentTarget.dataset.key}`]: e.detail.value });
  },
  buildPreferences() {
    const maxTuition = this.data.form.maxTuition === '' || this.data.form.maxTuition === null ? null : Number(this.data.form.maxTuition);
    return {
      cities: mergeSelected(this.data.selectedCitiesMap, this.data.customCities),
      majorKeywords: mergeSelected(this.data.selectedMajorMap, this.data.customMajors),
      schoolLevels: Object.keys(this.data.selectedLevelMap).filter((key) => this.data.selectedLevelMap[key]),
      publicOnly: this.data.form.publicOnly,
      acceptPrivate: this.data.form.acceptPrivate,
      acceptCooperation: this.data.form.acceptCooperation,
      maxTuition: Number.isFinite(maxTuition) ? maxTuition : null,
      obeyAdjustment: this.data.form.obeyAdjustment
    };
  },
  useFallback(input, preferences) {
    storage.set(KEYS.latestAnalysisInput, input);
    storage.set(KEYS.recentInput, input);
    storage.set(KEYS.userPreferences, preferences);
    storage.set(KEYS.latestRecommendations, { ...demoRecommendations, fetchedAt: Date.now() });
    wx.showToast({ title: '后端暂不可用，已切换本地演示数据', icon: 'none' });
    wx.switchTab({ url: '/pages/recommend/recommend' });
  },
  submit() {
    const input = storage.get(KEYS.latestAnalysisInput, storage.get(KEYS.recentInput, DEFAULT_ANALYSIS_INPUT));
    const preferences = this.buildPreferences();
    this.setData({ loading: true, error: '' });
    storage.set(KEYS.userPreferences, preferences);
    storage.set(KEYS.latestAnalysisInput, input);
    storage.remove(KEYS.latestRecommendations);

    const rankPromise = input.rank
      ? Promise.resolve(input.rank)
      : request({
        url: '/rank/convert',
        method: 'POST',
        data: {
          province: input.province,
          year: input.year,
          subjectType: input.subjectType,
          score: input.score
        },
        loading: false,
        timeout: 30000
      }).then(extractRank);

    rankPromise
      .then((rank) => {
        const inputWithRank = rank ? { ...input, rank } : input;
        storage.set(KEYS.latestAnalysisInput, inputWithRank);
        storage.set(KEYS.recentInput, inputWithRank);
        return request({
          url: '/recommendations',
          method: 'POST',
          data: { ...inputWithRank, preferences },
          loading: false,
          timeout: 30000
        }).then((recRes) => ({ recRes, inputWithRank }));
      })
      .then(({ recRes, inputWithRank }) => {
        const parsed = normalizeRecommendationResponse(recRes);
        if (!parsed.ok || !countRecommendations(parsed)) {
          this.useFallback(inputWithRank, preferences);
          return;
        }
        const summaryRank = parsed.summary && parsed.summary.rank ? Number(parsed.summary.rank) : inputWithRank.rank;
        const finalInput = summaryRank ? { ...inputWithRank, rank: summaryRank } : inputWithRank;
        storage.set(KEYS.latestAnalysisInput, finalInput);
        storage.set(KEYS.latestRecommendations, {
          summary: parsed.summary,
          groups: parsed.groups,
          items: parsed.items,
          source: 'api',
          fetchedAt: Date.now()
        });
        wx.switchTab({ url: '/pages/recommend/recommend' });
      })
      .catch((err) => {
        this.setData({ error: err.message || '后端暂不可用，已切换本地演示数据' });
        this.useFallback(input, preferences);
      })
      .finally(() => this.setData({ loading: false }));
  }
});
