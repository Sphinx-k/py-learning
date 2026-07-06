from fastapi.testclient import TestClient

from app.main import app


def test_syntax_structure_endpoint_returns_tree():
    client = TestClient(app)

    response = client.post(
        "/api/visualizations/syntax-structure",
        json={"source": "def hello(name):\n    return name"},
    )

    assert response.status_code == 200
    body = response.json()
    assert body["lens"] == "syntax-structure"
    assert body["root"]["id"] == "module"
    assert body["root"]["kind"] == "Module"
    assert body["root"]["children"]
    function = body["root"]["children"][0]
    assert function["id"] == "module.0"
    assert function["kind"] == "FunctionDef"
    assert function["label"] == "function hello"
    assert function["span"] == {
        "start_line": 1,
        "start_col": 0,
        "end_line": 2,
        "end_col": 15,
    }
    assert function["children"]
    assert body["errors"] == []
