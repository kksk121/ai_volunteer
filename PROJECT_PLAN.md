# AI志愿助手项目完整规划文档

## 1. 项目概述

项目名称：AI志愿助手

项目类型：AI 高考志愿填报微信小程序 MVP

项目目录：`gaokao-ai-volunteer`

项目目标：开发一个面向高考考生和家长的微信小程序志愿辅助决策系统。用户输入省份、高考年份、科类/选科、分数或位次、批次和偏好后，系统基于一分一段表、批次线、历年录取位次、招生计划、院校专业组和专业限制等数据，生成冲、稳、保参考志愿方案，并给出可解释的推荐理由和风险提示。

核心定位：

- 面向高考家庭的志愿辅助决策工具。
- 以位次分析为核心，不直接跨年比较分数。
- 提供预测概率、风险标签、推荐理由和方案风险检查。
- MVP 阶段使用 mock/sample 数据和 rule-based 解释，不强依赖真实大模型 API。

重要合规边界：

- 不承诺录取。
- 所有预测结果仅供参考。
- 最终录取结果以省级招生考试机构和高校公布为准。
- 不采集身份证号、准考证号、真实姓名、手机号。
- 不爬取未经授权的商业志愿填报平台数据。

统一免责声明：

> 本系统预测结果基于公开数据、历年录取情况和算法模型生成，仅供志愿填报参考，不构成录取承诺。最终录取结果以省级招生考试机构和高校公布为准。

轻量提示文案：

> 预测结果仅供参考，不构成录取承诺。

## 2. 当前项目结构

```text
gaokao-ai-volunteer/
├── miniprogram/              # 微信小程序原生前端
├── server/                   # Express + Prisma + SQLite 后端
├── data/                     # mock/sample CSV 示例数据
├── docs/                     # 产品、API、数据库、算法、隐私和免责声明文档
├── README.md
├── PROJECT_PLAN.md
└── .gitignore
```

## 3. 技术栈规划

### 3.1 前端

- 微信小程序原生开发
- WXML + WXSS + JS + JSON
- 不强依赖第三方组件库
- 本地缓存使用 `wx.setStorageSync`，通过 `miniprogram/utils/storage.js` 统一封装
- API 请求通过 `miniprogram/utils/request.js` 统一封装
- 开发环境提供 fallback 演示数据，避免合法域名、后端未启动、timeout 导致页面不可用

### 3.2 后端

- Node.js
- Express
- REST API
- Prisma ORM
- SQLite 开发数据库
- 推荐算法、数据查询、AI 解释均放在后端
- 前端不暴露数据库连接、密钥或 AI API Key

### 3.3 数据库

- 开发环境：SQLite
- ORM：Prisma
- 结构预留后续切换 MySQL/PostgreSQL
- 数据来源字段统一保留 `sourceUrl`

### 3.4 AI 解释

- MVP 阶段使用 rule-based 模板解释
- 不调用真实大模型 API
- 预留后续 `llmService` 接入空间
- AI 解释必须基于结构化数据生成，不允许编造政策、录取结果或内部信息

## 4. 前端页面规划

### 4.1 已规划页面

```text
pages/index/index              首页
pages/input/input              成绩录入页
pages/preference/preference    偏好设置页
pages/result/result            测算报告页
pages/recommend/recommend      推荐院校页
pages/scheme/scheme            参考方案页
pages/schoolList/schoolList    学校列表页
pages/schoolDetail/schoolDetail 学校详情页
pages/majorList/majorList      专业列表页
pages/majorDetail/majorDetail  专业详情页
pages/profile/profile          我的页面
pages/disclaimer/disclaimer    隐私与免责声明页
```

### 4.2 TabBar

TabBar 包含：

- 首页
- 推荐
- 方案
- 我的

要求：

- 使用本地 PNG 图标
- 默认色：`#94A3B8`
- 选中色：`#147D96`
- 不引用远程图片
- tabBar pagePath 必须指向已注册页面

## 5. 核心用户流程

### 5.1 主流程

1. 用户进入首页。
2. 在首页快速输入分数，或点击开始智能测算。
3. 录入年份、省份、科类/选科、分数、位次、批次、风险偏好。
4. 设置城市、专业、学校层级、学费和办学性质偏好。
5. 后端生成冲稳保推荐结果。
6. 用户在推荐页查看学校和专业推荐。
7. 用户将推荐项加入参考方案。
8. 用户在方案页调整顺序、删除、清空或保存本地方案。
9. 用户在我的页查看最近测算和参考方案统计。

### 5.2 开发环境 fallback 流程

在微信开发者工具中，如果出现以下情况：

