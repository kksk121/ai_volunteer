const express = require('express');
const importService = require('../services/importService');
const { asyncHandler } = require('../utils/response');
const router = express.Router();

const mapping = {
  'score-segments': 'score-segments',
  'batch-lines': 'batch-lines',
  schools: 'schools',
  majors: 'majors',
  'admission-history': 'history',
  'admission-plans': 'plans'
};

Object.entries(mapping).forEach(([routeName, type]) => {
  router.post(`/admin/import/${routeName}`, asyncHandler(async (req, res) => {
    const filePath = req.body.filePath;
    if (!filePath) return res.status(400).json({ ok: false, message: '请提供 filePath' });
    const count = await importService.runImport(type, filePath);
    res.json({ ok: true, type, count });
  }));
});

module.exports = router;

