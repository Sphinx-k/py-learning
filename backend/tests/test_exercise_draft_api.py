from pathlib import Path

import app.api.exercises as exercises_api
from fastapi.testclient import TestClient

from app.main import app


def test_exercise_draft_api_saves_reads_and_deletes_source(
    tmp_path: Path,
    monkeypatch,
):
    db_path = tmp_path / "learning.sqlite3"
    monkeypatch.setattr(exercises_api, "DEFAULT_DB_PATH", db_path)
    client = TestClient(app)
    params = {
        "course_id": "python-basics",
        "lesson_id": "001-getting-started",
        "task_id": "change-greeting",
    }

    missing = client.get("/api/exercises/draft", params=params)
    saved = client.put(
        "/api/exercises/draft",
        json={**params, "source": "def hello_sample(name):\n    return name\n"},
    )
    restored = client.get("/api/exercises/draft", params=params)
    deleted = client.delete("/api/exercises/draft", params=params)

    assert missing.status_code == 200
    assert missing.json() == {**params, "source": None, "updated_at": None}
    assert saved.status_code == 200
    assert saved.json()["source"] == "def hello_sample(name):\n    return name\n"
    assert saved.json()["updated_at"]
    assert restored.json() == saved.json()
    assert deleted.status_code == 200
    assert deleted.json() == {**params, "source": None, "updated_at": None}


def test_exercise_draft_api_returns_404_for_unknown_task(tmp_path: Path, monkeypatch):
    db_path = tmp_path / "learning.sqlite3"
    monkeypatch.setattr(exercises_api, "DEFAULT_DB_PATH", db_path)
    client = TestClient(app)
    params = {
        "course_id": "python-basics",
        "lesson_id": "001-getting-started",
        "task_id": "missing-task",
    }

    get_response = client.get("/api/exercises/draft", params=params)
    put_response = client.put(
        "/api/exercises/draft",
        json={**params, "source": "print('missing')\n"},
    )
    delete_response = client.delete("/api/exercises/draft", params=params)

    assert get_response.status_code == 404
    assert put_response.status_code == 404
    assert delete_response.status_code == 404


def test_exercise_draft_allows_dev_frontend_delete_preflight():
    client = TestClient(app)

    response = client.options(
        "/api/exercises/draft",
        headers={
            "Origin": "http://127.0.0.1:5173",
            "Access-Control-Request-Method": "DELETE",
        },
    )

    assert response.status_code == 200
    assert "DELETE" in response.headers["access-control-allow-methods"]