- request 合法域名校验失败
- localhost/127.0.0.1 无法请求
- 后端未启动
- 请求 timeout
- API 返回空推荐

前端自动使用 `miniprogram/services/fallbackData.js` 中的 mock/sample 演示数据，保证用户仍能完成：

首页 → 推荐页 → 加入方案 → 方案页 → 我的页

## 6. 首页规划

首页目标：用户打开后 5 秒内知道这是 AI 志愿测算工具，并能马上开始测算。

首页模块：

1. Hero 区
   - 标题：AI志愿助手
   - 副标题：输入分数、省份和选科，生成冲稳保参考方案。
   - 标签：位次分析、概率预测、风险提示
   - 流程提示：输入成绩 → 设置偏好 → 生成方案
   - 主按钮：开始智能测算
   - 次按钮：查看示例方案

2. 快速测一测
   - 省份：默认广东
   - 科类：默认物理类
   - 分数输入：placeholder 为“例如 585”
   - 按钮：立即生成参考方案
   - 后端失败时使用 fallback 推荐

3. 常用入口
   - 智能推荐
   - 查学校
   - 查专业
   - 我的方案

4. 数据能力
   - 示例省份：广东
   - 近 3 年录取数据
   - 冲稳保方案分层

5. 数据覆盖提示
   - 当前为 MVP 演示数据，已内置广东物理类 mock/sample 数据。

6. 轻量免责声明
   - 预测结果仅供参考，不构成录取承诺。

## 7. 推荐页规划

推荐页目标：默认打开即可看到推荐内容，不因接口失败显示空白。

### 7.1 默认加载策略

1. 读取 `latestRecommendations`。
2. 如果缓存有推荐数据，直接展示。
3. 如果没有缓存，读取 `latestAnalysisInput` 或 `recentInput`。
4. 如果仍没有输入，使用默认示例参数：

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

5. 调用 `/api/recommendations`。
6. 如果 API 成功且结果非空，展示 API 数据。
7. 如果失败或结果为空，展示 fallback 本地演示数据。

### 7.2 推荐页展示内容

- 顶部摘要卡：
  - 省份
  - 科类
  - 分数
  - 位次
  - 推荐数量
  - 策略
  - 数据状态：用户测算 / demo-api / fallback-local / 本地演示数据

- 分组 Tabs：
  - 全部
  - 冲刺
  - 稳妥
  - 保底
  - 每个 tab 显示数量

- 筛选：
  - 搜索框：城市、专业、学校名
  - 排序：概率从高到低 / 概率从低到高
  - 城市标签：基于当前推荐项生成

- 推荐卡片：
  - 学校名称
  - 专业名称
  - 城市
  - 学校层级
  - 办学性质
  - 预测概率
  - 风险标签
  - 近三年最低位次
  - 招生计划
  - 推荐理由
  - 风险提示
  - 查看详情
  - 加入方案 / 已加入

### 7.3 加入方案

- 写入统一缓存 key：`volunteerSchemeItems`
- 禁止重复加入同一 `schoolId + majorId + majorGroupCode`
- 加入后按钮变为“已加入”
- toast：已加入参考方案

## 8. 方案页规划

方案页目标：让用户看到一张可调整的参考志愿方案表。

### 8.1 空状态

如果没有添加志愿，展示：

- 图标：📋
- 标题：还没有添加志愿
- 描述：去推荐页选择适合你的学校和专业，组成冲稳保参考方案。
- 主按钮：去添加志愿
- 次按钮：查看示例推荐

说明卡：

- 冲刺：少量选择，有机会但波动较大
- 稳妥：重点配置，匹配度较高
- 保底：必须保留，降低滑档风险

### 8.2 已添加状态

展示：

- 已添加数量
- 冲刺数量
- 稳妥数量
- 保底数量
- 风险提示

列表项展示：

- 序号
- 学校
- 专业
- 城市
- 预测概率
- 风险标签

操作：

- 上移
- 下移
- 删除，删除前二次确认
- 保存参考方案
- 清空方案
- 导出图片，MVP 显示开发中

保存策略：

- 未同意隐私或未登录时，仅保存到本地设备
- 已同意时可调用后端保存

## 9. 我的页面规划

我的页目标：未登录状态也有完整内容，不出现空白。

模块：

1. 用户状态卡
   - 标题：我的
   - 副标题：本地保存测算记录和参考方案
   - 状态：未登录模式
   - 提示：数据仅保存在本地设备

2. 最近测算卡
   - 读取 `latestAnalysisInput` 或 `recentInput`
   - 展示省份、科类、分数、位次、风险偏好
   - 按钮：继续查看推荐
   - 无数据时展示“暂无测算记录”和“去测一测”

