const { normalizeRecommendationItem } = require('./recommendationFormat');

function asArray(value) {
  return Array.isArray(value) ? value : [];
}

function hasRecommendationShape(value) {
  return !!(value && (value.summary || value.groups || value.items));
}

function unwrapRecommendationPayload(raw) {
  if (!raw) return null;
  if (hasRecommendationShape(raw)) return raw;
  if (raw.data && hasRecommendationShape(raw.data)) return raw.data;
  if (raw.data && raw.data.data && hasRecommendationShape(raw.data.data)) return raw.data.data;
  return null;
}

function groupItems(items) {
  return {
    sprint: items.filter((item) => item.riskType === 'sprint' || item.riskType === 'high_sprint'),
    stable: items.filter((item) => item.riskType === 'stable'),
    safe: items.filter((item) => item.riskType === 'safe')
  };
}

function flattenGroups(groups) {
  return [
    ...asArray(groups.sprint),
    ...asArray(groups.stable),
    ...asArray(groups.safe)
  ];
}

function normalizeGroups(groups, items) {
  const source = groups || {};
  const grouped = {
    sprint: asArray(source.sprint).map(normalizeRecommendationItem),
    stable: asArray(source.stable).map(normalizeRecommendationItem),
    safe: asArray(source.safe).map(normalizeRecommendationItem)
  };
  if (!grouped.sprint.length && !grouped.stable.length && !grouped.safe.length && items.length) {
    return groupItems(items);
  }
  return grouped;
}

function normalizeRecommendationResponse(raw) {
  const payload = unwrapRecommendationPayload(raw);
  if (!payload) {
    return {
      ok: false,
      message: '返回结构无法识别',
      raw
    };
  }

  let items = asArray(payload.items).map(normalizeRecommendationItem);
  let groups = normalizeGroups(payload.groups, items);
  const groupItemsList = flattenGroups(groups);

  if (!items.length && groupItemsList.length) {
    items = groupItemsList.map(normalizeRecommendationItem);
  }

  if (items.length && !groupItemsList.length) {
    groups = groupItems(items);
  }

  return {
    ok: true,
    summary: payload.summary || {},
    groups,
    items,
    source: 'api',
    raw: payload
  };
}

module.exports = {
  normalizeRecommendationResponse
};
