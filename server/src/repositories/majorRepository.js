const prisma = require('../utils/prisma');

function findById(id) {
  return prisma.major.findUnique({ where: { id } });
}

function findByCode(majorCode) {
  return prisma.major.findUnique({ where: { majorCode } });
}

function listMajors(query = {}) {
  const where = {};
  if (query.category) where.category = query.category;
  if (query.discipline) where.discipline = query.discipline;
  if (query.keyword) {
    where.OR = [
      { name: { contains: query.keyword } },
      { majorCode: { contains: query.keyword } },
      { category: { contains: query.keyword } },
      { discipline: { contains: query.keyword } }
    ];
  }
  return prisma.major.findMany({
    where,
    orderBy: [{ category: 'asc' }, { name: 'asc' }],
    take: 100
  });
}

module.exports = { findById, findByCode, listMajors };
