const express = require('express');
const { convertScoreToRank } = require('../services/rankService');
const { parse, rankConvertSchema } = require('../utils/validators');
const { asyncHandler } = require('../utils/response');
const { normalizeProvince } = require('../utils/province');
const router = express.Router();

router.post('/rank/convert', asyncHandler(async (req, res) => {
  const input = parse(rankConvertSchema, req.body);
  input.province = normalizeProvince(input.province);
  if (input.rank) {
    return res.json({
      score: input.score,
      rank: input.rank,
      sameScoreCount: null,
      source: 'user_input',
      message: `已使用用户输入位次 ${input.rank} 名`
    });
  }
  const result = await convertScoreToRank(input.province, input.year, input.subjectType, input.score);
  res.json(result);
}));

module.exports = router;
