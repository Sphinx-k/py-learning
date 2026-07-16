import pytest
from fastapi.testclient import TestClient

from app.api import exercises as exercises_api
from app.main import app
from app.services.database import initialize_database
from app.services.progress_repository import list_progress, set_lesson_progress


@pytest.fixture
def client_and_db(tmp_path, monkeypatch):
    db_path = tmp_path / "learning.sqlite3"
    initialize_database(db_path)
    monkeypatch.setattr(exercises_api, "DEFAULT_DB_PATH", db_path)
    return TestClient(app), db_path


def _status(db_path):
    item = next(
        (
            progress
            for progress in list_progress(db_path)
            if progress.course_id == "python-basics"
            and progress.lesson_id == "001-getting-started"
        ),
        None,
    )
    return None if item is None else item.status


def test_exercise_checks_complete_lesson_only_after_every_task_passes(client_and_db):
    client, db_path = client_and_db

    first = client.post(
        "/api/exercises/check",
        json={
            "course_id": "python-basics",
            "lesson_id": "001-getting-started",
            "task_id": "change-greeting",
            "source": 'def hello_sample(sample_name):\n    return f"Hello, {sample_name}"\n',
        },
    )
    assert first.status_code == 200
    assert first.json()["passed"] is True
    assert _status(db_path) == "in_progress"

    second = client.post(
        "/api/exercises/check",
        json={
            "course_id": "python-basics",
            "lesson_id": "001-getting-started",
            "task_id": "run-note",
            "source": 'def run_note(filename):\n    return f"{filename} ready"\n',
        },
    )
    assert second.status_code == 200
    assert second.json()["passed"] is True
    assert _status(db_path) == "completed"


def test_failed_check_does_not_start_or_downgrade_lesson(client_and_db):
    client, db_path = client_and_db
    set_lesson_progress(
        db_path, "python-basics", "001-getting-started", "completed"
    )

    response = client.post(
        "/api/exercises/check",
        json={
            "course_id": "python-basics",
            "lesson_id": "001-getting-started",
            "task_id": "change-greeting",
            "source": 'def hello_sample(sample_name):\n    return "Hello"\n',
        },
    )
    assert response.status_code == 200
    assert response.json()["passed"] is False
    assert _status(db_path) == "completed"


def test_successful_partial_check_does_not_downgrade_completed_lesson(client_and_db):
    client, db_path = client_and_db
    set_lesson_progress(
        db_path, "python-basics", "001-getting-started", "completed"
    )

    response = client.post(
        "/api/exercises/check",
        json={
            "course_id": "python-basics",
            "lesson_id": "001-getting-started",
            "task_id": "change-greeting",
            "source": 'def hello_sample(sample_name):\n    return f"Hello, {sample_name}"\n',
        },
    )

    assert response.status_code == 200
    assert response.json()["passed"] is True
    assert _status(db_path) == "completed"


def test_failed_check_on_fresh_lesson_does_not_create_progress(client_and_db):
    client, db_path = client_and_db

    response = client.post(
        "/api/exercises/check",
        json={
            "course_id": "python-basics",
            "lesson_id": "001-getting-started",
            "task_id": "change-greeting",
            "source": 'def hello_sample(sample_name):\n    return "Hello"\n',
        },
    )
    assert response.status_code == 200
    assert response.json()["passed"] is False
    assert _status(db_path) is None
