const DEFAULT_PROVINCE = '浙江';
const DEFAULT_PROVINCE_CODE = 'zhejiang';
const DEFAULT_YEAR = 2025;
const DEFAULT_SUBJECT_TYPE = '普通类';
const DEFAULT_SCORE = 670;
const DEFAULT_RANK = 3718;
const DEFAULT_BATCH = '普通类第一段';
const DEFAULT_RISK_PREFERENCE = 'balanced';
const DEFAULT_DATA_STATUS_TEXT = '浙江 2022-2024 官方历史投档数据 + 2025 派生招生计划';

const DEFAULT_PREFERENCES = {
  cities: [],
  majorKeywords: [],
  schoolLevels: [],
  publicOnly: false,
  acceptPrivate: true,
  acceptCooperation: true,
  maxTuition: null,
  obeyAdjustment: true
};

const DEFAULT_ANALYSIS_INPUT = {
  province: DEFAULT_PROVINCE,
  provinceCode: DEFAULT_PROVINCE_CODE,
  provinceName: DEFAULT_PROVINCE,
  year: DEFAULT_YEAR,
  subjectType: DEFAULT_SUBJECT_TYPE,
  score: DEFAULT_SCORE,
  rank: DEFAULT_RANK,
  batch: DEFAULT_BATCH,
  riskPreference: DEFAULT_RISK_PREFERENCE
};

const DATA_STATUS_TEXT = {
  cross_year_history: '跨年历史推荐：基于 2022-2024 历史投档位次 + 2025 派生计划',
  partial_cross_year_history: '部分跨年历史推荐：已优先使用可用历史年份 + 2025 派生计划',
  historical_demo: '演示推荐：当前使用同年历史数据回退结果',
  fallback_local: '本地演示数据：后端暂不可用'
};

module.exports = {
  DEFAULT_PROVINCE,
  DEFAULT_PROVINCE_CODE,
  DEFAULT_YEAR,
  DEFAULT_SUBJECT_TYPE,
  DEFAULT_SCORE,
  DEFAULT_RANK,
  DEFAULT_BATCH,
  DEFAULT_RISK_PREFERENCE,
  DEFAULT_DATA_STATUS_TEXT,
  DEFAULT_PREFERENCES,
  DEFAULT_ANALYSIS_INPUT,
  DATA_STATUS_TEXT
};
