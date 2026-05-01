Component({
  properties: {
    item: { type: Object, value: {} },
    added: { type: Boolean, value: false }
  },
  observers: {
    item(item) {
      const ranks = item && item.minRanks ? item.minRanks.join(' / ') : '-';
      this.setData({ rankText: ranks });
    }
  },
  data: {
    rankText: '-'
  },
  methods: {
    onAdd() {
      this.triggerEvent('add', this.properties.item);
    },
    onViewSchool() {
      const item = this.properties.item;
      wx.navigateTo({ url: `/pages/schoolDetail/schoolDetail?id=${item.schoolId}` });
    }
  }
});
