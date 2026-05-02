const FORBIDDEN_PATTERNS = [
  /保证.{0,4}录取/g,
  /一定.{0,4}录取/g,
  /稳上/g,
  /百分百.{0,4}录取/g,
  /包录取/g,
  /官方预测/g,
  /内部数据/g,
  /最终方案/g
];

function sanitize(text) {
  return FORBIDDEN_PATTERNS.reduce(
    (current, pattern) => current.replace(pattern, '录取结果存在不确定性'),
    text
  );
}

function formatRanks(ranks = []) {
  return ranks.length ? ranks.join('、') : '暂无完整数据';
}

function riskTone(item) {
  if (item.riskType === 'safe') return '风险较低，但仍不构成录取承诺';
  if (item.riskType === 'stable') return '匹配度较高，建议与其他梯度志愿搭配';
  if (item.riskType === 'sprint') return '存在波动风险，适合作为冲刺参考';
  if (item.riskType === 'high_sprint') return '波动风险较高，需要谨慎作为高冲参考';
  return '当前匹配度偏低，不建议作为主要参考';
}

function generateRecommendationReason(item) {
  const advantageText = item.rankAdvantage >= 0
    ? `优于历史平均最低位次约 ${Math.abs(item.rankAdvantage)} 名`
    : `低于历史平均最低位次约 ${Math.abs(item.rankAdvantage)} 名`;
  const planText = item.planChange > 0
    ? '2025 派生计划数相对较充足'
    : item.planChange < 0
      ? '2025 派生计划数偏少'
      : '计划数整体相对平稳';
  const hotText = item.isHotMajor ? '该专业方向热度较高，位次波动可能放大。' : '';

  return sanitize(
    `建议关注 ${item.schoolName} 的 ${item.majorName}。你的当前位次约为 ${item.userRank}，该专业近年最低录取位次为 ${formatRanks(item.minRanks)}，平均最低位次约为 ${item.avgMinRank}，${advantageText}。系统测算概率为 ${item.probability}%，归类为${item.riskLabel}，${riskTone(item)}。${planText}。${hotText}`
  );
}

function generateRiskWarning(item) {
  const warnings = [];
  if (item.riskType === 'safe') {
    warnings.push('保底结果代表当前模型下风险较低，仍需结合正式招生计划和当年报考热度综合判断。');
  }
  if (item.riskType === 'stable') {
    warnings.push('稳妥结果代表匹配度较高，建议继续搭配冲刺和保底志愿形成梯度。');
  }
  if (item.riskType === 'sprint' || item.riskType === 'high_sprint') {
    warnings.push('该志愿存在波动风险，建议不要集中填报同类高热度专业。');
  }
  if (item.isHotMajor) {
    warnings.push('热门专业近年位次波动可能放大。');
  }
  if (item.planChange < 0) {
    warnings.push('计划数偏少会增加不确定性。');
  }
  if (`${item.remarks || ''}${item.majorName || ''}`.includes('中外合作')) {
    warnings.push('该项目可能涉及中外合作或较高学费，请确认家庭预算和培养方式。');
  }
  if (!warnings.length) {
    warnings.push('预测结果仅供参考，不构成录取承诺。');
  }
  return sanitize(warnings.join(''));
}

module.exports = {
  generateRecommendationReason,
  generateRiskWarning,
  sanitize
};
