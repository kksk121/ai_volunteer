# API 文档

基础地址：`http://localhost:3000/api`

## GET /health

返回：

```json
{ "ok": true, "message": "AI志愿助手 API 正常运行" }
```

## GET /provinces

返回省份列表。

## GET /batch-lines

查询参数：`province`、`year`、`subjectType`。

## POST /rank/convert

```json
{
  "province": "guangdong",
  "year": 2025,
  "subjectType": "物理类",
  "score": 585
}
```

## POST /recommendations

根据位次、批次和偏好生成冲稳保推荐。返回 `summary`、`groups.sprint`、`groups.stable`、`groups.safe`。

## GET /schools/:id

返回学校基础信息和历史录取数据。

## GET /schools

查询学校列表，支持：

- `keyword`
- `province`
- `city`
- `level`
- `ownership`

返回兼容格式：

```json
{
  "success": true,
  "data": [],
  "items": []
}
```

## GET /majors/:id

返回专业基础信息。

## GET /majors

查询专业列表，支持：

- `keyword`
- `category`
- `discipline`

返回兼容格式：

```json
{
  "success": true,
  "data": [],
  "items": []
}
```

## POST /schemes

保存志愿方案。用户未授权时前端不会调用保存接口。

## GET /schemes?userId=xxx

获取用户方案。

## POST /admin/import/*

开发环境导入 CSV，body 传入 `filePath`。
