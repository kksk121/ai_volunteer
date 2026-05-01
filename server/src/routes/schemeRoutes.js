const express = require('express');
const schemeRepository = require('../repositories/schemeRepository');
const { checkSchemeRisk } = require('../services/schemeRiskService');
const { parse, schemeSchema } = require('../utils/validators');
const { asyncHandler } = require('../utils/response');
const { DISCLAIMER } = require('../utils/constants');
const router = express.Router();

router.post('/schemes', asyncHandler(async (req, res) => {
  const input = parse(schemeSchema, req.body);
  const scheme = await schemeRepository.createScheme(input);
  res.json({ ...scheme, items: input.items, riskCheck: checkSchemeRisk(input.items), disclaimer: DISCLAIMER });
}));

router.get('/schemes', asyncHandler(async (req, res) => {
  if (!req.query.userId) return res.status(400).json({ ok: false, message: '缺少 userId', disclaimer: DISCLAIMER });
  const rows = await schemeRepository.listSchemes(req.query.userId);
  res.json({ items: rows, disclaimer: DISCLAIMER });
}));

module.exports = router;

