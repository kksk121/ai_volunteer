const prisma = require('../utils/prisma');

function historyKey(row) {
  return [
    row.province,
    row.subjectType,
    row.batch,
    row.schoolId,
    row.majorId,
    row.majorGroupCode || ''
  ].join('|');
}

async function findPlansWithRelations({ province, year, subjectType, batch }) {
  return prisma.admissionPlan.findMany({
    where: { province, year, subjectType, batch },
    include: { school: true, major: true },
    orderBy: [{ school: { name: 'asc' } }, { majorName: 'asc' }]
  });
}

async function findHistoryForPlan(plan, targetYear) {
  const baseWhere = {
    province: plan.province,
    subjectType: plan.subjectType,
    batch: plan.batch,
    schoolId: plan.schoolId,
    majorId: plan.majorId,
    majorGroupCode: plan.majorGroupCode
  };

  const historicalRows = await prisma.admissionHistory.findMany({
    where: {
      ...baseWhere,
      year: { lt: targetYear }
    },
    orderBy: { year: 'desc' },
    take: 3
  });

  if (historicalRows.length >= 3) {
    return { rows: historicalRows, dataStatus: 'cross_year_history' };
  }

  if (historicalRows.length > 0) {
    return { rows: historicalRows, dataStatus: 'partial_cross_year_history' };
  }

  // TODO: 正式版本应使用 targetYear + historyYears，不能用同一年投档数据预测同一年。
  const demoRows = await prisma.admissionHistory.findMany({
    where: {
      ...baseWhere,
      year: targetYear
    },
    orderBy: { year: 'desc' },
    take: 3
  });

  return { rows: demoRows, dataStatus: demoRows.length ? 'historical_demo' : 'missing_history' };
}

async function findHistoryForPlans(plans, targetYear) {
  if (!plans.length) return new Map();

  const first = plans[0];
  const baseWhere = {
    province: first.province,
    subjectType: first.subjectType,
    batch: first.batch
  };
  const schoolIds = [...new Set(plans.map((plan) => plan.schoolId))];
  const majorIds = [...new Set(plans.map((plan) => plan.majorId))];

  const [historicalRows, demoRows] = await Promise.all([
    prisma.admissionHistory.findMany({
      where: {
        ...baseWhere,
        schoolId: { in: schoolIds },
        majorId: { in: majorIds },
        year: { lt: targetYear }
      },
      orderBy: [{ year: 'desc' }]
    }),
    prisma.admissionHistory.findMany({
      where: {
        ...baseWhere,
        schoolId: { in: schoolIds },
        majorId: { in: majorIds },
        year: targetYear
      },
      orderBy: [{ year: 'desc' }]
    })
  ]);

  const historicalByKey = new Map();
  historicalRows.forEach((row) => {
    const key = historyKey(row);
    if (!historicalByKey.has(key)) historicalByKey.set(key, []);
    historicalByKey.get(key).push(row);
  });

  const demoByKey = new Map();
  demoRows.forEach((row) => {
    const key = historyKey(row);
    if (!demoByKey.has(key)) demoByKey.set(key, []);
    demoByKey.get(key).push(row);
  });

  const result = new Map();
  plans.forEach((plan) => {
    const key = historyKey(plan);
    const historical = (historicalByKey.get(key) || []).slice(0, 3);
    if (historical.length >= 3) {
      result.set(key, { rows: historical, dataStatus: 'cross_year_history' });
      return;
    }
    if (historical.length > 0) {
      result.set(key, { rows: historical, dataStatus: 'partial_cross_year_history' });
      return;
    }

    // TODO: 正式版本应使用 targetYear + historyYears，不能用同一年投档数据预测同一年。
    const demo = (demoByKey.get(key) || []).slice(0, 3);
    result.set(key, { rows: demo, dataStatus: demo.length ? 'historical_demo' : 'missing_history' });
  });

  return result;
}

async function findHistoricalRowsForPlans(plans, targetYear) {
  if (!plans.length) return [];
  const first = plans[0];
  return prisma.admissionHistory.findMany({
    where: {
      province: first.province,
      subjectType: first.subjectType,
      batch: first.batch,
      year: { lt: targetYear },
      excludeFromRecommendation: false
    },
    orderBy: [{ year: 'desc' }]
  });
}

async function findDemoRowsForPlans(plans, targetYear) {
  if (!plans.length) return [];
  const first = plans[0];
  return prisma.admissionHistory.findMany({
    where: {
      province: first.province,
      subjectType: first.subjectType,
      batch: first.batch,
      year: targetYear,
      excludeFromRecommendation: false
    },
    orderBy: [{ year: 'desc' }]
  });
}

async function findHistoryForSchool({ schoolId, province, subjectType, batch }) {
  return prisma.admissionHistory.findMany({
    where: { schoolId, province, subjectType, batch },
    include: { major: true },
    orderBy: [{ year: 'desc' }, { minRank: 'asc' }]
  });
}

module.exports = {
  findPlansWithRelations,
  findHistoryForPlan,
  findHistoryForPlans,
  findHistoricalRowsForPlans,
  findDemoRowsForPlans,
  historyKey,
  findHistoryForSchool
};
