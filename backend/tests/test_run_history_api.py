from pathlib import Path

from fastapi.testclient import TestClient

from app.api import python_run
from app.main import app
from app.services.database import initialize_database


def test_run_python_saves_history_when_lesson_id_is_provided(
    tmp_path: Path,
    monkeypatch,
):
    db_path = tmp_path / "learning.sqlite3"
    initialize_database(db_path)
    monkeypatch.setattr(python_run, "DEFAULT_DB_PATH", db_path)
    client = TestClient(app)

    response = client.post(
        "/api/python/run",
        json={"lesson_id": "count-motif", "source": "print('ACGT')"},
    )

    assert response.status_code == 200
    assert response.json()["status"] == "ok"

    history_response = client.get("/api/python/run-history?lesson_id=count-motif&limit=5")

    assert history_response.status_code == 200
    item = history_response.json()["items"][0]
    assert item["lesson_id"] == "count-motif"
    assert item["source"] == "print('ACGT')"
    assert item["stdout"] == "ACGT\n"


def test_run_python_without_lesson_id_does_not_require_history(tmp_path: Path, monkeypatch):
    db_path = tmp_path / "learning.sqlite3"
    initialize_database(db_path)
    monkeypatch.setattr(python_run, "DEFAULT_DB_PATH", db_path)
    client = TestClient(app)

    response = client.post("/api/python/run", json={"source": "print('loose')"})

    assert response.status_code == 200
    history_response = client.get("/api/python/run-history?limit=5")
    assert history_response.status_code == 200
    assert history_response.json()["items"] == []


def test_run_history_endpoint_limits_results(tmp_path: Path, monkeypatch):
    db_path = tmp_path / "learning.sqlite3"
    initialize_database(db_path)
    monkeypatch.setattr(python_run, "DEFAULT_DB_PATH", db_path)
    client = TestClient(app)

    client.post("/api/python/run", json={"lesson_id": "loops", "source": "print(1)"})
    client.post("/api/python/run", json={"lesson_id": "loops", "source": "print(2)"})

    response = client.get("/api/python/run-history?lesson_id=loops&limit=1")

    assert response.status_code == 200
    items = response.json()["items"]
    assert len(items) == 1
    assert items[0]["source"] == "print(2)"
