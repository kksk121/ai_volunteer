Component({
  properties: {
    items: { type: Array, value: [] }
  },
  methods: {
    onTap(e) {
      this.triggerEvent('select', e.currentTarget.dataset.item);
    }
  }
});

