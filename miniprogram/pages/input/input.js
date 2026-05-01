const storage = require('../../utils/storage');
const { request } = require('../../utils/request');
const { KEYS } = storage;

Page({
  data: {
    provinces: [{ code: 'guangdong', name: '广东' }],
    provinceNames: ['广东'],
    provinceName: '广东',
    subjectTypes: ['物理类', '历史类', '理科', '文科'],
    batches: ['本科批', '专科批'],
    riskOptions: [
      { value: 'conservative', label: '保守型', desc: '保底更多，适合希望降低波动的家庭' },
      { value: 'balanced', label: '均衡型', desc: '冲稳保比例均衡，适合多数考生' },
      { value: 'aggressive', label: '冲刺型', desc: '冲刺机会更多，需要搭配保底志愿' }
    ],
    form: {
      year: 2025,
      province: 'guangdong',
      score: '',
      rank: '',
      subjectType: '物理类',
      batch: '本科批',
      riskPreference: 'balanced'
    }
  },
  onLoad() {
    const cached = storage.get(KEYS.recentInput, storage.get(KEYS.latestAnalysisInput, null));
    if (cached) {
      const province = this.data.provinces.find((p) => p.code === cached.province);
      this.setData({ form: { ...this.data.form, ...cached }, provinceName: province ? province.name : '广东' });
    }
    request({ url: '/provinces', loading: false })
      .then((rows) => {
        if (Array.isArray(rows) && rows.length) {
          const province = rows.find((p) => p.code === this.data.form.province) || rows[0];
          this.setData({ provinces: rows, provinceNames: rows.map((p) => p.name), provinceName: province.name });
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
    this.setData({ 'form.province': province.code, provinceName: province.name });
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
    if (!Number.isFinite(score) || score < 0 || score > 750) return '请输入有效分数';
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
      year: Number(this.data.form.year) || 2025,
      score: Number(this.data.form.score),
      rank: this.data.form.rank ? Number(this.data.form.rank) : undefined
    };
    storage.set(KEYS.recentInput, form);
    storage.set(KEYS.latestAnalysisInput, form);
    wx.navigateTo({ url: '/pages/preference/preference' });
  }
});
