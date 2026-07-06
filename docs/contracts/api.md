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
