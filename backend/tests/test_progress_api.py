from pathlib import Path

from fastapi.testclient import TestClient

from app.main import app
from app.services.database import initialize_database


def test_progress_api_lists_and_updates_lesson_progress(tmp_path: Path, monkeypatch):
    from app.api import progress as progress_api

    db_path = tmp_path / "learning.sqlite3"
    initialize_database(db_path)
    monkeypatch.setattr(progress_api, "DEFAULT_DB_PATH", db_path)
    client = TestClient(app)

    update = client.put(
        "/api/progress/python-basics/001-getting-started",
        json={"status": "completed"},
    )
    listing = client.get("/api/progress")

    assert update.status_code == 200
    assert update.json()["course_id"] == "python-basics"
    assert update.json()["lesson_id"] == "001-getting-started"
    assert update.json()["status"] == "completed"
    assert update.json()["updated_at"]
    assert listing.status_code == 200
    assert listing.json()["items"] == [update.json()]


def test_progress_api_returns_404_for_unknown_lesson(tmp_path: Path, monkeypatch):
    from app.api import progress as progress_api

    db_path = tmp_path / "learning.sqlite3"
    initialize_database(db_path)
    monkeypatch.setattr(progress_api, "DEFAULT_DB_PATH", db_path)
    client = TestClient(app)

    response = client.put(
        "/api/progress/python-basics/missing",
        json={"status": "in_progress"},
    )

    assert response.status_code == 404
    assert response.json()["detail"] == "Lesson not found"


def test_progress_api_rejects_invalid_status(tmp_path: Path, monkeypatch):
    from app.api import progress as progress_api

    db_path = tmp_path / "learning.sqlite3"
    initialize_database(db_path)
    monkeypatch.setattr(progress_api, "DEFAULT_DB_PATH", db_path)
    client = TestClient(app)

    response = client.put(
        "/api/progress/python-basics/001-getting-started",
        json={"status": "paused"},
    )

    assert response.status_code == 422
