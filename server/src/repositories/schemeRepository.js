const prisma = require('../utils/prisma');

function createScheme(data) {
  return prisma.volunteerScheme.create({
    data: {
      userId: data.userId,
      title: data.title,
      province: data.province,
      year: data.year,
      subjectType: data.subjectType,
      score: data.score,
      rank: data.rank,
      riskPreference: data.riskPreference,
      itemsJson: JSON.stringify(data.items || [])
    }
  });
}

async function listSchemes(userId) {
  const rows = await prisma.volunteerScheme.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' }
  });
  return rows.map((row) => ({ ...row, items: JSON.parse(row.itemsJson || '[]') }));
}

module.exports = { createScheme, listSchemes };

