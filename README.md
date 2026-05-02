# AI志愿助手

AI志愿助手是一个高考志愿辅助小程序 MVP。当前默认体验已切换到浙江真实数据链路：浙江 2022-2024 官方历史投档数据、浙江 2025 一分一段表，以及由 2025 投档表派生的招生计划。

预测结果仅供参考，不构成录取承诺。最终录取结果以省级招生考试机构和高校公布信息为准。

## 技术栈

- 前端：微信小程序原生 WXML + WXSS + JS
- 后端：Node.js + Express
- 数据库：SQLite + Prisma ORM
- 推荐解释：MVP 使用 rule-based 模板，预留 `llmService` 扩展
- 数据维护：CSV 导入脚本 + Prisma/SQLite

## 本地启动

```bash
cd server
copy .env.example .env
npm install
npm run db:migrate
npm run db:seed
npm run dev
```

健康检查：

```bash
curl http://localhost:3000/api/health
```

浙江位次换算示例：

```bash
curl -X POST http://localhost:3000/api/rank/convert ^
  -H "Content-Type: application/json" ^
  -d "{\"province\":\"浙江\",\"year\":2025,\"subjectType\":\"普通类\",\"score\":670}"
```

浙江推荐接口示例：

```bash
curl -X POST http://localhost:3000/api/recommendations ^
  -H "Content-Type: application/json" ^
  -d "{\"province\":\"浙江\",\"year\":2025,\"subjectType\":\"普通类\",\"score\":670,\"batch\":\"普通类第一段\",\"riskPreference\":\"balanced\",\"preferences\":{\"cities\":[],\"majorKeywords\":[],\"schoolLevels\":[],\"publicOnly\":false,\"acceptPrivate\":true,\"acceptCooperation\":true,\"maxTuition\":null,\"obeyAdjustment\":true}}"
```

当前推荐接口已支持 `summary.dataStatus = cross_year_history`，表示优先使用 2022-2024 历史投档位次生成 2025 参考推荐。

## 小程序运行

1. 打开微信开发者工具。
2. 导入 `miniprogram/` 目录。
3. 确认 `miniprogram/config/index.js` 的 `API_BASE_URL` 指向本地后端：`http://127.0.0.1:3000`。
4. 启动后端后，在小程序中完成“首页输入 670 -> 立即生成参考方案 -> 推荐页 -> 加入参考方案 -> 方案页 -> 我的页”。

### 微信开发者工具本地请求配置

开发环境请求本地后端时，需要在微信开发者工具中：

1. 进入“详情”。
2. 打开“本地设置”。
3. 勾选“不校验合法域名、web-view、TLS 版本以及 HTTPS 证书”。
4. 清缓存。
5. 重新编译项目。

如果不勾选该设置，微信小程序无法请求 `http://127.0.0.1:3000`。

正式上线时：

- 不能使用 `localhost` 或 `127.0.0.1`。
- 必须部署 HTTPS 后端。
- 必须在微信公众平台配置 request 合法域名。

当前小程序请求超时临时设置为 30000ms，因为后端推荐接口仍可能需要约 12-13 秒。后续需要继续优化推荐接口性能。

## 默认演示参数

```json
{
  "province": "浙江",
  "year": 2025,
  "subjectType": "普通类",
  "score": 670,
  "batch": "普通类第一段",
  "riskPreference": "balanced",
  "preferences": {
    "cities": [],
    "majorKeywords": [],
    "schoolLevels": [],
    "publicOnly": false,
    "acceptPrivate": true,
    "acceptCooperation": true,
    "maxTuition": null,
    "obeyAdjustment": true
  }
}
```

本地 fallback 仍保留，但默认也已切换为浙江，并明确标记为 `fallback_local`。fallback 仅用于后端不可用时保持流程可体验，不代表真实录取结果。

## 数据说明

- 浙江 2025 ScoreSegment：一分一段表。
- 浙江 2022-2024 AdmissionHistory：官方历史投档数据，`sourceType = officialAdmissionHistory`。
- 浙江 2025 AdmissionPlan：由 2025 投档表派生，`sourceType = derived_from_admission_history`。
- 广东 mock/sample 数据保留用于开发回归和旧页面兼容，但不再作为默认体验。

涉及招生计划时请使用“派生招生计划”表述，避免误称为官方发布的招生计划。

## 合规说明

本项目为志愿辅助工具，不采集身份证号、准考证号、真实姓名、手机号。分数、位次、省份和偏好仅用于志愿推荐。预测结果仅供参考，不构成录取承诺。
