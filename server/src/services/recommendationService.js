const admissionRepository = require('../repositories/admissionRepository');
const { convertScoreToRank } = require('./rankService');
const {
  calculateAdmissionProbability,
  classifyRisk,
  subjectMatches
} = require('./probabilityService');
const {
  generateRecommendationReason,
  generateRiskWarning
} = require('./aiExplainService');
const { generateSchemeStrategy, checkSchemeRisk } = require('./schemeRiskService');
const { DISCLAIMER } = require('../utils/constants');

const GROUP_LIMIT = 10;

function preferenceMatched(school, major, preferences = {}) {
  return (preferences.cities || []).includes(school.city)
    || (preferences.majorKeywords || []).some((word) => major.name.includes(word));
}

function toRecommendationItem(input, plan, history, probabilityInfo) {
  const risk = classifyRisk(probabilityInfo.probability);
  const item = {
    schoolId: plan.school.id,
    schoolName: plan.school.name,
    majorId: plan.major.id,
    majorName: plan.majorName || plan.major.name,
    majorGroupCode: plan.majorGroupCode,
    city: plan.school.city,
    schoolLevel: plan.school.level,
    ownership: plan.school.ownership,
    probability: probabilityInfo.probability,
    riskType: risk.riskType,
    riskLabel: risk.riskLabel,
    minRanks: probabilityInfo.minRanks,
    avgMinRank: probabilityInfo.avgMinRank,
    userRank: input.rank,
    rankAdvantage: probabilityInfo.rankAdvantage,
    planCount: plan.planCount,
    tuition: plan.tuition,
    subjectRequirement: plan.subjectRequirement,
    remarks: plan.remarks,
    isHotMajor: probabilityInfo.isHotMajor,
    planChange: probabilityInfo.planChange,
    preferenceMatched: preferenceMatched(plan.school, plan.major, input.preferences),
    subjectMatched: subjectMatches(plan.subjectRequirement, input.subjectType)
  };
  item.reason = generateRecommendationReason(item);
  item.riskWarning = generateRiskWarning(item);
  return item;
}

function groupRecommendations(items) {
  const groups = { sprint: [], stable: [], safe: [] };
  items.forEach((item) => {
    if (item.riskType === 'safe') groups.safe.push(item);
    if (item.riskType === 'stable') groups.stable.push(item);
    if (item.riskType === 'sprint' || item.riskType === 'high_sprint') groups.sprint.push(item);
  });
  Object.keys(groups).forEach((key) => {
    groups[key] = groups[key]
      .sort((a, b) => b.probability - a.probability)
      .slice(0, GROUP_LIMIT);
  });
  return groups;
}

async function getRecommendations(rawInput) {
  const input = { ...rawInput };
  if (!input.rank) {
    const converted = await convertScoreToRank(input.province, input.year, input.subjectType, input.score);
    input.rank = converted.rank;
  }

  const plans = await admissionRepository.findPlansWithRelations(input);
  if (!plans.length) {
    const err = new Error('当前省份数据暂未覆盖或筛选条件过窄，请调整条件后重试');
    err.statusCode = 404;
    throw err;
  }

  const items = [];
  for (const plan of plans) {
    const history = await admissionRepository.findHistoryForPlan(plan);
    const probabilityInfo = calculateAdmissionProbability(input, history, plan, plan.school, plan.major);
    if (probabilityInfo.excluded) continue;
    const item = toRecommendationItem(input, plan, history, probabilityInfo);
    if (item.riskType !== 'not_recommended') items.push(item);
  }

  const groups = groupRecommendations(items);
  const flatItems = [...groups.sprint, ...groups.stable, ...groups.safe];
  const totalCount = groups.sprint.length + groups.stable.length + groups.safe.length;
  const summary = {
    score: input.score,
    rank: input.rank,
    strategy: generateSchemeStrategy(input.riskPreference).label,
    totalCount,
    disclaimer: DISCLAIMER,
    schemeRisk: checkSchemeRisk([...groups.sprint, ...groups.stable, ...groups.safe], input.preferences)
  };
  return {
    success: true,
    summary,
    groups,
    items: flatItems,
    data: { summary, groups, items: flatItems },
    disclaimer: DISCLAIMER
  };
}

module.exports = { getRecommendations };
