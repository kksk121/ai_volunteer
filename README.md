# AI志愿助手

AI志愿助手是一个“AI 高考志愿填报微信小程序”MVP。用户输入省份、年份、科类、分数或位次和偏好后，后端基于 mock/sample 一分一段表、批次线、历年录取位次和招生计划生成冲稳保推荐，并给出规则化 AI 解释。

> 本系统预测结果基于公开数据、历年录取情况和算法模型生成，仅供志愿填报参考，不构成录取承诺。最终录取结果以省级招生考试机构和高校公布为准。

## 技术栈

- 前端：微信小程序原生 WXML + WXSS + JS + JSON
- 后端：Node.js + Express
- 数据库：SQLite + Prisma ORM
- AI 解释：MVP 使用 rule-based 模板，预留 `llmService` 扩展位
- 数据维护：CSV 示例数据、导入脚本、seed 脚本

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

推荐接口示例：

```bash
curl -X POST http://localhost:3000/api/recommendations ^
  -H "Content-Type: application/json" ^
  -d "{\"province\":\"guangdong\",\"year\":2025,\"subjectType\":\"物理类\",\"score\":585,\"rank\":28500,\"batch\":\"本科批\",\"riskPreference\":\"balanced\",\"preferences\":{\"cities\":[\"广州\",\"深圳\",\"杭州\"],\"majorKeywords\":[\"计算机\",\"软件\",\"人工智能\"],\"schoolLevels\":[\"双一流\",\"211\"],\"publicOnly\":true,\"acceptPrivate\":false,\"acceptCooperation\":false,\"maxTuition\":10000,\"obeyAdjustment\":true}}"
```

## 小程序运行

1. 打开微信开发者工具。
2. 导入 `miniprogram/` 目录。
3. 确认 `miniprogram/config/index.js` 的 `apiBaseUrl` 指向本地后端：`http://127.0.0.1:3000/api`。
4. 启动后端后，在小程序中完成“开始测算 -> 偏好设置 -> 查看推荐 -> 加入方案”。

### 微信开发者工具合法域名

开发环境请求本地后端时，如果控制台提示 `request 合法域名校验出错`，需要在微信开发者工具中：

1. 打开右上角“详情”。
2. 进入“本地设置”。
3. 勾选“不校验合法域名、web-view、TLS 版本以及 HTTPS 证书”。

本项目的小程序端已经内置 mock/sample fallback。即使本地后端未启动、请求超时或被合法域名校验拦截，首页和推荐页也会使用本地演示数据继续展示参考推荐。

正式上线时不能使用 `localhost` 或 `127.0.0.1`，必须将后端部署到 HTTPS 服务，并在小程序后台配置合法 request 域名。

## 数据导入

示例 CSV 位于 `data/`，全部标记为 `mock://sample`，不能当作真实官方数据。

```bash
cd server
npm run import:score-segments
npm run import:batch-lines
npm run import:schools
npm run import:majors
npm run import:history
npm run import:plans
```

真实上线时，数据应来自省教育考试院、教育部阳光高考平台、高校本科招生网、高校招生章程、教育部专业目录或合法授权的数据服务商。不要爬取未经授权的商业志愿填报平台数据。

## 已完成阶段记录

- 第一步：创建 monorepo 结构、README、基础配置。
- 第二步：实现 Express API、Prisma schema、SQLite、seed 数据。
- 第三步：实现分数转位次、概率计算、冲稳保分类、推荐理由和方案风险检查。
- 第四步：实现微信小程序页面、组件、请求封装、本地缓存和免责声明。
- 第五步：实现 CSV 示例数据、导入脚本、数据校验和异常日志。
- 第六步：补充文档与基础单元测试。
- 第七步：完成小程序产品化 UI 改造，升级首页、输入、偏好、结果、推荐、方案、详情和我的页面。
- 第八步：完成第二轮体验闭环优化，修复推荐页默认空状态、统一缓存 key、补齐我的页和方案页引导。

## 本次 UI 与交互改造

- 首页升级为正式首屏：Hero、快速测算、四宫格入口、数据能力、三步流程和轻量免责声明。
- TabBar 增加本地 PNG 图标，选中状态使用品牌主色。
- 推荐页增加报告摘要、冲稳保 Tabs、城市/关键词筛选、概率排序和加入状态。
- 方案页支持上移、下移、删除、清空和本地/后端保存参考方案。
- 新增学校列表和专业列表页，可搜索 seed 数据并进入详情。
- 全局样式系统统一颜色、卡片、按钮、标签、输入框和安全区适配。
- 所有录取概率相关位置保留“仅供参考，不构成录取承诺”提示。

## 第二轮体验修复

- 首页 Hero 降低装饰干扰，将“3步”浮层改为横向流程提示。
- 首页“快速测一测”可直接请求推荐接口，成功后进入推荐页。
- 推荐页无缓存时自动使用默认示例条件，不再默认空白。
- 推荐页展示测算摘要、数据状态、分组数量、筛选标签和更完整的推荐卡片。
- 加入方案统一写入 `volunteerSchemeItems`，按钮即时变为“已加入”。
- 方案页空状态补充“如何组成参考方案”说明，并提供示例推荐入口。
- 我的页补齐用户状态、最近测算、参考方案统计和清除本地数据。
- 学校/专业列表保留 mock/sample 数据说明。
- 第三轮修复运行错误：补齐页面注册检查、修复 profile 页面顶层异常风险、移除组件 wxss 违规选择器、增加本地 fallback 数据和合法域名说明。

默认示例参数：

```json
{
  "province": "广东",
  "year": 2025,
  "subjectType": "物理类",
  "score": 585,
  "batch": "本科批",
  "riskPreference": "balanced"
}
```

当前 mock/sample 数据范围：广东物理类演示数据、近 3 年录取样例、2025 招生计划样例。正式上线需接入官方或合法授权数据源。

完整流程验证：

1. 首页输入 `585`，点击“立即生成参考方案”。
2. 推荐页查看默认推荐结果，按城市或关键词筛选。
3. 点击“加入方案”，按钮变为“已加入”。
4. 进入方案页，检查上移、下移、删除、清空和保存本地。
5. 进入我的页，查看最近测算和参考方案统计。

## 合规说明

本项目为志愿辅助工具，不采集身份证号、准考证号、真实姓名、手机号。分数、位次、省份、偏好只用于志愿推荐。结果仅供参考，不构成录取承诺。
