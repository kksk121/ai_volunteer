require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const { DISCLAIMER } = require('./utils/constants');

const app = express();
const port = process.env.PORT || 3000;

app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '2mb' }));
app.use(morgan('dev'));

app.use('/api', require('./routes/healthRoutes'));
app.use('/api', require('./routes/provinceRoutes'));
app.use('/api', require('./routes/rankRoutes'));
app.use('/api', require('./routes/recommendationRoutes'));
app.use('/api', require('./routes/schoolRoutes'));
app.use('/api', require('./routes/majorRoutes'));
app.use('/api', require('./routes/schemeRoutes'));
app.use('/api', require('./routes/adminImportRoutes'));

app.use((req, res) => {
  res.status(404).json({ success: false, ok: false, message: '接口不存在', disclaimer: DISCLAIMER });
});

app.use((err, req, res, next) => {
  const status = err.statusCode || 500;
  const message = status >= 500
    ? '服务暂时不可用，请稍后重试'
    : (err.message || '当前省份或科类数据暂未覆盖，请更换条件或使用示例数据体验。');
  if (status >= 500) console.error(err);
  res.status(status).json({ success: false, ok: false, message, disclaimer: DISCLAIMER });
});

if (require.main === module) {
  app.listen(port, () => {
    console.log(`AI志愿助手 API listening on http://localhost:${port}`);
  });
}

module.exports = app;
