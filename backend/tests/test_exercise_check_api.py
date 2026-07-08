from fastapi.testclient import TestClient

from app.main import app


def test_exercise_check_passes_for_correct_task_solution():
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
    assert response.json() == {
        "passed": True,
        "summary": "练习检查通过。",
        "results": [
            {
                "id": "returns-sample-name",
                "title": "返回值包含 sample 名称",
                "passed": True,
                "message": "通过",
            }
        ],
    }


def test_exercise_check_returns_feedback_for_incorrect_solution():
    client = TestClient(app)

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
    body = response.json()
    assert body["passed"] is False
    assert body["summary"] == "还有 1 项需要调整。"
    assert body["results"] == [
        {
            "id": "returns-sample-name",
            "title": "返回值包含 sample 名称",
            "passed": False,
            "message": "确认函数返回值里保留传入的 sample 名称。",
        }
    ]


def test_exercise_check_returns_404_for_unknown_task():
    client = TestClient(app)

    response = client.post(
        "/api/exercises/check",
        json={
            "course_id": "python-basics",
            "lesson_id": "001-getting-started",
            "task_id": "missing-task",
            "source": "print('hello')\n",
        },
    )

    assert response.status_code == 404
    assert response.json()["detail"] == "Task not found"
