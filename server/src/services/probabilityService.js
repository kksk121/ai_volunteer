const HOT_MAJOR_WORDS = ['计算机', '软件', '人工智能', '临床医学', '电气', '法学'];

function clamp(value, min = 1, max = 99) {
  return Math.max(min, Math.min(max, Math.round(value)));
}

function average(nums) {
  const valid = nums.filter((n) => Number.isFinite(n));
  if (!valid.length) return 0;
  return Math.round(valid.reduce((sum, n) => sum + n, 0) / valid.length);
}

function isHotMajor(majorName = '') {
  return HOT_MAJOR_WORDS.some((word) => majorName.includes(word));
}

function isCooperation(plan = {}) {
  return `${plan.remarks || ''}${plan.majorName || ''}${plan.majorGroupName || ''}`.includes('中外合作');
}

function subjectMatches(requirement, subjectType) {
  if (!requirement || requirement === '不限') return true;
  if (subjectType.includes('物理') && requirement.includes('物理')) return true;
  if (subjectType.includes('历史') && requirement.includes('历史')) return true;
  if (subjectType.includes('理科') && (requirement.includes('物理') || requirement.includes('理科'))) return true;
  if (subjectType.includes('文科') && (requirement.includes('历史') || requirement.includes('文科'))) return true;
  return false;
}

function baseProbability(rankDiff) {
  if (rankDiff > 8000) return 90;
  if (rankDiff >= 5000) return 85;
  if (rankDiff >= 2000) return 75;
  if (rankDiff >= -2000) return 60;
  if (rankDiff >= -5000) return 45;
  if (rankDiff >= -10000) return 30;
  return 15;
}

function calculateVolatilityPenalty(minRanks) {
  if (minRanks.length < 2) return 0;
  const avg = average(minRanks);
  const maxDiff = Math.max(...minRanks.map((rank) => Math.abs(rank - avg)));
  if (maxDiff > 8000) return -10;
  if (maxDiff > 4000) return -5;
  return 0;
}

function calculatePlanAdjustment(historyPlanCounts, currentPlanCount) {
  if (!historyPlanCounts.length || !Number.isFinite(currentPlanCount)) return 0;
  const avgPlan = average(historyPlanCounts);
  if (avgPlan <= 0) return 0;
  const changeRate = (currentPlanCount - avgPlan) / avgPlan;
  if (changeRate >= 0.3) return 8;
  if (changeRate >= 0.1) return 3;
  if (changeRate <= -0.3) return -8;
  if (changeRate <= -0.1) return -3;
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

  const minRanks = history.map((row) => row.minRank).filter(Boolean);
  if (!minRanks.length) return { excluded: true, excludedReason: '缺少近年录取位次数据' };

  const avgMinRank = average(minRanks);
  const rankDiff = avgMinRank - input.rank;
  const historyPlanCounts = history.map((row) => row.planCount).filter((n) => Number.isFinite(n));
  const preferences = input.preferences || {};
  const adjustments = [];
  let probability = baseProbability(rankDiff);

  const volatilityPenalty = calculateVolatilityPenalty(minRanks);
  if (volatilityPenalty) adjustments.push({ type: 'volatility', value: volatilityPenalty });
  probability += volatilityPenalty;

  const planAdjustment = calculatePlanAdjustment(historyPlanCounts, plan.planCount);
  if (planAdjustment) adjustments.push({ type: 'plan', value: planAdjustment });
  probability += planAdjustment;

  if (isHotMajor(major.name || plan.majorName)) {
    probability -= 5;
    adjustments.push({ type: 'hotMajor', value: -5 });
  }
  if ((preferences.cities || []).includes(school.city)) {
    probability += 3;
    adjustments.push({ type: 'cityPreference', value: 3 });
  }
  if ((preferences.majorKeywords || []).some((word) => major.name.includes(word) || plan.majorName.includes(word))) {
    probability += 5;
    adjustments.push({ type: 'majorPreference', value: 5 });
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
    historyPlanCounts,
    adjustments,
    isHotMajor: isHotMajor(major.name || plan.majorName),
    planChange: calculatePlanAdjustment(historyPlanCounts, plan.planCount)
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

