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

开发态允许来自 `http://127.0.0.1:5173` 与 `http://localhost:5173` 的 CORS 请求，用于 Vite frontend 调用本地 backend。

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
    "children": [
      {
        "id": "module.0",
        "kind": "FunctionDef",
        "label": "function hello",
        "detail": null,
        "span": {
          "start_line": 1,
          "start_col": 0,
          "end_line": 2,
          "end_col": 15
        },
        "children": [
          {
            "id": "module.0.0",
            "kind": "arguments",
            "label": "arguments",
            "detail": null,
            "span": null,
            "children": [
              {
                "id": "module.0.0.0",
                "kind": "arg",
                "label": "argument name",
                "detail": null,
                "span": {
                  "start_line": 1,
                  "start_col": 10,
                  "end_line": 1,
                  "end_col": 14
                },
                "children": []
              }
            ]
          },
          {
            "id": "module.0.1",
            "kind": "Return",
            "label": "return",
            "detail": "name",
            "span": {
              "start_line": 2,
              "start_col": 4,
              "end_line": 2,
              "end_col": 15
            },
            "children": []
          }
        ]
      }
    ]
  },
  "errors": []
}
```

语法错误仍返回 `200 OK`，因为 backend 已经成功解析请求并生成了可展示的错误 payload。此时 `root` 保持为 `Module`，`errors[]` 包含 Python parser 返回的错误位置。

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
  "errors": [
    {
      "message": "invalid syntax",
      "line": 1,
      "offset": 12
    }
  ]
}
```

HTTP 非 `2xx` 表示 backend 请求失败、服务不可用或 contract 错误。Frontend 应展示 backend error 状态，而不是把它当成 Python 语法错误。
