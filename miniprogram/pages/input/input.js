const storage = require('../../utils/storage');
const { request } = require('../../utils/request');
const {
  DEFAULT_ANALYSIS_INPUT,
  DEFAULT_PROVINCE,
  DEFAULT_PROVINCE_CODE,
  DEFAULT_SUBJECT_TYPE,
  DEFAULT_BATCH,
  DEFAULT_YEAR
} = require('../../constants/demoConfig');

const { KEYS } = storage;

function isZhejiangInput(input) {
  return input && (input.province === DEFAULT_PROVINCE || input.provinceName === DEFAULT_PROVINCE);
}

Page({
  data: {
    provinces: [{ code: DEFAULT_PROVINCE_CODE, name: DEFAULT_PROVINCE }],
    provinceNames: [DEFAULT_PROVINCE],
    provinceName: DEFAULT_PROVINCE,
    subjectTypes: [DEFAULT_SUBJECT_TYPE],
    batches: [DEFAULT_BATCH],
    riskOptions: [
      { value: 'conservative', label: '保守型', desc: '风险较低选项更多，适合希望降低波动的家庭' },
      { value: 'balanced', label: '均衡型', desc: '冲刺、稳妥、保底比例均衡，适合多数考生' },
      { value: 'aggressive', label: '冲刺型', desc: '冲刺机会更多，需要搭配风险较低志愿' }
    ],
    form: {
      ...DEFAULT_ANALYSIS_INPUT,
      score: '',
      rank: ''
    }
  },
  onLoad() {
    const cached = storage.get(KEYS.recentInput, storage.get(KEYS.latestAnalysisInput, null));
    if (cached && isZhejiangInput(cached)) {
      this.setData({
        form: { ...this.data.form, ...cached },
        provinceName: cached.provinceName || cached.province || DEFAULT_PROVINCE
      });
    }
    request({ url: '/provinces', loading: false, timeout: 5000 })
      .then((rows) => {
        if (Array.isArray(rows) && rows.length) {
          const zhejiang = rows.find((p) => p.name === DEFAULT_PROVINCE || p.code === DEFAULT_PROVINCE_CODE);
          const ordered = zhejiang ? [zhejiang, ...rows.filter((p) => p !== zhejiang)] : rows;
          this.setData({ provinces: ordered, provinceNames: ordered.map((p) => p.name), provinceName: (zhejiang && zhejiang.name) || this.data.provinceName });
        }
      })
      .catch(() => {});
  },
  onInput(e) {
    const key = e.currentTarget.dataset.key;
    this.setData({ [`form.${key}`]: e.detail.value });
  },
  onProvince(e) {
    const province = this.data.provinces[Number(e.detail.value)];
    this.setData({
      'form.province': province.name,
      'form.provinceCode': province.code,
      'form.provinceName': province.name,
      provinceName: province.name
    });
  },
  onSubject(e) {
    this.setData({ 'form.subjectType': this.data.subjectTypes[Number(e.detail.value)] });
  },
  onBatch(e) {
    this.setData({ 'form.batch': this.data.batches[Number(e.detail.value)] });
  },
  onRisk(e) {
    this.setData({ 'form.riskPreference': e.currentTarget.dataset.value });
  },
  validate(form) {
    const score = Number(form.score);
    if (!form.province) return '请选择省份';
    if (!form.subjectType) return '请选择科类';
    if (!form.batch) return '请选择批次';
    if (form.score === '' || form.score === undefined) return '请输入分数';
    if (!Number.isFinite(score) || score < 0 || score > 750) return '请输入 0-750 之间的有效分数';
    return '';
  },
  next() {
    const message = this.validate(this.data.form);
    if (message) return wx.showToast({ title: message, icon: 'none' });
    if (this.data.form.rank && (!Number.isInteger(Number(this.data.form.rank)) || Number(this.data.form.rank) <= 0)) {
      return wx.showToast({ title: '位次需为正整数', icon: 'none' });
    }
    const form = {
      ...this.data.form,
      province: this.data.form.province || DEFAULT_PROVINCE,
      provinceName: this.data.form.provinceName || this.data.form.province || DEFAULT_PROVINCE,
      provinceCode: this.data.form.provinceCode || DEFAULT_PROVINCE_CODE,
      year: Number(this.data.form.year) || DEFAULT_YEAR,
      score: Number(this.data.form.score),
      rank: this.data.form.rank ? Number(this.data.form.rank) : undefined,
      subjectType: this.data.form.subjectType || DEFAULT_SUBJECT_TYPE,
      batch: this.data.form.batch || DEFAULT_BATCH
    };
    storage.set(KEYS.recentInput, form);
    storage.set(KEYS.latestAnalysisInput, form);
    wx.navigateTo({ url: '/pages/preference/preference' });
  }
});
