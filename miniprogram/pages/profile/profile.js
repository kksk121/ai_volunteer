const storage = require('../../utils/storage');
const { KEYS } = storage;

function count(items) {
  return {
    sprint: items.filter((item) => item.riskType === 'sprint' || item.riskType === 'high_sprint').length,
    stable: items.filter((item) => item.riskType === 'stable').length,
    safe: items.filter((item) => item.riskType === 'safe').length
  };
}

function riskLabel(value) {
  return {
    conservative: '保守型',
    balanced: '均衡型',
    aggressive: '冲刺型'
  }[value] || '均衡型';
}

Page({
  data: {
    latestInput: null,
    latestSummary: {},
    riskLabel: '均衡型',
    schemeCount: 0,
    counts: { sprint: 0, stable: 0, safe: 0 }
  },
  onLoad() {
    this.refresh();
  },
  onShow() {
    this.refresh();
  },
  refresh() {
    try {
      const latestInput = storage.get(KEYS.latestAnalysisInput, storage.get(KEYS.recentInput, null));
      const latestRecommendations = storage.get(KEYS.latestRecommendations, null);
      const items = storage.get(KEYS.volunteerSchemeItems, []);
      this.setData({
        latestInput,
        latestSummary: latestRecommendations && latestRecommendations.summary ? latestRecommendations.summary : {},
        riskLabel: latestInput ? riskLabel(latestInput.riskPreference) : '均衡型',
        schemeCount: items.length,
        counts: count(items)
      });
    } catch (e) {
      this.setData({
        latestInput: null,
        latestSummary: {},
        riskLabel: '均衡型',
        schemeCount: 0,
        counts: { sprint: 0, stable: 0, safe: 0 }
      });
    }
  },
  goInput() {
    wx.navigateTo({ url: '/pages/input/input' });
  },
  goRecommend() {
    wx.switchTab({ url: '/pages/recommend/recommend' });
  },
  goScheme() {
    wx.switchTab({ url: '/pages/scheme/scheme' });
  },
  goSchool() {
    wx.navigateTo({ url: '/pages/schoolList/schoolList' });
  },
  goDisclaimer() {
    wx.navigateTo({ url: '/pages/disclaimer/disclaimer' });
  },
  clearLocal() {
    wx.showModal({
      title: '清除本地数据',
      content: '将清除本机保存的测算、偏好和参考方案，确认继续吗？',
      success: (res) => {
        if (res.confirm) {
          storage.clearProjectData();
          this.refresh();
          wx.showToast({ title: '本地数据已清除', icon: 'success' });
        }
      }
    });
  }
});
