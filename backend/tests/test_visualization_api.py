from fastapi.testclient import TestClient
import pytest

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


@pytest.mark.parametrize("origin", ["http://127.0.0.1:5173", "http://localhost:5173"])
def test_syntax_structure_endpoint_allows_dev_frontend_preflight(origin: str):
    client = TestClient(app)

    response = client.options(
        "/api/visualizations/syntax-structure",
        headers={
            "Origin": origin,
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "content-type",
        },
    )

    assert response.status_code == 200
    assert response.headers["access-control-allow-origin"] == origin
    assert "POST" in response.headers["access-control-allow-methods"]
