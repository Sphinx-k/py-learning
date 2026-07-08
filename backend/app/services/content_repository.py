import json
from pathlib import Path
from typing import Any

from app.schemas.course import CourseSection, LessonCard, LessonDetailResponse, LessonTask

PROJECT_ROOT = Path(__file__).resolve().parents[3]
CONTENT_ROOT = PROJECT_ROOT / "content" / "courses"


class ContentNotFoundError(Exception):
    pass


def load_course(course_id: str) -> dict[str, Any]:
    course_path = CONTENT_ROOT / course_id / "course.json"
    if not course_path.exists():
        raise ContentNotFoundError("Course not found")

    with course_path.open("r", encoding="utf-8") as file:
        return json.load(file)


def list_course_sections() -> list[CourseSection]:
    courses = [load_course(path.parent.name) for path in CONTENT_ROOT.glob("*/course.json")]
    courses.sort(key=lambda course: (course.get("order", 999), course["title"]))

    return [_course_to_section(course) for course in courses]


def get_lesson_detail(course_id: str, lesson_id: str) -> LessonDetailResponse:
    course = load_course(course_id)
    lesson = _find_lesson(course, lesson_id)

    lesson_path = CONTENT_ROOT / course_id / lesson["path"]
    if not lesson_path.exists():
        raise ContentNotFoundError("Lesson not found")

    return LessonDetailResponse(
        course_id=course["id"],
        id=lesson["id"],
        title=lesson["title"],
        body_markdown=lesson_path.read_text(encoding="utf-8"),
        examples=lesson.get("examples", []),
        tasks=lesson.get("tasks", []),
    )


def get_lesson_task(course_id: str, lesson_id: str, task_id: str) -> LessonTask:
    detail = get_lesson_detail(course_id, lesson_id)
    for task in detail.tasks:
        if task.id == task_id:
            return task

    raise ContentNotFoundError("Task not found")


def _course_to_section(course: dict[str, Any]) -> CourseSection:
    return CourseSection(
        id=course["id"],
        label=course["label"],
        title=course["title"],
        summary=course.get("summary", course.get("description", "")),
        progress_label=course["progress_label"],
        lessons=[
            LessonCard(
                id=lesson["id"],
                title=lesson["title"],
                meta=lesson["meta"],
                status=lesson["status"],
                summary=lesson["summary"],
            )
            for lesson in course.get("lessons", [])
        ],
    )


def _find_lesson(course: dict[str, Any], lesson_id: str) -> dict[str, Any]:
    for lesson in course.get("lessons", []):
        if lesson["id"] == lesson_id:
            return lesson

    raise ContentNotFoundError("Lesson not found")
