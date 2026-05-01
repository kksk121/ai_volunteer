const prisma = require('../utils/prisma');

async function findPlansWithRelations({ province, year, subjectType, batch }) {
  return prisma.admissionPlan.findMany({
    where: { province, year, subjectType, batch },
    include: { school: true, major: true },
    orderBy: [{ school: { name: 'asc' } }, { majorName: 'asc' }]
  });
}

async function findHistoryForPlan(plan) {
  return prisma.admissionHistory.findMany({
    where: {
      province: plan.province,
      subjectType: plan.subjectType,
      batch: plan.batch,
      schoolId: plan.schoolId,
      majorId: plan.majorId,
      majorGroupCode: plan.majorGroupCode
    },
    orderBy: { year: 'desc' },
    take: 3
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
  findHistoryForSchool
};

