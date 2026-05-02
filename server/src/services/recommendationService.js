const admissionRepository = require('../repositories/admissionRepository');
const { convertScoreToRank } = require('./rankService');
const {
  calculateAdmissionProbability,
  classifyRisk,
  subjectMatches,
  average
} = require('./probabilityService');
const {
  generateRecommendationReason,
  generateRiskWarning
} = require('./aiExplainService');
const { generateSchemeStrategy, checkSchemeRisk } = require('./schemeRiskService');
const { DISCLAIMER } = require('../utils/constants');

const GROUP_LIMIT = 10;
const PREFILTER_LIMIT = 2000;
const GROUP_PREFINAL_LIMIT = 50;

function now() {
  return Date.now();
}

function logPerf(label, started, extra = '') {
  const suffix = extra ? ` ${extra}` : '';
  console.log(`[recommendation:perf] ${label}=${Date.now() - started}ms${suffix}`);
}

function preferenceMatched(school, major, preferences = {}) {
  return (preferences.cities || []).includes(school.city)
    || (preferences.majorKeywords || []).some((word) => major.name.includes(word));
}

function stdDev(nums) {
  const valid = nums.filter((n) => Number.isFinite(n));
  if (valid.length < 2) return 0;
  const avg = valid.reduce((sum, n) => sum + n, 0) / valid.length;
  const variance = valid.reduce((sum, n) => sum + ((n - avg) ** 2), 0) / valid.length;
  return Math.round(Math.sqrt(variance));
}

function toRecommendationItem(input, plan, probabilityInfo, withExplain = false) {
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
    yearsCovered: probabilityInfo.yearsCovered,
    rankStdDev: probabilityInfo.rankStdDev,
    userRank: input.rank,
    rankAdvantage: probabilityInfo.rankAdvantage,
    planCount: plan.planCount,
    tuition: plan.tuition,
    subjectRequirement: plan.subjectRequirement,
    remarks: plan.remarks,
    isHotMajor: probabilityInfo.isHotMajor,
    planChange: probabilityInfo.planChange,
    preferenceMatched: preferenceMatched(plan.school, plan.major, input.preferences),
    subjectMatched: subjectMatches(plan.subjectRequirement, input.subjectType),
    historyDataStatus: probabilityInfo.dataStatus
  };
  if (withExplain) {
    item.reason = generateRecommendationReason(item);
    item.riskWarning = generateRiskWarning(item);
  }
  return item;
}

function groupRecommendations(items, limit = GROUP_LIMIT) {
  const groups = { sprint: [], stable: [], safe: [] };
  items.forEach((item) => {
    if (item.riskType === 'safe') groups.safe.push(item);
    if (item.riskType === 'stable') groups.stable.push(item);
    if (item.riskType === 'sprint' || item.riskType === 'high_sprint') groups.sprint.push(item);
  });
  Object.keys(groups).forEach((key) => {
    groups[key] = groups[key]
      .sort((a, b) => b.probability - a.probability)
      .slice(0, limit);
  });
  return groups;
}

function aggregateHistory(rows, planKeySet, dataStatusForRows) {
  const byKey = new Map();
  rows.forEach((row) => {
    const key = admissionRepository.historyKey(row);
    if (!planKeySet.has(key)) return;
    if (!byKey.has(key)) byKey.set(key, []);
    const bucket = byKey.get(key);
    if (bucket.length < 3) bucket.push(row);
  });

  const result = new Map();
  byKey.forEach((history, key) => {
    const minRanks = history.map((row) => row.minRank).filter(Boolean);
    const dataStatus = dataStatusForRows(history);
    result.set(key, {
      rows: history,
      minRanks,
      avgMinRank: average(minRanks),
      yearsCovered: new Set(history.map((row) => row.year)).size,
      rankStdDev: stdDev(minRanks),
      dataStatus
    });
  });
  return result;
}

function inRankWindow(aggregate, lowBound, highBound) {
  if (!aggregate || !aggregate.minRanks.length) return false;
  if (aggregate.avgMinRank >= lowBound && aggregate.avgMinRank <= highBound) return true;
  return aggregate.minRanks.some((rank) => rank >= lowBound && rank <= highBound);
}

function buildCandidates(plans, historyByKey, input) {
  const lowBound = Math.max(1, input.rank - 15000);
  const highBound = input.rank + 50000;
  return plans
    .map((plan) => {
      const key = admissionRepository.historyKey(plan);
      const aggregate = historyByKey.get(key);
      if (!inRankWindow(aggregate, lowBound, highBound)) return null;
      return {
        plan,
        aggregate,
        distance: Math.abs(aggregate.avgMinRank - input.rank)
      };
    })
    .filter(Boolean)
    .sort((a, b) => a.distance - b.distance)
    .slice(0, PREFILTER_LIMIT);
}

function statusPriority(status) {
  return {
    cross_year_history: 3,
    partial_cross_year_history: 2,
    historical_demo: 1,
    missing_history: 0
  }[status] || 0;
}

function bestDataStatus(items) {
  return items.reduce((best, item) => (
    statusPriority(item.historyDataStatus) > statusPriority(best) ? item.historyDataStatus : best
  ), 'missing_history');
}

