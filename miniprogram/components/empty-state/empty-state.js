Component({
  properties: {
    title: { type: String, value: '暂无数据' },
    text: { type: String, value: '请稍后再试或调整条件' },
    buttonText: { type: String, value: '' },
    icon: { type: String, value: '📊' }
  },
  methods: {
    onAction() {
      this.triggerEvent('action');
    }
  }
});
