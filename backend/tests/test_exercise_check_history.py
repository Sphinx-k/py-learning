import sqlite3
from pathlib import Path

from fastapi.testclient import TestClient

from app.main import app

DEFAULT_DB_PATH = Path(__file__).resolve().parents[2] / ".local" / "learning.sqlite3"


def clear_exercise_check_history(db_path: Path) -> None:
    with sqlite3.connect(db_path) as conn:
        conn.execute("delete from exercise_check_history")


def test_exercise_check_returns_200_and_passed_true():
    client = TestClient(app)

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


def test_exercise_check_history_returns_recent_results():
    client = TestClient(app)

    # First: submit a passing check to ensure at least one history entry exists
    client.post(
        "/api/exercises/check",
        json={
            "course_id": "python-basics",
            "lesson_id": "001-getting-started",
            "task_id": "change-greeting",
            "source": 'def hello_sample(sample_name):\n    return f"Hello, {sample_name}"\n',
        },
    )

    response = client.get(
        "/api/exercises/check-history",
        params={
            "course_id": "python-basics",
            "lesson_id": "001-getting-started",
            "task_id": "change-greeting",
            "limit": 3,
        },
    )

    assert response.status_code == 200
    body = response.json()
    assert "items" in body
    assert len(body["items"]) >= 1
    latest = body["items"][0]
    assert latest["passed"] is True
    assert latest["task_id"] == "change-greeting"
    assert "checked_at" in latest
    assert "results" in latest


def test_exercise_check_history_defaults_limit():
    client = TestClient(app)

    response = client.get(
        "/api/exercises/check-history",
        params={
            "course_id": "python-basics",
            "lesson_id": "001-getting-started",
            "task_id": "change-greeting",
        },
    )

    assert response.status_code == 200
    body = response.json()
    assert len(body["items"]) <= 5


def test_exercise_check_history_returns_404_for_unknown_task():
    client = TestClient(app)

    response = client.get(
        "/api/exercises/check-history",
        params={
            "course_id": "python-basics",
            "lesson_id": "001-getting-started",
            "task_id": "missing-task",
        },
    )

    assert response.status_code == 404