async function getRecommendations(rawInput) {
  const totalStarted = now();
  const input = { ...rawInput };

  const rankStarted = now();
  if (!input.rank) {
    const converted = await convertScoreToRank(input.province, input.year, input.subjectType, input.score);
    input.rank = converted.rank;
  }
  logPerf('rankConvert', rankStarted);

  const plansStarted = now();
  const plans = await admissionRepository.findPlansWithRelations(input);
  logPerf('loadPlans', plansStarted, `count=${plans.length}`);
  if (!plans.length) {
    const err = new Error('当前省份数据暂未覆盖或筛选条件过窄，请调整条件后重试');
    err.statusCode = 404;
    throw err;
  }

  const planKeySet = new Set(plans.map((plan) => admissionRepository.historyKey(plan)));

  const historyStarted = now();
  const historicalRows = await admissionRepository.findHistoricalRowsForPlans(plans, input.year);
  logPerf('loadHistory', historyStarted, `count=${historicalRows.length}`);

  const aggregateStarted = now();
  let historyByKey = aggregateHistory(historicalRows, planKeySet, (history) => (
    history.length >= 3 ? 'cross_year_history' : 'partial_cross_year_history'
  ));
  logPerf('aggregateHistory', aggregateStarted, `count=${historyByKey.size}`);

  let prefilterStarted = now();
  let candidates = buildCandidates(plans, historyByKey, input);
  let dataStatus = candidates.some((candidate) => candidate.aggregate.dataStatus === 'cross_year_history')
    ? 'cross_year_history'
    : bestDataStatus(candidates.map((candidate) => ({ historyDataStatus: candidate.aggregate.dataStatus })));

  if (!candidates.length) {
    const demoStarted = now();
    const demoRows = await admissionRepository.findDemoRowsForPlans(plans, input.year);
    logPerf('loadDemoHistory', demoStarted, `count=${demoRows.length}`);
    const demoAggregateStarted = now();
    historyByKey = aggregateHistory(demoRows, planKeySet, () => 'historical_demo');
    logPerf('aggregateDemoHistory', demoAggregateStarted, `count=${historyByKey.size}`);
    prefilterStarted = now();
    candidates = buildCandidates(plans, historyByKey, input);
    dataStatus = candidates.length ? 'historical_demo' : 'missing_history';
  }
  logPerf('prefilter', prefilterStarted, `count=${candidates.length}`);

  const probabilityStarted = now();
  const items = [];
  for (const candidate of candidates) {
    const probabilityInfo = calculateAdmissionProbability(
      input,
      candidate.aggregate.rows,
      candidate.plan,
      candidate.plan.school,
      candidate.plan.major
    );
    if (probabilityInfo.excluded) continue;
    probabilityInfo.yearsCovered = candidate.aggregate.yearsCovered;
    probabilityInfo.rankStdDev = candidate.aggregate.rankStdDev;
    probabilityInfo.dataStatus = candidate.aggregate.dataStatus;
    const item = toRecommendationItem(input, candidate.plan, probabilityInfo, false);
    if (item.riskType !== 'not_recommended' && item.riskType !== 'high_sprint') items.push(item);
  }
  logPerf('probability', probabilityStarted, `count=${items.length}`);

  const crossYearItems = items.filter((item) => item.historyDataStatus === 'cross_year_history');
  const recommendationItems = crossYearItems.length ? crossYearItems : items;
  if (crossYearItems.length) dataStatus = 'cross_year_history';

  const preGroups = groupRecommendations(recommendationItems, GROUP_PREFINAL_LIMIT);
  const finalGroups = groupRecommendations([
    ...preGroups.sprint,
    ...preGroups.stable,
    ...preGroups.safe
  ], GROUP_LIMIT);
  const flatItems = [...finalGroups.sprint, ...finalGroups.stable, ...finalGroups.safe];
  const totalCount = flatItems.length;
  const groupCounts = {
    sprint: finalGroups.sprint.length,
    stable: finalGroups.stable.length,
    safe: finalGroups.safe.length
  };
  if (!totalCount) {
    const err = new Error('当前条件下缺少可用于推荐的历史录取数据，请调整筛选条件或等待数据补充后重试');
    err.statusCode = 404;
    throw err;
  }

  const explainStarted = now();
  flatItems.forEach((item) => {
    item.reason = generateRecommendationReason(item);
    item.riskWarning = generateRiskWarning(item);
  });
  logPerf('explain', explainStarted, `count=${flatItems.length}`);

  const summary = {
    score: input.score,
    rank: input.rank,
    strategy: generateSchemeStrategy(input.riskPreference).label,
    dataStatus,
    totalCount,
    requestedCount: GROUP_LIMIT * 3,
    returnedCount: totalCount,
    groupCounts,
    fillStrategy: totalCount < GROUP_LIMIT * 3
      ? '按真实风险分层返回，未强行为凑数量改写风险标签'
      : '按真实风险分层各取最多10条',
    disclaimer: DISCLAIMER,
    schemeRisk: checkSchemeRisk(flatItems, input.preferences)
  };
  logPerf('total', totalStarted);

  return {
    success: true,
    summary,
    groups: finalGroups,
    items: flatItems,
    data: { summary, groups: finalGroups, items: flatItems },
    disclaimer: DISCLAIMER
  };
}

module.exports = { getRecommendations };
