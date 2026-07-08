from fastapi.testclient import TestClient

from app.main import app


def test_python_run_endpoint_returns_stdout_for_successful_code():
    client = TestClient(app)

    response = client.post("/api/python/run", json={"source": "print('hello')"})

    assert response.status_code == 200
    assert response.json() == {
        "status": "ok",
        "stdout": "hello\n",
        "stderr": "",
        "error": None,
    }


def test_python_run_endpoint_reports_empty_source_without_running():
    client = TestClient(app)

    response = client.post("/api/python/run", json={"source": "   \n"})

    assert response.status_code == 200
    assert response.json() == {
        "status": "empty",
        "stdout": "",
        "stderr": "",
        "error": {
            "type": "EmptySource",
            "message": "没有可运行的代码。",
        },
    }


def test_python_run_endpoint_reports_stderr_for_failed_code():
    client = TestClient(app)

    response = client.post("/api/python/run", json={"source": "raise ValueError('bad data')"})

    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "error"
    assert body["stdout"] == ""
    assert "ValueError: bad data" in body["stderr"]
    assert body["error"] == {
        "type": "RuntimeError",
        "message": "Python 代码运行失败。",
    }

