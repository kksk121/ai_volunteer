const express = require('express');
const { getRecommendations } = require('../services/recommendationService');
const { parse, recommendationSchema } = require('../utils/validators');
const { asyncHandler } = require('../utils/response');
const { normalizeProvince } = require('../utils/province');
const router = express.Router();

router.post('/recommendations', asyncHandler(async (req, res) => {
  const input = parse(recommendationSchema, req.body);
  input.province = normalizeProvince(input.province);
  const data = await getRecommendations(input);
  res.json(data);
}));

module.exports = router;
