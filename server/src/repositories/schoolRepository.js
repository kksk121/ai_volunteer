const prisma = require('../utils/prisma');

function findById(id) {
  return prisma.school.findUnique({ where: { id } });
}

function findByCode(schoolCode) {
  return prisma.school.findUnique({ where: { schoolCode } });
}

function listSchools(query = {}) {
  const where = {};
  if (query.province) where.province = query.province;
  if (query.city) where.city = query.city;
  if (query.level) where.level = query.level;
  if (query.ownership) where.ownership = query.ownership;
  if (query.keyword) {
    where.OR = [
      { name: { contains: query.keyword } },
      { city: { contains: query.keyword } },
      { level: { contains: query.keyword } }
    ];
  }
  return prisma.school.findMany({
    where,
    orderBy: [{ province: 'asc' }, { city: 'asc' }, { name: 'asc' }],
    take: 100
  });
}

module.exports = { findById, findByCode, listSchools };
