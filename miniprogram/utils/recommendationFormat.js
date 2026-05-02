const RISK_TYPES = ['safe', 'stable', 'sprint', 'high_sprint', 'not_recommended'];

function inferRiskType(probability) {
  const value = Number(probability || 0);
  if (value >= 85) return 'safe';
  if (value >= 65) return 'stable';
  if (value >= 40) return 'sprint';
  if (value >= 20) return 'high_sprint';
  return 'not_recommended';
}

function inferRiskLabel(riskType) {
  return {
    safe: '保底',
    stable: '稳妥',
    sprint: '冲刺',
    high_sprint: '高冲',
    not_recommended: '不建议',
    unknown: '参考'
  }[riskType || 'unknown'] || '参考';
}

function valueOr(value, fallback) {
  return value === undefined || value === null || value === '' ? fallback : value;
}

function normalizeRanks(value) {
  if (!Array.isArray(value)) return [];
  return value.filter((rank) => rank !== undefined && rank !== null && rank !== '');
}

function normalizeRisk(probability, rawRiskType, rawRiskLabel) {
  const inferredType = inferRiskType(probability);
  let riskType = RISK_TYPES.includes(rawRiskType) ? rawRiskType : inferredType;

  if (riskType !== inferredType) {
    riskType = inferredType;
  }

  const inferredLabel = inferRiskLabel(riskType);
  const riskLabel = rawRiskLabel && rawRiskLabel === inferredLabel ? rawRiskLabel : inferredLabel;
  return { riskType, riskLabel };
}

function normalizeRecommendationItem(item = {}) {
  const probability = Number(item.probability || 0);
  const normalizedRisk = normalizeRisk(probability, item.riskType, item.riskLabel);
  return {
    ...item,
    schoolId: valueOr(item.schoolId, ''),
    schoolName: valueOr(item.schoolName, '院校待补充'),
    majorId: valueOr(item.majorId, ''),
    majorName: valueOr(item.majorName, '专业待补充'),
    majorGroupCode: valueOr(item.majorGroupCode, ''),
    city: valueOr(item.city, '待补充'),
    schoolLevel: valueOr(item.schoolLevel || item.level, '待补充'),
    ownership: valueOr(item.ownership, '待补充'),
    probability,
    riskType: normalizedRisk.riskType,
    riskLabel: normalizedRisk.riskLabel,
    minRanks: normalizeRanks(item.minRanks || item.historyRanks || item.recentMinRanks),
    avgMinRank: valueOr(item.avgMinRank || item.averageMinRank, '待补充'),
    planCount: Number(item.planCount || 0),
    tuition: valueOr(item.tuition, '待补充'),
    subjectRequirement: valueOr(item.subjectRequirement, '待补充'),
    reason: valueOr(item.reason, '当前推荐基于历史位次和招生计划综合计算。'),
    riskWarning: valueOr(item.riskWarning, '预测结果仅供参考，不构成录取承诺。'),
    historyDataStatus: valueOr(item.historyDataStatus || item.dataStatus, 'cross_year_history'),
    dataStatus: valueOr(item.dataStatus || item.historyDataStatus, 'cross_year_history')
  };
}

module.exports = {
  inferRiskType,
  inferRiskLabel,
  normalizeRecommendationItem
};
