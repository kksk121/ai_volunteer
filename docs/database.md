# 数据库说明

数据库使用 SQLite + Prisma，schema 位于 `server/prisma/schema.prisma`。

- `Province`：省份和考试模式。
- `ScoreSegment`：一分一段表，核心字段为分数、同分人数、累计位次。
- `BatchLine`：批次控制线。
- `School`：院校基础信息。
- `Major`：专业基础信息。
- `AdmissionHistory`：历年录取数据，推荐算法以 `minRank` 为核心。
- `AdmissionPlan`：当年招生计划。
- `VolunteerScheme`：志愿方案，方案项以 JSON 保存。
- `UserProfile`：匿名用户偏好预留。

后续切换 MySQL/PostgreSQL 时，可先调整 Prisma datasource provider，再补充迁移。

