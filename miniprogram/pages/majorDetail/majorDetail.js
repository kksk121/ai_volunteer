const { request, unwrap } = require('../../utils/request');
const { demoMajors } = require('../../services/fallbackData');

Page({
  data: {
    major: null,
    loading: false,
    error: ''
  },
  onLoad(query) {
    if (!query.id) {
      this.setData({ error: '缺少专业 ID' });
      return;
    }
    this.setData({ loading: true, error: '' });
    const fallback = demoMajors.find((item) => item.id === query.id);
    if (fallback) {
      this.setData({ major: fallback, loading: false });
      return;
    }
    request({ url: `/majors/${query.id}`, loading: false })
      .then((res) => this.setData({ major: unwrap(res) }))
      .catch((err) => this.setData({ error: err.message || '专业详情加载失败' }))
      .finally(() => this.setData({ loading: false }));
  }
});
