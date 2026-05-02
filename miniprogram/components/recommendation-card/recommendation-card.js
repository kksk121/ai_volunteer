const { normalizeRecommendationItem } = require('../../utils/recommendationFormat');

function show(value, fallback = '待补充') {
  return value === undefined || value === null || value === '' ? fallback : value;
}

Component({
  properties: {
    item: { type: Object, value: {} },
    added: { type: Boolean, value: false }
  },
  observers: {
    item(item) {
      const normalized = normalizeRecommendationItem(item || {});
      const ranks = normalized.minRanks.length ? normalized.minRanks.join(' / ') : '待补充';
      this.setData({
        normalized,
        rankText: ranks,
        avgRankText: show(normalized.avgMinRank),
        cityText: show(normalized.city),
        levelText: show(normalized.schoolLevel),
        ownershipText: show(normalized.ownership),
        tuitionText: show(normalized.tuition),
        subjectRequirementText: show(normalized.subjectRequirement),
        planCountText: normalized.planCount,
        historyDataStatusText: show(normalized.historyDataStatus)
      });
    }
  },
  data: {
    normalized: normalizeRecommendationItem({}),
    rankText: '待补充',
    avgRankText: '待补充',
    cityText: '待补充',
    levelText: '待补充',
    ownershipText: '待补充',
    tuitionText: '待补充',
    subjectRequirementText: '待补充',
    planCountText: 0,
    historyDataStatusText: '待补充'
  },
  methods: {
    onAdd() {
      this.triggerEvent('add', this.data.normalized);
    },
    onViewSchool() {
      const item = this.data.normalized;
      if (!item.schoolId) {
        wx.showToast({ title: '学校信息待补充', icon: 'none' });
        return;
      }
      wx.navigateTo({ url: `/pages/schoolDetail/schoolDetail?id=${item.schoolId}` });
    }
  }
});
