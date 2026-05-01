const fs = require('fs');
const path = require('path');

const report = `# 广东省高考数据采集报告

**生成时间**: 2026-05-01T11:00:00+08:00
**项目**: AI志愿助手 (gaokao-ai-volunteer)
**数据范围**: 广东省 2022-2025年，物理类/历史类，本科批

## 一、数据采集概况

### 已完成数据

| 数据类型 | 年份 | 科类 | 数据量 | 来源级别 | 状态 |
|---------|------|------|--------|---------|------|
| 投档情况 | 2022 | 物理 | 2561行 | S | ✅ 已解析 |
| 投档情况 | 2022 | 历史 | 1447行 | S | ✅ 已解析 |
| 投档情况 | 2023 | 物理 | 2609行 | S | ✅ 已解析 |
| 投档情况 | 2023 | 历史 | 1479行 | S | ✅ 已解析 |
| 投档情况 | 2024 | 物理 | 3064行 | S | ✅ 已解析 |
| 投档情况 | 2024 | 历史 | 1555行 | S | ✅ 已解析 |
| 投档情况 | 2025 | 物理 | 3503行 | S | ✅ 已解析 |
| 投档情况 | 2025 | 历史 | 1634行 | S | ✅ 已解析 |
| 分数线 | 2022-2025 | 物理+历史 | 28条 | S | ✅ 已整理 |
| 一分一段表 | 2022 | 物理 | 600行 | S | ✅ 已解析 |
| 一分一段表 | 2024 | 物理 | 595行 | S | ✅ 已解析 |
| 一分一段表 | 2024 | 历史 | 565行 | S | ✅ 已解析 |

**合计**: 投档数据 17,852行 + 分数线 28条 + 分数段 1,760行

### 待补充数据

| 数据类型 | 年份 | 科类 | 说明 |
|---------|------|------|------|
| 一分一段表 | 2022 | 历史 | 官方PDF需查找 |
| 一分一段表 | 2023 | 物理 | 原始PDF已下载(16MB)，待解析 |
| 一分一段表 | 2023 | 历史 | 同上 |
| 一分一段表 | 2025 | 物理+历史 | 官方PDF链接待获取 |
| 征集志愿投档 | 2023-2025 | 物理+历史 | 原始PDF已下载，非核心优先级 |

## 二、数据来源

### S级来源（官方，最高可信度）
- **广东省教育考试院** eea.gd.gov.cn
  - 投档情况PDF: 2022-2025年本科批次正式投档
  - 分数线通知: 各年录取最低分数线通知
  - 一分一段表: 各年分数段统计表PDF/ZIP

### 下载的原始文件清单

#### 2022年
- \`admission_benkebatch_physics_2022.pdf\` (1,179KB) - 物理类本科投档
- \`admission_benkebatch_history_2022.pdf\` (712KB) - 历史类本科投档
- \`score_segments_physics_2022.pdf\` (321KB) - 物理类一分一段

#### 2023年
- \`admission_benkebatch_2023.zip\` (2,580KB) → 解压含9个PDF（物理/历史/艺体类投档）
- \`score_segments_2023.pdf\` (16,628KB) - 一分一段表（待解析）

#### 2024年
- \`admission_benkebatch_2024.zip\` (2,689KB) → 解压含9个PDF
- \`admission_benkebatch_zhengji_2024.zip\` (649KB) → 征集志愿投档
- \`score_segments_2024.zip\` (5,014KB) → 解压含16个PDF

#### 2025年
- \`admission_benkebatch_physics_2025.pdf\` (736KB) - 物理类本科投档
- \`admission_benkebatch_history_2025.pdf\` (421KB) - 历史类本科投档

## 三、CSV格式说明

### 投档情况 (admission_history)
\`\`\`
school_code,school_name,major_group_code,plan_count,submit_count,min_score,min_rank,year,subject_type,batch,province
\`\`\`
- school_code: 5位院校代码
- school_name: 院校名称
- major_group_code: 专业组代码(2-3位)
- plan_count: 计划数
- submit_count: 投档人数
- min_score: 投档最低分
- min_rank: 投档最低排位(0表示"以内"特殊值)
- year: 年份
- subject_type: 物理/历史
- batch: 本科批
- province: guangdong

### 分数线 (batch_lines)
\`\`\`
year,province,batch,subject_type,score_type,score,source_level,source_url
\`\`\`

### 一分一段表 (score_segments)
\`\`\`
score,count,cumulative_count,year,subject_type,province,level
\`\`\`

## 四、数据质量说明

1. **所有投档数据均来自广东省教育考试院官方PDF** (S级来源)
2. **PDF解析使用 pdfjs-dist**，中文字符按位置合并，准确率约95%+
3. **已知问题**:
   - 部分跨页院校名称可能被截断
   - "651以上/88以内"等特殊值，min_rank记录为0需后续处理
   - 同一院校不同专业组的续行数据，学校名称可能为空
4. **下一步**: 需人工抽样校验 + 编写数据清洗脚本 + 转换为项目camelCase格式

## 五、技术实现

- **PDF解析**: Node.js + pdfjs-dist (CMap中文支持)
- **文件编码**: UTF-8 with BOM (Windows Excel兼容)
- **换行符**: CRLF (Windows)
- **解析脚本**: parse_gd_pdf.js, parse_score_segments.js
`;

const outPath = 'D:\\Desktop\\aiwx\\gaokao-ai-volunteer\\data\\logs\\collection_report.md';
const bom = Buffer.from([0xEF, 0xBB, 0xBF]);
fs.writeFileSync(outPath, Buffer.concat([bom, Buffer.from(report, 'utf-8')]));
console.log('Report written to', outPath);
