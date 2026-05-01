function percent(value) {
  return `${Math.round(Number(value) || 0)}%`;
}

function rank(value) {
  if (!value) return '-';
  return `${Number(value).toLocaleString()}名`;
}

function money(value) {
  if (!value) return '待定';
  return `${value}元/年`;
}

module.exports = { percent, rank, money };

