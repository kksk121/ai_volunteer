const express = require('express');
const prisma = require('../utils/prisma');
const { asyncHandler } = require('../utils/response');
const { normalizeProvince } = require('../utils/province');
const router = express.Router();

router.get('/provinces', asyncHandler(async (req, res) => {
  const rows = await prisma.province.findMany({ orderBy: { name: 'asc' } });
  res.json(rows.map((row) => ({ code: row.code, name: row.name })));
}));

router.get('/batch-lines', asyncHandler(async (req, res) => {
  const { province, year, subjectType } = req.query;
  const rows = await prisma.batchLine.findMany({
    where: { province: normalizeProvince(province), year: Number(year), subjectType },
    orderBy: { controlLine: 'desc' }
  });
  res.json(rows);
}));

module.exports = router;
