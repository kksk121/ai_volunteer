const prisma = require('../utils/prisma');

async function findExact({ province, year, subjectType, score }) {
  return prisma.scoreSegment.findUnique({
    where: { province_year_subjectType_score: { province, year, subjectType, score } }
  });
}

async function findNearest({ province, year, subjectType, score }) {
  const rows = await prisma.scoreSegment.findMany({
    where: { province, year, subjectType },
    orderBy: { score: 'desc' }
  });
  if (!rows.length) return null;
  return rows.reduce((best, row) => {
    const diff = Math.abs(row.score - score);
    const bestDiff = Math.abs(best.score - score);
    return diff < bestDiff ? row : best;
  }, rows[0]);
}

module.exports = { findExact, findNearest };

