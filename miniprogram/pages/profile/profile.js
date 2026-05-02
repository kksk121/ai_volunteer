const storage = require('../../utils/storage');
const {
  DEFAULT_ANALYSIS_INPUT,
  DATA_STATUS_TEXT
} = require('../../constants/demoConfig');
const { normalizeRecommendationItem } = require('../../utils/recommendationFormat');

const { KEYS } = storage;

function count(items) {
  const normalized = items.map(normalizeRecommendationItem);
  return {
    sprint: normalized.filter((item) => item.riskType === 'sprint' || item.riskType === 'high_sprint').length,
    stable: normalized.filter((item) => item.riskType === 'stable').length,
    safe: normalized.filter((item) => item.riskType === 'safe').length
  };
}

function riskLabel(value) {
  return {
    conservative: '保守型',
    balanced: '均衡型',
    aggressive: '冲刺型'
  }[value] || '均衡型';
}

function statusText(value) {
  return DATA_STATUS_TEXT[value] || DATA_STATUS_TEXT.cross_year_history;
}

function isZhejiangInput(input) {
  return input && (input.province === DEFAULT_ANALYSIS_INPUT.province || input.provinceName === DEFAULT_ANALYSIS_INPUT.province);
}

Page({
  data: {
    latestInput: null,
    latestSummary: {},
    riskLabel: '均衡型',
    dataStatusText: '',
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
      const cachedInput = storage.get(KEYS.latestAnalysisInput, storage.get(KEYS.recentInput, null));
      const latestInput = isZhejiangInput(cachedInput) ? cachedInput : null;
      const latestRecommendations = storage.get(KEYS.latestRecommendations, null);
      const summary = latestRecommendations && latestRecommendations.summary ? latestRecommendations.summary : {};
      const items = storage.get(KEYS.volunteerSchemeItems, []);
      this.setData({
        latestInput,
        latestSummary: summary,
        riskLabel: latestInput ? riskLabel(latestInput.riskPreference) : riskLabel(DEFAULT_ANALYSIS_INPUT.riskPreference),
        dataStatusText: statusText(summary.dataStatus || latestRecommendations && latestRecommendations.dataStatus),
        schemeCount: items.length,
        counts: count(items)
      });
    } catch (e) {
      this.setData({
        latestInput: null,
        latestSummary: {},
        riskLabel: riskLabel(DEFAULT_ANALYSIS_INPUT.riskPreference),
        dataStatusText: '',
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
      content: '将清除本机保存的测算、偏好和参考方案，之后恢复浙江默认演示状态，确认继续吗？',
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
