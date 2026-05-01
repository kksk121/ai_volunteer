const express = require('express');
const schoolRepository = require('../repositories/schoolRepository');
const admissionRepository = require('../repositories/admissionRepository');
const { asyncHandler } = require('../utils/response');
const { DISCLAIMER } = require('../utils/constants');
const router = express.Router();

router.get('/schools', asyncHandler(async (req, res) => {
  const items = await schoolRepository.listSchools(req.query);
  res.json({ success: true, data: items, items, disclaimer: DISCLAIMER });
}));

router.get('/schools/:id', asyncHandler(async (req, res) => {
  const school = await schoolRepository.findById(req.params.id);
  if (!school) {
    return res.status(404).json({
      success: false,
      ok: false,
      message: '学校不存在',
      disclaimer: DISCLAIMER
    });
  }
  const history = await admissionRepository.findHistoryForSchool({
    schoolId: school.id,
    province: req.query.province || 'guangdong',
    subjectType: req.query.subjectType || '物理类',
    batch: req.query.batch || '本科批'
  });
  res.json({ success: true, data: { ...school, history, disclaimer: DISCLAIMER }, ...school, history, disclaimer: DISCLAIMER });
}));

module.exports = router;

