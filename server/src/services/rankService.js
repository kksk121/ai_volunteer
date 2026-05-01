const scoreSegmentRepository = require('../repositories/scoreSegmentRepository');

async function convertScoreToRank(province, year, subjectType, score) {
  const exact = await scoreSegmentRepository.findExact({ province, year, subjectType, score });
  const row = exact || await scoreSegmentRepository.findNearest({ province, year, subjectType, score });
  if (!row) {
    const err = new Error('当前省份、年份或科类的一分一段数据暂未覆盖');
    err.statusCode = 404;
    throw err;
  }
  return {
    score,
    rank: row.cumulativeRank,
    sameScoreCount: row.countAtScore,
    source: exact ? 'score_segment' : 'nearest_score_segment',
    matchedScore: row.score,
    message: `根据一分一段表估算，当前分数对应位次约为 ${row.cumulativeRank} 名`
  };
}

module.exports = { convertScoreToRank };

