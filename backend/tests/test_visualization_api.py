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


def test_scope_endpoint_returns_static_scope_symbols():
    client = TestClient(app)

    response = client.post(
        "/api/visualizations/scope",
        json={"source": "def hello(name):\n    message = name\n    return message"},
    )

    assert response.status_code == 200
    body = response.json()
    assert body["lens"] == "scope"
    assert body["errors"] == []
    assert [scope["kind"] for scope in body["scopes"]] == ["module", "function"]
    function_scope = body["scopes"][1]
    assert function_scope["id"] == "function.hello"
    assert function_scope["name"] == "hello"
    symbols = {(symbol["name"], symbol["role"]) for symbol in function_scope["symbols"]}
    assert ("name", "parameter") in symbols
    assert ("message", "assignment") in symbols
    assert ("message", "reference") in symbols


def test_scope_endpoint_returns_syntax_error_payload():
    client = TestClient(app)

    response = client.post("/api/visualizations/scope", json={"source": "def broken(:"})

    assert response.status_code == 200
    body = response.json()
    assert body["lens"] == "scope"
    assert body["scopes"] == [
        {
            "id": "module",
            "kind": "module",
            "name": "module",
            "span": None,
            "symbols": [],
        }
    ]
    assert body["errors"][0]["message"].startswith("invalid syntax")


def test_execution_flow_endpoint_returns_ordered_steps():
    client = TestClient(app)

    response = client.post(
        "/api/visualizations/execution-flow",
        json={"source": "def hello(name):\n    message = name\n    return message"},
    )

    assert response.status_code == 200
    body = response.json()
    assert body["lens"] == "execution-flow"
    assert body["errors"] == []
    assert [step["kind"] for step in body["steps"]] == ["function", "assignment", "return"]
    assert body["steps"][0]["label"] == "define function hello"
    assert body["steps"][0]["depth"] == 0
    assert body["steps"][1]["label"] == "assign message"
    assert body["steps"][1]["depth"] == 1
    assert body["steps"][2]["span"]["start_line"] == 3


def test_execution_flow_endpoint_returns_syntax_error_payload():
    client = TestClient(app)

    response = client.post("/api/visualizations/execution-flow", json={"source": "def broken(:"})

    assert response.status_code == 200
    body = response.json()
    assert body["lens"] == "execution-flow"
    assert body["steps"] == []
    assert body["errors"][0]["message"].startswith("invalid syntax")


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
