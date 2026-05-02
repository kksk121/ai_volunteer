# 浙江学校 metadata 补充说明

## 补充优先级

1. 推荐结果中高频出现的学校。
2. 浙江省内学校。
3. 985、211、双一流学校。
4. 用户搜索和收藏高频学校。

## 字段标准

- `schoolId`：系统内 School.id，优先用于匹配。
- `schoolCode`：学校代号，`schoolId` 为空时用于匹配。
- `schoolName`：学校中文名，仅用于人工核对；默认不覆盖已有名称。
- `province`：学校所在地省份。
- `city`：城市中文名，例如 `杭州`、`宁波`。
- `type`：`综合`、`理工`、`师范`、`财经`、`医药`、`农林`、`艺术`、`体育`、`政法`、`语言`、`民族`、`军事`、`其他`。
- `level`：`985`、`211`、`双一流`、`普通本科`、`高职专科`。
- `ownership`：`公办`、`民办`、`中外合作`、`内地与港澳台合作`。
- `tags`：用英文分号分隔，例如 `双一流;浙江省重点建设高校`。
- `sourceUrl`：metadata 来源页面，仅保留在模板中用于审计。
- `sourceType`：建议使用 `manualSchoolMetadata` 或具体来源标识。

## 导入方式

模板文件：

```bash
data/import_ready/schools_metadata_zhejiang_template.csv
```

默认导入不会覆盖 School 表中已有非空字段：

```bash
cd server
npm run apply:school-metadata -- ../data/import_ready/schools_metadata_zhejiang_template.csv
```

确需覆盖已有字段时追加 `-- --overwrite`：

```bash
cd server
npm run apply:school-metadata -- ../data/import_ready/schools_metadata_zhejiang_template.csv --overwrite
```

## 注意事项

- 本轮只准备机制，不全量补齐 metadata。
- 推荐卡片仍应对缺失字段显示 `待补充`，不能显示 `undefined` 或 `null`。
- `sourceUrl`、`sourceType` 暂不写入 School 表；需要审计时保留在 CSV 源文件中。
