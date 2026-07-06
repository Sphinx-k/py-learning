# API Contracts

本文档记录 frontend 与本地 Python backend 的第一版 contract。

## Base URL

开发态默认：

`http://127.0.0.1:8765`

## Health

`GET /health`

Response：

```json
{
  "status": "ok",
  "service": "python-learning-studio-backend"
}
```

## Syntax Structure Lens

`POST /api/visualizations/syntax-structure`

Request：

```json
{
  "source": "def hello(name):\n    return name"
}
```

Response：

```json
{
  "lens": "syntax-structure",
  "root": {
    "id": "module",
    "kind": "Module",
    "label": "module",
    "detail": null,
    "span": null,
    "children": []
  },
  "errors": []
}
```
