Component({
  properties: {
    keyword: { type: String, value: '' },
    sortLabel: { type: String, value: '概率从高到低' }
  },
  methods: {
    onKeyword(e) {
      this.triggerEvent('keyword', e.detail.value);
    },
    onSort() {
      this.triggerEvent('sort');
    }
  }
});

