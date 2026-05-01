const storage = require('./utils/storage');
const { KEYS } = storage;

App({
  globalData: {
    disclaimer:
      '本系统预测结果基于公开数据、历年录取情况和算法模型生成，仅供志愿填报参考，不构成录取承诺。最终录取结果以省级招生考试机构和高校公布为准。'
  },
  onLaunch() {
    const agreed = storage.get(KEYS.privacyAgreed, false);
    if (!agreed) {
      wx.showModal({
        title: '隐私与免责声明',
        content: '我们不采集身份证号、准考证号、真实姓名或手机号。分数、位次、省份和偏好仅用于志愿推荐。预测结果仅供参考，不构成录取承诺。',
        confirmText: '同意',
        cancelText: '暂不同意',
        success: (res) => {
          if (res.confirm) storage.set(KEYS.privacyAgreed, true);
        }
      });
    }
  }
});
