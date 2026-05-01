const storage = require('../../utils/storage');
const { request } = require('../../utils/request');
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

Page({
  data: {
    loading: false,
    error: '',
    cityOptions: ['广州', '深圳', '杭州', '佛山', '珠海', '厦门'],
    majorOptions: ['计算机', '软件', '人工智能', '电气', '临床医学', '金融'],
    levelOptions: ['985', '211', '双一流', '公办本科', '普通本科'],
    selectedCitiesMap: toMap(['广州', '深圳', '杭州']),
    selectedMajorMap: toMap(['计算机', '软件', '人工智能']),
    selectedLevelMap: toMap(['双一流', '211']),
    customCities: '',
    customMajors: '',
    form: {
      publicOnly: true,
      acceptPrivate: false,
      acceptCooperation: false,
      maxTuition: 10000,
      obeyAdjustment: true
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
        publicOnly: cached.publicOnly !== undefined ? cached.publicOnly : true,
        acceptPrivate: cached.acceptPrivate !== undefined ? cached.acceptPrivate : false,
        acceptCooperation: cached.acceptCooperation !== undefined ? cached.acceptCooperation : false,
        maxTuition: cached.maxTuition || 10000,
        obeyAdjustment: cached.obeyAdjustment !== undefined ? cached.obeyAdjustment : true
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
    return {
      cities: mergeSelected(this.data.selectedCitiesMap, this.data.customCities),
      majorKeywords: mergeSelected(this.data.selectedMajorMap, this.data.customMajors),
      schoolLevels: Object.keys(this.data.selectedLevelMap).filter((key) => this.data.selectedLevelMap[key]),
      publicOnly: this.data.form.publicOnly,
      acceptPrivate: this.data.form.acceptPrivate,
      acceptCooperation: this.data.form.acceptCooperation,
      maxTuition: Number(this.data.form.maxTuition) || undefined,
      obeyAdjustment: this.data.form.obeyAdjustment
    };
  },
  submit() {
    const input = storage.get(KEYS.latestAnalysisInput, storage.get(KEYS.recentInput, null));
    if (!input) {
      wx.showToast({ title: '请先填写成绩', icon: 'none' });
      return wx.navigateTo({ url: '/pages/input/input' });
    }
    const preferences = this.buildPreferences();
    this.setData({ loading: true, error: '' });
    storage.set(KEYS.userPreferences, preferences);
    storage.set(KEYS.latestAnalysisInput, input);
    request({ url: '/recommendations', method: 'POST', data: { ...input, preferences }, loading: false })
      .then((data) => {
        storage.set(KEYS.latestRecommendations, data);
        wx.navigateTo({ url: '/pages/result/result' });
      })
      .catch((err) => this.setData({ error: err.message || '当前数据暂未覆盖该省份或科类，请使用广东物理类示例数据体验。' }))
      .finally(() => this.setData({ loading: false }));
  }
});
