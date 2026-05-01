const PROVINCE_CODE_MAP = {
  广东: 'guangdong',
  guangdong: 'guangdong'
};

function normalizeProvince(value) {
  return PROVINCE_CODE_MAP[value] || value;
}

module.exports = { normalizeProvince };

