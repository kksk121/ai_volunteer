const { request, unwrap } = require('../../utils/request');
const { demoSchools } = require('../../services/fallbackData');

Page({
  data: {
    school: null,
    tags: [],
    loading: false,
    error: ''
  },
  onLoad(query) {
    if (!query.id) {
      this.setData({ error: '缺少学校 ID' });
      return;
    }
    this.setData({ loading: true, error: '' });
    const fallback = demoSchools.find((item) => item.id === query.id);
    if (fallback) {
      this.setData({ school: { ...fallback, history: [] }, tags: fallback.tagList || [], loading: false });
      return;
    }
    request({ url: `/schools/${query.id}`, loading: false })
      .then((res) => {
        const school = unwrap(res);
        this.setData({ school, tags: String(school.tags || '').split(',').filter(Boolean) });
      })
      .catch((err) => this.setData({ error: err.message || '学校详情加载失败' }))
      .finally(() => this.setData({ loading: false }));
  }
});
