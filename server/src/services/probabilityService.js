const HOT_MAJOR_WORDS = [
  '计算机',
  '软件',
  '人工智能',
  '数据科学',
  '电子信息',
  '电气',
  '临床医学',
  '口腔医学',
  '法学',
  '金融'
];

function clamp(value, min = 1, max = 98) {
  return Math.max(min, Math.min(max, Math.round(value)));
}

function average(nums) {
  const valid = nums.filter((n) => Number.isFinite(n));
  if (!valid.length) return 0;
  return Math.round(valid.reduce((sum, n) => sum + n, 0) / valid.length);
}

function stdDev(nums) {
  const valid = nums.filter((n) => Number.isFinite(n));
  if (valid.length < 2) return 0;
  const avg = valid.reduce((sum, n) => sum + n, 0) / valid.length;
  const variance = valid.reduce((sum, n) => sum + ((n - avg) ** 2), 0) / valid.length;
  return Math.round(Math.sqrt(variance));
}

function isHotMajor(majorName = '') {
  return HOT_MAJOR_WORDS.some((word) => String(majorName || '').includes(word));
}

function isCooperation(plan = {}) {
  return `${plan.remarks || ''}${plan.majorName || ''}${plan.majorGroupName || ''}`.includes('中外合作');
}

function subjectMatches(requirement, subjectType) {
  if (!requirement || requirement === '不限') return true;
  if (subjectType.includes('普通类')) return true;
  if (subjectType.includes('物理') && requirement.includes('物理')) return true;
  if (subjectType.includes('历史') && requirement.includes('历史')) return true;
  if (subjectType.includes('理科') && (requirement.includes('物理') || requirement.includes('理科'))) return true;
  if (subjectType.includes('文科') && (requirement.includes('历史') || requirement.includes('文科'))) return true;
  return false;
}

function baseProbability(rankDiff) {
  if (rankDiff >= 30000) return 94;
  if (rankDiff >= 20000) return 91;
  if (rankDiff >= 12000) return 88;
  if (rankDiff >= 8000) return 84;
  if (rankDiff >= 4000) return 78;
  if (rankDiff >= 1000) return 70;
  if (rankDiff >= -1000) return 60;
  if (rankDiff >= -4000) return 50;
  if (rankDiff >= -8000) return 42;
  return 30;
}

function calculateVolatilityPenalty(rankStdDev) {
  if (rankStdDev > 20000) return -8;
  if (rankStdDev > 12000) return -6;
  if (rankStdDev > 8000) return -4;
  if (rankStdDev > 4000) return -3;
  return 0;
}

function calculateCoveragePenalty(yearsCovered) {
  if (yearsCovered <= 1) return -8;
  if (yearsCovered === 2) return -4;
  return 0;
}

function calculatePlanAdjustment(currentPlanCount) {
  if (!Number.isFinite(currentPlanCount)) return 0;
  if (currentPlanCount <= 2) return -5;
  if (currentPlanCount >= 20) return 2;
  return 0;
}

function matchesAny(text, words = []) {
  return words.some((word) => text && text.includes(word));
}

function shouldExclude({ plan, school, major, subjectType, preferences = {} }) {
  if (!subjectMatches(plan.subjectRequirement, subjectType)) return '选科要求不匹配';
  if (preferences.publicOnly && school.ownership !== '公办') return '用户设置仅看公办院校';
  if (preferences.acceptPrivate === false && school.ownership === '民办') return '用户不接受民办院校';
  if (preferences.acceptCooperation === false && isCooperation(plan)) return '用户不接受中外合作项目';
  if (preferences.maxTuition && plan.tuition && plan.tuition > preferences.maxTuition) return '学费超过用户预算';
  if (matchesAny(school.city, preferences.blockedRegions || [])) return '地区在不接受范围内';
  if (matchesAny(major.name, preferences.blockedMajorKeywords || [])) return '专业关键词在不接受范围内';
  return null;
}

function calculateAdmissionProbability(input, history, plan, school, major) {
  const excludedReason = shouldExclude({
    plan,
    school,
    major,
    subjectType: input.subjectType,
    preferences: input.preferences || {}
  });
  if (excludedReason) return { excluded: true, excludedReason };

  const minRanks = history.map((row) => row.minRank).filter((rank) => Number.isFinite(rank) && rank > 0);
  if (!minRanks.length) return { excluded: true, excludedReason: '缺少近年录取位次数据' };

  const distinctYears = new Set(history.map((row) => row.year).filter(Boolean)).size;
  const yearsCovered = distinctYears || Math.min(history.length, 3);
  const avgMinRank = average(minRanks);
  const rankStdDev = stdDev(minRanks);
  const rankDiff = avgMinRank - input.rank;
  const preferences = input.preferences || {};
  const majorName = major.name || plan.majorName || '';
  const adjustments = [];
  let probability = baseProbability(rankDiff);

  const volatilityPenalty = calculateVolatilityPenalty(rankStdDev);
  if (volatilityPenalty) adjustments.push({ type: 'volatility', value: volatilityPenalty });
  probability += volatilityPenalty;

  const coveragePenalty = calculateCoveragePenalty(yearsCovered);
  if (coveragePenalty) adjustments.push({ type: 'historyCoverage', value: coveragePenalty });
  probability += coveragePenalty;

  const planAdjustment = calculatePlanAdjustment(plan.planCount);
  if (planAdjustment) adjustments.push({ type: 'planCount', value: planAdjustment });
  probability += planAdjustment;

  if (isHotMajor(majorName)) {
    probability -= 5;
    adjustments.push({ type: 'hotMajor', value: -5 });
  }
  if ((preferences.cities || []).includes(school.city)) {
    probability += 2;
    adjustments.push({ type: 'cityPreference', value: 2 });
  }
  if ((preferences.majorKeywords || []).some((word) => majorName.includes(word) || plan.majorName.includes(word))) {
    probability += 3;
    adjustments.push({ type: 'majorPreference', value: 3 });
  }
  if ((preferences.schoolLevels || []).length && !preferences.schoolLevels.includes(school.level)) {
    probability -= 3;
    adjustments.push({ type: 'levelMismatch', value: -3 });
  }

  return {
    probability: clamp(probability),
    avgMinRank,
    rankDiff,
    rankAdvantage: rankDiff,
    minRanks,
    yearsCovered,
    rankStdDev,
    historyPlanCounts: history.map((row) => row.planCount).filter((n) => Number.isFinite(n)),
    adjustments,
    isHotMajor: isHotMajor(majorName),
    planChange: planAdjustment
  };
}

function classifyRisk(probability) {
  if (probability >= 85) return { riskType: 'safe', riskLabel: '保底' };
  if (probability >= 65) return { riskType: 'stable', riskLabel: '稳妥' };
  if (probability >= 40) return { riskType: 'sprint', riskLabel: '冲刺' };
  if (probability >= 20) return { riskType: 'high_sprint', riskLabel: '高冲' };
  return { riskType: 'not_recommended', riskLabel: '不建议' };
}

module.exports = {
  HOT_MAJOR_WORDS,
  calculateAdmissionProbability,
  classifyRisk,
  subjectMatches,
  isHotMajor,
  average
};
