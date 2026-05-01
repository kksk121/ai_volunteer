function generateSchemeStrategy(riskPreference = 'balanced') {
  const map = {
    conservative: {
      label: '保守型方案：10%冲刺 + 40%稳妥 + 50%保底',
      ratios: { sprint: 0.1, stable: 0.4, safe: 0.5 }
    },
    balanced: {
      label: '均衡型方案：20%冲刺 + 50%稳妥 + 30%保底',
      ratios: { sprint: 0.2, stable: 0.5, safe: 0.3 }
    },
    aggressive: {
      label: '冲刺型方案：35%冲刺 + 45%稳妥 + 20%保底',
      ratios: { sprint: 0.35, stable: 0.45, safe: 0.2 }
    }
  };
  return map[riskPreference] || map.balanced;
}

function checkSchemeRisk(items = [], preferences = {}) {
  const warnings = [];
  const total = items.length || 1;
  const sprintCount = items.filter((item) => item.riskType === 'sprint' || item.riskType === 'high_sprint').length;
  const safeCount = items.filter((item) => item.riskType === 'safe').length;
  const citySet = new Set(items.map((item) => item.city).filter(Boolean));
  const majorKeywordMap = new Map();

  items.forEach((item) => {
    const key = (item.majorName || '').slice(0, 2);
    if (key) majorKeywordMap.set(key, (majorKeywordMap.get(key) || 0) + 1);
    if (item.subjectMatched === false) warnings.push(`${item.schoolName}-${item.majorName} 选科要求可能不匹配。`);
    if (preferences.maxTuition && item.tuition && item.tuition > preferences.maxTuition) warnings.push(`${item.schoolName}-${item.majorName} 学费超过预算。`);
    if (`${item.remarks || ''}${item.majorName || ''}`.includes('中外合作')) warnings.push(`${item.schoolName}-${item.majorName} 涉及中外合作，请确认费用和培养方式。`);
  });

  if (sprintCount / total > 0.45) warnings.push('冲刺志愿比例偏高，建议增加稳妥和保底志愿。');
  if (safeCount === 0 && items.length > 0) warnings.push('当前方案缺少保底志愿，建议至少加入若干保底选择。');
  if (citySet.size === 1 && items.length >= 4) warnings.push('志愿过度集中在同一城市，可能放大地域竞争风险。');
  const concentrated = [...majorKeywordMap.values()].some((count) => count / total > 0.7);
  if (concentrated && items.length >= 4) warnings.push('专业方向过于集中，建议增加相关但热度不同的专业。');
  if (!warnings.length) warnings.push('当前方案冲稳保结构相对均衡，但仍需以官方招生计划和章程为准。');

  return {
    ok: warnings.length === 1 && warnings[0].startsWith('当前方案'),
    warnings
  };
}

module.exports = { generateSchemeStrategy, checkSchemeRisk };

