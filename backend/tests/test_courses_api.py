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
        "title": "第一段 Python 代码",
        "meta": "当前 · 8 分钟",
        "status": "正在学习",
        "summary": "用一个小函数观察函数、参数、返回值和表达式结构。",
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
    assert body["title"] == "第一段 Python 代码"
    assert body["body_markdown"].startswith("# 第一段 Python 代码")
    assert body["examples"] == [
        {
            "id": "hello-function",
            "title": "Hello 函数",
            "source": 'def hello(name):\n    return f"Hello, {name}"\n',
        }
    ]
    assert body["tasks"] == [
        {
            "id": "change-greeting",
            "title": "改写问候语",
            "prompt": "把函数改成返回包含 sample 名称的问候语。",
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
    ]


def test_lesson_detail_returns_404_for_unknown_lesson():
    client = TestClient(app)

    response = client.get("/api/courses/python-basics/lessons/missing")

    assert response.status_code == 404
    assert response.json()["detail"] == "Lesson not found"
