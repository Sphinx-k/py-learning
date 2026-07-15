from fastapi.testclient import TestClient

from app.main import app


def test_course_catalog_returns_sections_with_lesson_card_metadata():
    client = TestClient(app)

    response = client.get("/api/courses")

    assert response.status_code == 200
    body = response.json()
    sections = body["sections"]
    assert [section["id"] for section in sections] == [
        "python-basics",
        "bioinformatics-basics",
    ]

    python_section = sections[0]
    assert python_section["label"] == "Python 基础"
    assert python_section["progress_label"] == "基础路径"
    lesson = python_section["lessons"][0]
    assert lesson == {
        "id": "001-getting-started",
        "title": "起步与运行代码",
        "meta": "起点 · 10 分钟",
        "status": "正在学习",
        "summary": "先让代码跑起来，再用 lens 观察一段程序由哪些结构组成。",
    }
    assert "source" not in lesson
    assert "starter_code" not in lesson


def test_lesson_detail_returns_markdown_examples_and_task_framework():
    client = TestClient(app)

    response = client.get("/api/courses/python-basics/lessons/001-getting-started")

    assert response.status_code == 200
    body = response.json()
    assert body["course_id"] == "python-basics"
    assert body["id"] == "001-getting-started"
    assert body["title"] == "起步与运行代码"
    assert body["body_markdown"].startswith("# 起步与运行代码")
    assert body["examples"] == [
        {
            "id": "hello-workbench",
            "title": "第一段可运行代码",
            "source": 'def hello_sample(sample_name):\n    return f"Hello, {sample_name}"\n\nprint(hello_sample("BioSample-01"))\n',
        }
    ]
    # Only check the first task; full list validated by test_exercise_check
    assert body["tasks"][0] == {
        "id": "change-greeting",
        "title": "保留样本名",
        "prompt": "改写 hello_sample，让返回值清楚地包含传入的 sample 名称。",
        "starter_code": 'def hello_sample(sample_name):\n    return f"Hello, {sample_name}"\n',
        "checks": [
            {
                "id": "returns-sample-name",
                "title": "返回值包含 sample 名称",
                "kind": "python_assertion",
                "code": "assert 'BioSample-01' in hello_sample('BioSample-01')",
                "feedback": "确认函数返回值里保留传入的 sample 名称。",
            }
        ],
    }
    assert body["tasks"][1]["id"] == "run-note"
    assert body["tasks"][1]["checks"][0]["id"] == "mentions-file-and-ready"


def test_lesson_detail_returns_404_for_unknown_lesson():
    client = TestClient(app)

    response = client.get("/api/courses/python-basics/lessons/missing")

    assert response.status_code == 404
    assert response.json()["detail"] == "Lesson not found"
