from pathlib import Path

from app.schemas.lesson_exercise_status import (
    LessonExerciseStatusResponse,
    LessonExerciseTaskStatus,
)
from app.services.content_repository import get_lesson_detail
from app.services.exercise_check_history_repository import list_passed_exercise_task_ids


def get_lesson_exercise_status(
    db_path: Path,
    course_id: str,
    lesson_id: str,
) -> LessonExerciseStatusResponse:
    detail = get_lesson_detail(course_id, lesson_id)
    task_ids = [task.id for task in detail.tasks]
    current_task_ids = set(task_ids)
    passed_task_ids = list_passed_exercise_task_ids(db_path, course_id, lesson_id)
    passed_current_task_ids = current_task_ids & passed_task_ids
    total_tasks = len(task_ids)
    passed_tasks = len(passed_current_task_ids)

    return LessonExerciseStatusResponse(
        course_id=course_id,
        lesson_id=lesson_id,
        passed_tasks=passed_tasks,
        total_tasks=total_tasks,
        all_tasks_passed=total_tasks > 0 and passed_tasks == total_tasks,
        tasks=[
            LessonExerciseTaskStatus(task_id=task_id, passed=task_id in passed_current_task_ids)
            for task_id in task_ids
        ],
    )
