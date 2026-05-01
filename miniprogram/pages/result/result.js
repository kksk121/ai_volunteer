const storage = require('../../utils/storage');
const { KEYS } = storage;

function groupCounts(data) {
  const groups = data && data.groups ? data.groups : {};
  return {
    sprint: (groups.sprint || []).length,
    stable: (groups.stable || []).length,
    safe: (groups.safe || []).length
  };
}

Page({
  data: {
    summary: null,
    counts: { sprint: 0, stable: 0, safe: 0 },
    warnings: [],
    batchLine: 442,
    overLine: 0
  },
  onShow() {
    const data = storage.get(KEYS.latestRecommendations, null);
    const input = storage.get(KEYS.latestAnalysisInput, {});
    if (!data || !data.summary) {
      this.setData({ summary: null });
      return;
    }
    const warnings = data.summary.schemeRisk && data.summary.schemeRisk.warnings
      ? data.summary.schemeRisk.warnings
      : ['建议搭配稳妥和保底志愿，关注当年正式招生计划。'];
    const batchLine = 442;
    this.setData({
      summary: data.summary,
      counts: groupCounts(data),
      warnings,
      batchLine,
      overLine: Math.max(0, Number(input.score || data.summary.score || 0) - batchLine)
    });
  },
  viewRecommend() {
    wx.switchTab({ url: '/pages/recommend/recommend' });
  },
  adjust() {
    wx.navigateTo({ url: '/pages/preference/preference' });
  },
  restart() {
    wx.navigateTo({ url: '/pages/input/input' });
  }
});
