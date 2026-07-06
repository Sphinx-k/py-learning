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
    assert body["root"]["kind"] == "Module"
    assert body["root"]["children"][0]["label"] == "function hello"
    assert body["errors"] == []
