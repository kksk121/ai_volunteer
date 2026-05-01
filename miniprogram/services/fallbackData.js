const demoAnalysisInput = {
  province: '广东',
  provinceCode: 'guangdong',
  provinceName: '广东',
  year: 2025,
  subjectType: '物理类',
  score: 585,
  rank: 28500,
  batch: '本科批',
  riskPreference: 'balanced'
};

const disclaimer = '预测结果仅供参考，不构成录取承诺。';

const demoItems = [
  {
    schoolId: 'demo-s1001',
    schoolName: '岭南示例大学',
    majorId: 'demo-m080901',
    majorName: '计算机科学与技术',
    majorGroupCode: '201',
    city: '广州',
    schoolLevel: '双一流',
    ownership: '公办',
    probability: 62,
    riskType: 'sprint',
    riskLabel: '冲刺',
    minRanks: [23500, 24800, 26000],
    avgMinRank: 24767,
    userRank: 28500,
    rankAdvantage: -3733,
    planCount: 36,
    tuition: 6850,
    subjectRequirement: '物理+化学',
    reason: '你的位次接近该专业近三年录取门槛，专业热度较高，可作为少量冲刺选择。',
    riskWarning: '计算机相关专业报考热度较高，建议搭配稳妥和保底志愿。'
  },
  {
    schoolId: 'demo-s1002',
    schoolName: '南粤科技大学',
    majorId: 'demo-m080902',
    majorName: '软件工程',
    majorGroupCode: '202',
    city: '深圳',
    schoolLevel: '211',
    ownership: '公办',
    probability: 68,
    riskType: 'stable',
    riskLabel: '稳妥',
    minRanks: [27500, 28600, 30000],
    avgMinRank: 28700,
    userRank: 28500,
    rankAdvantage: 200,
    planCount: 42,
    tuition: 6850,
    subjectRequirement: '物理+化学',
    reason: '你的位次与近三年最低位次均值接近，招生计划相对充足，属于相对稳妥选择。',
    riskWarning: '仍需关注当年专业组计划变化，并搭配风险较低的志愿。'
  },
  {
    schoolId: 'demo-s1003',
    schoolName: '珠江师范大学',
    majorId: 'demo-m040101',
    majorName: '教育学',
    majorGroupCode: '203',
    city: '广州',
    schoolLevel: '公办本科',
    ownership: '公办',
    probability: 90,
    riskType: 'safe',
    riskLabel: '保底',
    minRanks: [39000, 40500, 42000],
    avgMinRank: 40500,
    userRank: 28500,
    rankAdvantage: 12000,
    planCount: 30,
    tuition: 6060,
    subjectRequirement: '不限',
    reason: '你的位次明显优于该专业近三年最低位次均值，可作为风险较低的保底选择。',
    riskWarning: '建议继续保留若干同类保底志愿，避免方案过于集中。'
  },
  {
    schoolId: 'demo-s1004',
    schoolName: '湾区工业大学',
    majorId: 'demo-m080601',
    majorName: '电气工程及其自动化',
    majorGroupCode: '204',
    city: '佛山',
    schoolLevel: '普通本科',
    ownership: '公办',
    probability: 86,
    riskType: 'safe',
    riskLabel: '保底',
    minRanks: [45000, 46800, 48600],
    avgMinRank: 46800,
    userRank: 28500,
    rankAdvantage: 18300,
    planCount: 32,
    tuition: 6850,
    subjectRequirement: '物理+化学',
    reason: '你的位次优于该专业历史录取门槛较多，计划人数稳定，风险相对较低。',
    riskWarning: '工科专业需确认选科和培养方向，最终以招生章程为准。'
  },
  {
    schoolId: 'demo-s1005',
    schoolName: '华南健康医学院',
    majorId: 'demo-m100201',
    majorName: '临床医学',
    majorGroupCode: '205',
    city: '广州',
    schoolLevel: '普通本科',
    ownership: '公办',
    probability: 72,
    riskType: 'stable',
    riskLabel: '稳妥',
    minRanks: [32500, 34000, 35600],
    avgMinRank: 34033,
    userRank: 28500,
    rankAdvantage: 5533,
    planCount: 24,
    tuition: 7660,
    subjectRequirement: '物理+化学',
    reason: '你的位次优于该专业近三年最低位次均值，但医学方向热度较高，需要谨慎搭配。',
    riskWarning: '临床医学培养周期较长，需关注体检要求和专业章程。'
  },
  {
    schoolId: 'demo-s1006',
    schoolName: '东江财经大学',
    majorId: 'demo-m020301',
    majorName: '金融学',
    majorGroupCode: '206',
    city: '惠州',
    schoolLevel: '公办本科',
    ownership: '公办',
    probability: 82,
    riskType: 'stable',
    riskLabel: '稳妥',
    minRanks: [35000, 36600, 37800],
    avgMinRank: 36467,
    userRank: 28500,
    rankAdvantage: 7967,
    planCount: 35,
    tuition: 6060,
    subjectRequirement: '不限',
    reason: '你的位次优于该专业历史门槛，城市和专业热度相对均衡，可作为稳妥配置。',
    riskWarning: '财经类专业存在报考热度波动，建议保留专业梯度。'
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
  dataStatus: 'mock/sample 演示数据',
  summary: {
    score: 585,
    rank: 28500,
    strategy: '均衡型参考方案：20%冲刺 + 50%稳妥 + 30%保底',
    totalCount: demoItems.length,
    disclaimer,
    schemeRisk: {
      ok: true,
      warnings: ['当前为本地演示数据，正式上线需接入官方或授权数据源。']
    }
  },
  groups: demoGroups,
  items: demoItems,
  disclaimer
};

const demoSchools = [
  { id: 'demo-s1001', name: '岭南示例大学', city: '广州', level: '双一流', ownership: '公办', tags: '综合,理工', tagList: ['综合', '理工'], description: 'mock/sample 示例院校，用于本地演示。' },
  { id: 'demo-s1002', name: '南粤科技大学', city: '深圳', level: '211', ownership: '公办', tags: '理工,计算机', tagList: ['理工', '计算机'], description: 'mock/sample 示例院校，用于本地演示。' },
  { id: 'demo-s1004', name: '湾区工业大学', city: '佛山', level: '普通本科', ownership: '公办', tags: '工科,制造', tagList: ['工科', '制造'], description: 'mock/sample 示例院校，用于本地演示。' }
];

const demoMajors = [
  { id: 'demo-m080901', majorCode: '080901', name: '计算机科学与技术', category: '工学', discipline: '计算机类', duration: '4年', description: 'mock/sample 专业说明。' },
  { id: 'demo-m080902', majorCode: '080902', name: '软件工程', category: '工学', discipline: '计算机类', duration: '4年', description: 'mock/sample 专业说明。' },
  { id: 'demo-m100201', majorCode: '100201', name: '临床医学', category: '医学', discipline: '临床医学类', duration: '5年', description: 'mock/sample 专业说明。' }
];

module.exports = {
  demoAnalysisInput,
  demoRecommendations,
  demoSchools,
  demoMajors,
  demoPreferences: {
    cities: ['广州', '深圳', '杭州'],
    majorKeywords: ['计算机', '软件', '人工智能'],
    schoolLevels: ['双一流', '211'],
    publicOnly: true,
    acceptPrivate: false,
    acceptCooperation: false,
    maxTuition: 10000,
    obeyAdjustment: true
  }
};

