const test = require('node:test');
const assert = require('node:assert/strict');
const prisma = require('../utils/prisma');
const { convertScoreToRank } = require('../services/rankService');

test('convertScoreToRank returns exact rank from score segment', async () => {
  await prisma.scoreSegment.upsert({
    where: {
      province_year_subjectType_score: {
        province: 'test',
        year: 2025,
        subjectType: '物理类',
        score: 585
      }
    },
    update: { countAtScore: 10, cumulativeRank: 28500, sourceUrl: 'mock://test' },
    create: {
      province: 'test',
      year: 2025,
      subjectType: '物理类',
      score: 585,
      countAtScore: 10,
      cumulativeRank: 28500,
      sourceUrl: 'mock://test'
    }
  });
  const result = await convertScoreToRank('test', 2025, '物理类', 585);
  assert.equal(result.rank, 28500);
  assert.equal(result.source, 'score_segment');
});

test.after(async () => {
  await prisma.$disconnect();
});

