const express = require('express');
const majorRepository = require('../repositories/majorRepository');
const { asyncHandler } = require('../utils/response');
const { DISCLAIMER } = require('../utils/constants');
const router = express.Router();

router.get('/majors', asyncHandler(async (req, res) => {
  const items = await majorRepository.listMajors(req.query);
  res.json({ success: true, data: items, items, disclaimer: DISCLAIMER });
}));

router.get('/majors/:id', asyncHandler(async (req, res) => {
  const major = await majorRepository.findById(req.params.id);
  if (!major) {
    return res.status(404).json({
      success: false,
      ok: false,
      message: '专业不存在',
      disclaimer: DISCLAIMER
    });
  }
  res.json({ success: true, data: { ...major, disclaimer: DISCLAIMER }, ...major, disclaimer: DISCLAIMER });
}));

module.exports = router;

