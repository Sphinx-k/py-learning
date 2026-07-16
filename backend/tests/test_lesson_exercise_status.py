import sqlite3

import pytest
from fastapi.testclient import TestClient

from app.api import exercises as exercises_api
from app.main import app
from app.schemas.course import LessonDetailResponse
from app.services import lesson_exercise_status as lesson_status_service
from app.services.database import initialize_database


@pytest.fixture
def client_and_db(tmp_path, monkeypatch):
    db_path = tmp_path / "learning.sqlite3"
    initialize_database(db_path)
    monkeypatch.setattr(exercises_api, "DEFAULT_DB_PATH", db_path)
    return TestClient(app), db_path


def test_lesson_status_tracks_passed_tasks_without_regression(client_and_db):
    client, _ = client_and_db

    initial = client.get(
        "/api/exercises/lesson-status",
        params={"course_id": "python-basics", "lesson_id": "001-getting-started"},
    )
    assert initial.status_code == 200
    assert initial.json() == {
        "course_id": "python-basics",
        "lesson_id": "001-getting-started",
        "passed_tasks": 0,
        "total_tasks": 2,
        "all_tasks_passed": False,
        "tasks": [
            {"task_id": "change-greeting", "passed": False},
            {"task_id": "run-note", "passed": False},
        ],
    }

    passed_check = client.post(
        "/api/exercises/check",
        json={
            "course_id": "python-basics",
            "lesson_id": "001-getting-started",
            "task_id": "change-greeting",
            "source": 'def hello_sample(sample_name):\n    return f"Hello, {sample_name}"\n',
        },
    )
    failed_check = client.post(
        "/api/exercises/check",
        json={
            "course_id": "python-basics",
            "lesson_id": "001-getting-started",
            "task_id": "change-greeting",
            "source": 'def hello_sample(sample_name):\n    return "Hello"\n',
        },
    )
    assert passed_check.status_code == 200
    assert passed_check.json()["passed"] is True
    assert failed_check.status_code == 200
    assert failed_check.json()["passed"] is False

    status = client.get(
        "/api/exercises/lesson-status",
        params={"course_id": "python-basics", "lesson_id": "001-getting-started"},
    )
    assert status.json()["passed_tasks"] == 1
    assert status.json()["tasks"][0] == {"task_id": "change-greeting", "passed": True}


def test_lesson_status_ignores_removed_task_history(client_and_db):
    client, db_path = client_and_db
    with sqlite3.connect(db_path) as connection:
        connection.execute(
            """
            insert into exercise_check_history (
                course_id, lesson_id, task_id, passed, summary, source, results_json, checked_at
            ) values (?, ?, ?, 1, ?, ?, '[]', current_timestamp)
            """,
            ("python-basics", "001-getting-started", "removed-task", "passed", "pass"),
        )

    response = client.get(
        "/api/exercises/lesson-status",
        params={"course_id": "python-basics", "lesson_id": "001-getting-started"},
    )
    assert response.status_code == 200
    assert response.json()["passed_tasks"] == 0
    assert [task["task_id"] for task in response.json()["tasks"]] == [
        "change-greeting",
        "run-note",
    ]


def test_empty_lesson_is_not_automatically_passed(tmp_path, monkeypatch):
    db_path = tmp_path / "learning.sqlite3"
    initialize_database(db_path)
    monkeypatch.setattr(
        lesson_status_service,
        "get_lesson_detail",
        lambda course_id, lesson_id: LessonDetailResponse(
            course_id=course_id,
            id=lesson_id,
            title="Empty",
            body_markdown="",
            examples=[],
            tasks=[],
        ),
    )

    result = lesson_status_service.get_lesson_exercise_status(
        db_path, "python-basics", "empty-lesson"
    )
    assert result.total_tasks == 0
    assert result.passed_tasks == 0
    assert result.all_tasks_passed is False


@pytest.mark.parametrize(
    ("course_id", "lesson_id", "detail"),
    [
        ("python-basics", "missing", "Lesson not found"),
        ("missing", "001-getting-started", "Course not found"),
    ],
)
def test_lesson_status_returns_404_for_unknown_content(
    client_and_db,
    course_id,
    lesson_id,
    detail,
):
    client, _ = client_and_db
    response = client.get(
        "/api/exercises/lesson-status",
        params={"course_id": course_id, "lesson_id": lesson_id},
    )
    assert response.status_code == 404
    assert response.json()["detail"] == detail
