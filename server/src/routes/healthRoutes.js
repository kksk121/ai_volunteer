const express = require('express');
const router = express.Router();

router.get('/health', (req, res) => {
  res.json({ ok: true, message: 'AI志愿助手 API 正常运行' });
});

module.exports = router;

