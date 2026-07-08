import sqlite3
from pathlib import Path

from fastapi.testclient import TestClient

from app.main import app
from app.services.database import initialize_database
from app.services.progress_repository import list_progress, set_lesson_progress

DEFAULT_DB_PATH = Path(__file__).resolve().parents[2] / ".local" / "learning.sqlite3"


def _clear_progress(db_path: Path, course_id: str, lesson_id: str) -> None:
    with sqlite3.connect(db_path) as conn:
        conn.execute(
            "delete from learning_progress where course_id = ? and lesson_id = ?",
            (course_id, lesson_id),
        )


def test_exercise_check_all_passed_bumps_progress_to_in_progress():
    client = TestClient(app)
    initialize_database(DEFAULT_DB_PATH)
    _clear_progress(DEFAULT_DB_PATH, "python-basics", "001-getting-started")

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

    progress = list_progress(DEFAULT_DB_PATH)
    item = next(
        (p for p in progress if p.course_id == "python-basics" and p.lesson_id == "001-getting-started"),
        None,
    )
    assert item is not None, "Progress should be set to in_progress after all checks pass"
    assert item.status == "in_progress"


def test_exercise_check_not_all_passed_does_not_bump_progress():
    client = TestClient(app)
    initialize_database(DEFAULT_DB_PATH)
    _clear_progress(DEFAULT_DB_PATH, "python-basics", "001-getting-started")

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

    progress = list_progress(DEFAULT_DB_PATH)
    item = next(
        (p for p in progress if p.course_id == "python-basics" and p.lesson_id == "001-getting-started"),
        None,
    )
    assert item is None, "Progress should remain not_started when checks don't pass"


def test_exercise_check_passed_keeps_existing_progress():
    client = TestClient(app)
    initialize_database(DEFAULT_DB_PATH)
    _clear_progress(DEFAULT_DB_PATH, "python-basics", "001-getting-started")
    set_lesson_progress(DEFAULT_DB_PATH, "python-basics", "001-getting-started", "completed")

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

    progress = list_progress(DEFAULT_DB_PATH)
    item = next(
        (p for p in progress if p.course_id == "python-basics" and p.lesson_id == "001-getting-started"),
        None,
    )
    assert item is not None
    assert item.status == "completed", "Should stay completed, not downgrade"
