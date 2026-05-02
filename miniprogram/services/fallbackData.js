const {
  DEFAULT_ANALYSIS_INPUT,
  DEFAULT_PREFERENCES
} = require('../constants/demoConfig');

const demoAnalysisInput = { ...DEFAULT_ANALYSIS_INPUT };
const demoPreferences = { ...DEFAULT_PREFERENCES };
const disclaimer = '当前为本地演示数据，不代表真实录取结果。预测结果仅供参考，不构成录取承诺。';

const demoItems = [
  {
    schoolId: 'fallback-zj-1001',
    schoolName: '浙江示例大学',
    majorId: 'ZJ1001_001',
    majorCode: '001',
    majorName: '计算机科学与技术',
    majorGroupCode: '1001',
    city: '杭州',
    schoolLevel: '待补充',
    ownership: '待补充',
    probability: 58,
    riskType: 'sprint',
    riskLabel: '冲刺',
    minRanks: [2900, 3300, 3800],
    avgMinRank: 3333,
    userRank: 3718,
    rankAdvantage: -385,
    planCount: 18,
    tuition: null,
    subjectRequirement: '',
    reason: '当前为本地演示数据，用于后端不可用时保持参考方案流程可用，不代表真实录取结果。',
    riskWarning: '该项仅用于演示兜底，请以后端真实推荐结果为主要参考。',
    historyDataStatus: 'fallback_local',
    dataStatus: 'fallback_local'
  },
  {
    schoolId: 'fallback-zj-1002',
    schoolName: '杭州示例学院',
    majorId: 'ZJ1002_002',
    majorCode: '002',
    majorName: '软件工程',
    majorGroupCode: '1002',
    city: '杭州',
    schoolLevel: '待补充',
    ownership: '待补充',
    probability: 64,
    riskType: 'sprint',
    riskLabel: '冲刺',
    minRanks: [3200, 3600, 4100],
    avgMinRank: 3633,
    userRank: 3718,
    rankAdvantage: -85,
    planCount: 24,
    tuition: null,
    subjectRequirement: '',
    reason: '本地演示项仅用于展示冲刺分层和加入参考方案流程。',
    riskWarning: '后端恢复后应重新生成跨年历史推荐。',
    historyDataStatus: 'fallback_local',
    dataStatus: 'fallback_local'
  },
  {
    schoolId: 'fallback-zj-1003',
    schoolName: '宁波示例大学',
    majorId: 'ZJ1003_003',
    majorCode: '003',
    majorName: '电子信息工程',
    majorGroupCode: '1003',
    city: '宁波',
    schoolLevel: '待补充',
    ownership: '待补充',
    probability: 73,
    riskType: 'stable',
    riskLabel: '稳妥',
    minRanks: [3800, 4300, 4700],
    avgMinRank: 4267,
    userRank: 3718,
    rankAdvantage: 549,
    planCount: 30,
    tuition: null,
    subjectRequirement: '',
    reason: '当前为本地演示数据，用于展示相对稳妥推荐卡片，不代表真实录取结果。',
    riskWarning: '请结合后端真实数据、招生章程和当年计划辅助判断。',
    historyDataStatus: 'fallback_local',
    dataStatus: 'fallback_local'
  },
  {
    schoolId: 'fallback-zj-1004',
    schoolName: '温州示例大学',
    majorId: 'ZJ1004_004',
    majorCode: '004',
    majorName: '临床医学',
    majorGroupCode: '1004',
    city: '温州',
    schoolLevel: '待补充',
    ownership: '待补充',
    probability: 78,
    riskType: 'stable',
    riskLabel: '稳妥',
    minRanks: [4100, 4600, 5200],
    avgMinRank: 4633,
    userRank: 3718,
    rankAdvantage: 915,
    planCount: 20,
    tuition: null,
    subjectRequirement: '',
    reason: '本地演示项用于保持推荐页、方案页和我的页联通。',
    riskWarning: '医学类专业需关注体检、学制和专业要求。',
    historyDataStatus: 'fallback_local',
    dataStatus: 'fallback_local'
  },
  {
    schoolId: 'fallback-zj-1005',
    schoolName: '嘉兴示例学院',
    majorId: 'ZJ1005_005',
    majorCode: '005',
    majorName: '自动化',
    majorGroupCode: '1005',
    city: '嘉兴',
    schoolLevel: '待补充',
    ownership: '待补充',
    probability: 86,
    riskType: 'safe',
    riskLabel: '保底',
    minRanks: [5400, 5900, 6500],
    avgMinRank: 5933,
    userRank: 3718,
    rankAdvantage: 2215,
    planCount: 28,
    tuition: null,
    subjectRequirement: '',
    reason: '当前为本地演示数据，用于展示风险较低分层，不代表真实录取结果。',
    riskWarning: '请避免只依赖本地演示项完成判断。',
    historyDataStatus: 'fallback_local',
    dataStatus: 'fallback_local'
  },
  {
    schoolId: 'fallback-zj-1006',
    schoolName: '绍兴示例学院',
    majorId: 'ZJ1006_006',
    majorCode: '006',
    majorName: '数据科学与大数据技术',
    majorGroupCode: '1006',
    city: '绍兴',
    schoolLevel: '待补充',
    ownership: '待补充',
    probability: 89,
    riskType: 'safe',
    riskLabel: '保底',
    minRanks: [6200, 6800, 7300],
    avgMinRank: 6767,
    userRank: 3718,
    rankAdvantage: 3049,
    planCount: 26,
    tuition: null,
    subjectRequirement: '',
    reason: '本地演示项用于后端不可用时完成参考方案链路。',
    riskWarning: '后端恢复后建议重新生成浙江跨年历史推荐。',
    historyDataStatus: 'fallback_local',
    dataStatus: 'fallback_local'
  }
];

function groupItems(items) {
  return {
    sprint: items.filter((item) => item.riskType === 'sprint' || item.riskType === 'high_sprint'),
    stable: items.filter((item) => item.riskType === 'stable'),
    safe: items.filter((item) => item.riskType === 'safe')
  };
}

const demoGroups = groupItems(demoItems);

const demoRecommendations = {
  success: true,
  dataStatus: 'fallback_local',
  fetchedAt: Date.now(),
  summary: {
    ...demoAnalysisInput,
    dataStatus: 'fallback_local',
    totalCount: demoItems.length,
    strategy: '均衡型参考方案：本地演示数据仅用于兜底展示',
    disclaimer,
    schemeRisk: {
      ok: true,
      warnings: [disclaimer]
    }
  },
  groups: demoGroups,
  items: demoItems,
  disclaimer
};

const demoSchools = demoItems.map((item) => ({
  id: item.schoolId,
  name: item.schoolName,
  city: item.city,
  level: item.schoolLevel,
  ownership: item.ownership,
  tags: '浙江演示,本地兜底',
  tagList: ['浙江演示', '本地兜底'],
  description: disclaimer
}));

const demoMajors = demoItems.map((item) => ({
  id: item.majorId,
  majorCode: item.majorCode,
  name: item.majorName,
  category: '待补充',
  discipline: '待补充',
  duration: '待补充',
  description: disclaimer
}));

module.exports = {
  demoAnalysisInput,
  demoRecommendations,
  demoSchools,
  demoMajors,
  demoPreferences
};
