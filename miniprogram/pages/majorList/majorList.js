const { request, unwrap } = require('../../utils/request');
const { demoMajors } = require('../../services/fallbackData');

Page({
  data: {
    keyword: '',
    items: [],
    loading: false,
    error: ''
  },
  onLoad() {
    this.load();
  },
  onKeyword(e) {
    this.setData({ keyword: e.detail.value });
  },
  load() {
    this.setData({ loading: true, error: '' });
    const keyword = encodeURIComponent(this.data.keyword || '');
    request({ url: `/majors?keyword=${keyword}`, loading: false })
      .then((res) => {
        const data = unwrap(res);
        const items = Array.isArray(data) ? data : (res.items || []);
        this.setData({ items: items.length ? items : this.filterFallback() });
      })
      .catch(() => {
        this.setData({ items: this.filterFallback(), error: '' });
        wx.showToast({ title: '当前使用演示数据', icon: 'none' });
      })
      .finally(() => this.setData({ loading: false }));
  },
  filterFallback() {
    const keyword = this.data.keyword || '';
    return demoMajors.filter((item) => !keyword || `${item.name}${item.majorCode}${item.category}${item.discipline}`.includes(keyword));
  },
  viewDetail(e) {
    wx.navigateTo({ url: `/pages/majorDetail/majorDetail?id=${e.currentTarget.dataset.id}` });
  }
});