3. 我的参考方案卡
   - 读取 `volunteerSchemeItems`
   - 展示已添加数量、冲刺、稳妥、保底数量
   - 按钮：查看参考方案
   - 无数据时展示“还没有保存参考方案”和“去添加志愿”

4. 功能列表
   - 数据说明
   - 隐私政策
   - 免责声明
   - 清除本地数据

5. 清除本地数据
   - showModal 二次确认
   - 清除：
     - `recentInput`
     - `latestAnalysisInput`
     - `latestRecommendations`
     - `volunteerSchemeItems`
     - `userPreferences`
     - `privacyAgreed`
   - toast：本地数据已清除

## 10. 学校与专业列表规划

### 10.1 学校列表

功能：

- 默认加载 seed/mock 数据
- 搜索学校名称、城市或层级
- 后端失败时使用 fallback 学校数据
- 卡片展示：
  - 学校名
  - 城市
  - 层级
  - 办学性质
  - 标签
  - 简介
- 点击进入学校详情

### 10.2 专业列表

功能：

- 默认加载 seed/mock 数据
- 搜索专业名称、代码、专业类或学科门类
- 后端失败时使用 fallback 专业数据
- 卡片展示：
  - 专业名
  - 专业代码
  - 专业类
  - 学科门类
  - 学制
- 点击进入专业详情

## 11. 本地缓存规划

统一通过 `miniprogram/utils/storage.js` 管理。

标准 key：

```text
privacyAgreed
recentInput
latestAnalysisInput
latestRecommendations
volunteerSchemeItems
userPreferences
```

兼容旧 key：

```text
lastInput
lastRecommendation
lastPreferences
tempScheme
localSavedScheme
```

原则：

- 页面不要直接散落调用 `wx.setStorageSync`
- 推荐页、方案页、我的页必须读取同一份 `volunteerSchemeItems`
- 首页快速测算和输入页必须写入 `recentInput` 与 `latestAnalysisInput`
- 推荐成功后写入 `latestRecommendations`
- 清除本地数据时只清理项目相关 key

## 12. 后端 API 规划

### 12.1 健康检查

```http
GET /api/health
```

### 12.2 省份列表

```http
GET /api/provinces
```

### 12.3 批次线

```http
GET /api/batch-lines?province=guangdong&year=2025&subjectType=物理类
```

### 12.4 分数转位次

```http
POST /api/rank/convert
```

### 12.5 志愿推荐

```http
POST /api/recommendations
```

默认示例参数必须返回非空：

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

### 12.6 学校列表与详情

```http
GET /api/schools
GET /api/schools/:id
```

支持：

- `keyword`
- `province`
- `city`
- `level`
- `ownership`

### 12.7 专业列表与详情

```http
GET /api/majors
GET /api/majors/:id
```

支持：

- `keyword`
- `category`
- `discipline`

### 12.8 方案保存

```http
POST /api/schemes
GET /api/schemes?userId=xxx
```

## 13. 推荐算法规划

核心原则：

1. 以位次为核心。
2. 位次数字越小，成绩越好。
3. 用户位次优于历史最低位次，概率提高。
4. 用户位次低于历史最低位次，概率下降。
5. 招生计划扩招提高概率，缩招降低概率。
6. 热门专业适当降低概率。
7. 不符合选科要求直接排除。
8. 不符合用户偏好限制时过滤。

风险分类：

- `probability >= 85`：保底
- `65 <= probability < 85`：稳妥
- `40 <= probability < 65`：冲刺
- `20 <= probability < 40`：高冲
- `< 20`：不建议

方案风险检查：

- 是否冲刺过多
- 是否没有保底
- 是否集中在同一城市
- 是否专业过于集中
- 是否存在选科不匹配
- 是否学费超预算
- 是否存在中外合作提醒

## 14. 数据规划

### 14.1 MVP 数据

当前使用 mock/sample 数据：

- 广东物理类
- 2025 一分一段表示例
- 2025 批次线示例
- 10+ 所示例学校
- 10+ 个示例专业
- 近 3 年录取样例
- 2025 招生计划样例

### 14.2 真实上线数据来源

真实上线应来自：

- 省教育考试院
- 教育部阳光高考平台
- 高校本科招生网
- 高校招生章程
- 教育部专业目录
- 合法授权的数据服务商

禁止：

- 爬取未经授权的商业志愿填报平台数据
- 将 mock/sample 数据伪装成真实官方数据

## 15. 开发环境说明

