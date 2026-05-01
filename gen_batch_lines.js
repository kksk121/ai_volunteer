const fs = require('fs');
const path = require('path');

// Batch lines data from official S-level sources (eea.gd.gov.cn)
const batchLines = [
  // year, province, batch, subject_type, score_type, score, source_url
  [2025, 'guangdong', '本科批', '物理', '录取最低分数线', 436, 'https://eea.gd.gov.cn/ptgk/content/post_4733327.html'],
  [2025, 'guangdong', '本科批', '历史', '录取最低分数线', 464, 'https://eea.gd.gov.cn/ptgk/content/post_4733327.html'],
  [2025, 'guangdong', '特殊类型招生', '物理', '特控线', 534, 'https://eea.gd.gov.cn/ptgk/content/post_4733327.html'],
  [2025, 'guangdong', '特殊类型招生', '历史', '特控线', 557, 'https://eea.gd.gov.cn/ptgk/content/post_4733327.html'],
  [2025, 'guangdong', '地方专项', '物理', '地方专项线', 504, 'https://eea.gd.gov.cn/ptgk/content/post_4733327.html'],
  [2025, 'guangdong', '地方专项', '历史', '地方专项线', 527, 'https://eea.gd.gov.cn/ptgk/content/post_4733327.html'],
  [2025, 'guangdong', '专科批', '物理', '录取最低分数线', 200, 'https://eea.gd.gov.cn/ptgk/content/post_4733327.html'],
  [2025, 'guangdong', '专科批', '历史', '录取最低分数线', 215, 'https://eea.gd.gov.cn/ptgk/content/post_4733327.html'],
  
  [2024, 'guangdong', '本科批', '物理', '录取最低分数线', 442, 'https://eea.gd.gov.cn/ptgk/content/post_4444814.html'],
  [2024, 'guangdong', '本科批', '历史', '录取最低分数线', 428, 'https://eea.gd.gov.cn/ptgk/content/post_4444814.html'],
  [2024, 'guangdong', '特殊类型招生', '物理', '特控线', 532, 'https://eea.gd.gov.cn/ptgk/content/post_4444814.html'],
  [2024, 'guangdong', '特殊类型招生', '历史', '特控线', 539, 'https://eea.gd.gov.cn/ptgk/content/post_4444814.html'],
  [2024, 'guangdong', '地方专项', '物理', '地方专项线', 502, 'https://eea.gd.gov.cn/ptgk/content/post_4444814.html'],
  [2024, 'guangdong', '地方专项', '历史', '地方专项线', 509, 'https://eea.gd.gov.cn/ptgk/content/post_4444814.html'],
  [2024, 'guangdong', '专科批', '物理', '录取最低分数线', 200, 'https://eea.gd.gov.cn/ptgk/content/post_4444814.html'],
  [2024, 'guangdong', '专科批', '历史', '录取最低分数线', 200, 'https://eea.gd.gov.cn/ptgk/content/post_4444814.html'],
  
  [2023, 'guangdong', '本科批', '物理', '录取最低分数线', 439, 'https://eea.gd.gov.cn/ptgk/content/post_4206332.html'],
  [2023, 'guangdong', '本科批', '历史', '录取最低分数线', 433, 'https://eea.gd.gov.cn/ptgk/content/post_4206332.html'],
  [2023, 'guangdong', '特殊类型招生', '物理', '特控线', 539, 'https://eea.gd.gov.cn/ptgk/content/post_4206332.html'],
  [2023, 'guangdong', '特殊类型招生', '历史', '特控线', 540, 'https://eea.gd.gov.cn/ptgk/content/post_4206332.html'],
  [2023, 'guangdong', '专科批', '物理', '录取最低分数线', 180, 'https://eea.gd.gov.cn/ptgk/content/post_4206332.html'],
  [2023, 'guangdong', '专科批', '历史', '录取最低分数线', 180, 'https://eea.gd.gov.cn/ptgk/content/post_4206332.html'],
  
  [2022, 'guangdong', '本科批', '物理', '录取最低分数线', 445, 'https://eea.gd.gov.cn/tzgg/content/post_3979631.html'],
  [2022, 'guangdong', '本科批', '历史', '录取最低分数线', 437, 'https://eea.gd.gov.cn/tzgg/content/post_3979631.html'],
  [2022, 'guangdong', '特殊类型招生', '物理', '特控线', 538, 'https://eea.gd.gov.cn/tzgg/content/post_3979631.html'],
  [2022, 'guangdong', '特殊类型招生', '历史', '特控线', 532, 'https://eea.gd.gov.cn/tzgg/content/post_3979631.html'],
  [2022, 'guangdong', '专科批', '物理', '录取最低分数线', 180, 'https://eea.gd.gov.cn/tzgg/content/post_3979631.html'],
  [2022, 'guangdong', '专科批', '历史', '录取最低分数线', 180, 'https://eea.gd.gov.cn/tzgg/content/post_3979631.html'],
];

const header = 'year,province,batch,subject_type,score_type,score,source_level,source_url';
const rows = batchLines.map(r => `${r.join(',')},S`);

const content = [header, ...rows].join('\r\n');
const outPath = 'D:\\Desktop\\aiwx\\gaokao-ai-volunteer\\data\\cleaned\\guangdong\\batch_lines\\guangdong_batch_lines_2022_2025.csv';
const dir = path.dirname(outPath);
if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
const bom = Buffer.from([0xEF, 0xBB, 0xBF]);
fs.writeFileSync(outPath, Buffer.concat([bom, Buffer.from(content, 'utf-8')]));
console.log(`Written ${rows.length} batch line records to ${outPath}`);
