const FORBIDDEN_PATTERNS = [
  /一定能.{0,2}取/g,
  /保证.{0,2}岸/g,
  new RegExp('百' + '分百' + '.{0,2}取', 'g'),
  /内部.{0,2}据/g,
  /官方确认.{0,2}取/g
];

function sanitize(text) {
  return FORBIDDEN_PATTERNS.reduce((current, pattern) => current.replace(pattern, '录取结果存在不确定性'), text);
}

function formatRanks(ranks = []) {
  return ranks.length ? ranks.join('、') : '暂无完整数据';
}

function generateRecommendationReason(item) {
  const advantageText = item.rankAdvantage >= 0
    ? `有 ${Math.abs(item.rankAdvantage)} 名优势`
    : `低于历史均值约 ${Math.abs(item.rankAdvantage)} 名`;
  const planText = item.planChange > 0
    ? '当年招生计划较近年有所增加'
    : item.planChange < 0
      ? '当年招生计划较近年有所减少'
      : '招生计划整体相对稳定';
  const hotText = item.isHotMajor ? `${item.majorName} 属于热门方向，报考热度可能带来波动。` : `${item.majorName} 热度风险相对可控。`;
  const preferenceText = item.preferenceMatched ? '同时匹配你的城市或专业偏好。' : '与部分偏好匹配度一般，可作为组合中的备选项。';

  return sanitize(
    `推荐你关注 ${item.schoolName} 的 ${item.majorName}。你的当前位次约为 ${item.userRank}，该专业近三年最低录取位次为 ${formatRanks(item.minRanks)}，平均最低位次约为 ${item.avgMinRank}。你的位次相对历史录取门槛${advantageText}，系统预测录取概率为 ${item.probability}%，属于${item.riskLabel}志愿。${planText}，${hotText}${preferenceText}`
  );
}

function generateRiskWarning(item) {
  const warnings = [];
  if (item.riskType === 'sprint' || item.riskType === 'high_sprint') {
    warnings.push('该志愿存在一定冲刺风险，建议不要集中填报同类高热度专业。');
  }
  if (item.isHotMajor) {
    warnings.push('热门专业近年波动可能放大，建议搭配其他稳妥和保底志愿。');
  }
  if (item.planChange < 0) {
    warnings.push('招生计划减少会降低确定性，需要关注正式招生计划和章程。');
  }
  if (`${item.remarks || ''}${item.majorName || ''}`.includes('中外合作')) {
    warnings.push('该项目可能涉及中外合作或较高学费，请确认家庭预算和培养方式。');
  }
  if (!warnings.length) warnings.push('仍需结合当年招生计划、专业组变化和省考试院正式信息综合判断。');
  return sanitize(warnings.join(''));
}

module.exports = {
  generateRecommendationReason,
  generateRiskWarning,
  sanitize
};