小程序开发环境 API 地址：

```js
http://127.0.0.1:3000/api
```

如果微信开发者工具提示合法域名错误，需要：

1. 打开微信开发者工具右上角“详情”
2. 进入“本地设置”
3. 勾选“不校验合法域名、web-view、TLS 版本以及 HTTPS 证书”

正式上线要求：

- 不能使用 localhost 或 127.0.0.1
- 后端必须部署到 HTTPS 服务
- 小程序后台必须配置合法 request 域名

## 16. 已完成开发阶段

### 第一轮：基础 MVP

- 创建 monorepo 结构
- 实现 Express API
- 实现 Prisma schema
- 实现 SQLite 初始化
- 实现 seed 数据
- 实现核心推荐算法
- 实现小程序 10 个基础页面
- 实现 CSV 导入脚本
- 补充基础文档和测试

### 第二轮：产品化 UI 与主流程

- 首页 Hero 改造
- 快速测算入口
- 推荐页摘要、Tabs、筛选和推荐卡片
- 方案页上移、下移、删除、清空
- 我的页最近测算和方案统计
- 新增学校列表和专业列表
- 增加本地 TabBar 图标
- 增强 mock/sample 数据提示

### 第三轮：运行错误与 fallback 修复

- 修复 profile 页面注册和空白问题
- 修复 component wxss 标签选择器错误
- 检查并避免页面 JS 被其他模块引用
- 增加 fallbackData.js
- 请求失败时推荐页仍展示本地演示数据
- 首页快速测算失败时仍可进入推荐页
- 学校/专业列表失败时使用 fallback 数据
- README 增加微信开发者工具合法域名配置说明

## 17. 验收标准

### 17.1 前端

- 微信开发者工具中页面可正常注册
- 首页能输入分数并进入推荐页
- 推荐页默认能展示推荐卡片
- 推荐页 Tabs 数量不是全 0
- 推荐页可搜索、筛选、排序
- 推荐项可加入参考方案
- 方案页能显示已加入志愿
- 方案页支持上移、下移、删除、清空
- 我的页不空白
- 学校列表和专业列表可展示数据
- 后端不可用时 fallback 生效

### 17.2 后端

- `npm run db:migrate` 通过
- `npm run db:seed` 通过
- `npm test` 通过
- `npm run dev` 可启动
- `GET /api/health` 正常
- 默认推荐参数返回非空
- `GET /api/schools` 返回非空
- `GET /api/majors` 返回非空

### 17.3 合规

禁止出现以下表述：

- 保证录取
- 一定录取
- 稳上
- 百分百录取
- 包录取
- 最终方案
- 官方预测
- 内部数据

推荐表述：

- 参考方案
- 预测概率
- 相对稳妥
- 风险较低
- 仅供参考
- 不构成录取承诺
- 演示数据
- mock/sample 数据

## 18. 后续迭代建议

### 18.1 数据层

- 接入真实官方或授权数据源
- 扩展更多省份、年份和科类
- 增加招生章程、体检限制、单科要求、外语语种要求
- 增加数据版本管理和来源审计

### 18.2 算法层

- 引入更细的专业组规则
- 增加录取趋势波动分析
- 增加专业热度指数
- 增加同分段竞争压力
- 增加更可解释的概率分解

### 18.3 产品层

- 志愿方案拖拽排序
- 方案对比：保守型、均衡型、冲刺型
- 方案导出图片
- 分享给家长
- 收藏学校和专业
- 最近浏览记录

### 18.4 工程层

- 后端部署 HTTPS
- 小程序配置正式 request 合法域名
- SQLite 切换 PostgreSQL/MySQL
- 增加接口鉴权与限流
- 增加更完整的前端自动化测试
- 增加 CI 检查：lint、test、合规词扫描

## 19. 当前运行命令

后端：

```bash
cd server
npm install
copy .env.example .env
npm run db:migrate
npm run db:seed
npm run dev
```

测试：

```bash
cd server
npm test
```

小程序：

```text
使用微信开发者工具打开：
gaokao-ai-volunteer/miniprogram
```

## 20. 总结

AI志愿助手当前已经具备可试用 MVP 的核心闭环：

```text
首页快速测算
→ 推荐页查看冲稳保推荐
→ 加入参考方案
→ 方案页调整和保存
→ 我的页查看最近测算和方案统计
```

在后端不可用或微信开发者工具合法域名拦截的情况下，小程序也可以通过本地 mock/sample fallback 数据继续完成演示流程。

正式上线前，必须替换为官方或合法授权数据源，部署 HTTPS 后端，并在小程序后台配置合法 request 域名。

