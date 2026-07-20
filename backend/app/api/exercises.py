from pathlib import Path

from fastapi import APIRouter, HTTPException, Query

from app.schemas.exercise import ExerciseCheckRequest, ExerciseCheckResponse
from app.schemas.exercise_check_history import ExerciseCheckHistoryResponse
from app.schemas.exercise_draft import ExerciseDraftRequest, ExerciseDraftResponse
from app.schemas.lesson_exercise_status import LessonExerciseStatusResponse
from app.services.content_repository import ContentNotFoundError, get_lesson_task
from app.services.database import initialize_database
from app.services.exercise_check_history_repository import (
    list_exercise_check_history,
    record_exercise_check,
)
from app.services.exercise_checker import check_exercise
from app.services.exercise_draft_repository import (
    delete_exercise_draft,
    get_exercise_draft,
    save_exercise_draft,
)
from app.services.lesson_exercise_status import get_lesson_exercise_status
from app.services.progress_repository import (
    mark_lesson_in_progress_if_not_started,
    set_lesson_progress,
)

DEFAULT_DB_PATH = Path(__file__).resolve().parents[3] / ".local" / "learning.sqlite3"

router = APIRouter(prefix="/api/exercises", tags=["exercises"])


def _validate_task(course_id: str, lesson_id: str, task_id: str) -> None:
    try:
        get_lesson_task(course_id, lesson_id, task_id)
    except ContentNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@router.post("/check", response_model=ExerciseCheckResponse)
def exercise_check(request: ExerciseCheckRequest) -> ExerciseCheckResponse:
    _validate_task(request.course_id, request.lesson_id, request.task_id)

    result = check_exercise(request)
    initialize_database(DEFAULT_DB_PATH)
    record_exercise_check(
        DEFAULT_DB_PATH,
        request.course_id,
        request.lesson_id,
        request.task_id,
        request.source,
        result,
    )
    if result.passed:
        _sync_progress_after_passed_check(
            DEFAULT_DB_PATH,
            request.course_id,
            request.lesson_id,
        )

    return result


@router.get("/check-history", response_model=ExerciseCheckHistoryResponse)
def exercise_check_history(
    course_id: str = Query(...),
    lesson_id: str = Query(...),
    task_id: str = Query(...),
    limit: int = Query(default=5, ge=1, le=20),
) -> ExerciseCheckHistoryResponse:
    _validate_task(course_id, lesson_id, task_id)

    initialize_database(DEFAULT_DB_PATH)
    return list_exercise_check_history(
        DEFAULT_DB_PATH,
        course_id=course_id,
        lesson_id=lesson_id,
        task_id=task_id,
        limit=limit,
    )


@router.get("/draft", response_model=ExerciseDraftResponse)
def exercise_draft(
    course_id: str = Query(...),
    lesson_id: str = Query(...),
    task_id: str = Query(...),
) -> ExerciseDraftResponse:
    _validate_task(course_id, lesson_id, task_id)
    initialize_database(DEFAULT_DB_PATH)
    return get_exercise_draft(DEFAULT_DB_PATH, course_id, lesson_id, task_id)


@router.put("/draft", response_model=ExerciseDraftResponse)
def save_draft(request: ExerciseDraftRequest) -> ExerciseDraftResponse:
    _validate_task(request.course_id, request.lesson_id, request.task_id)
    initialize_database(DEFAULT_DB_PATH)
    return save_exercise_draft(
        DEFAULT_DB_PATH,
        request.course_id,
        request.lesson_id,
        request.task_id,
        request.source,
    )


@router.delete("/draft", response_model=ExerciseDraftResponse)
def delete_draft(
    course_id: str = Query(...),
    lesson_id: str = Query(...),
    task_id: str = Query(...),
) -> ExerciseDraftResponse:
    _validate_task(course_id, lesson_id, task_id)
    initialize_database(DEFAULT_DB_PATH)
    return delete_exercise_draft(DEFAULT_DB_PATH, course_id, lesson_id, task_id)


@router.get("/lesson-status", response_model=LessonExerciseStatusResponse)
def lesson_exercise_status(
    course_id: str = Query(...),
    lesson_id: str = Query(...),
) -> LessonExerciseStatusResponse:
    try:
        initialize_database(DEFAULT_DB_PATH)
        return get_lesson_exercise_status(DEFAULT_DB_PATH, course_id, lesson_id)
    except ContentNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


def _sync_progress_after_passed_check(
    db_path: Path,
    course_id: str,
    lesson_id: str,
) -> None:
    lesson_status = get_lesson_exercise_status(db_path, course_id, lesson_id)

    if lesson_status.all_tasks_passed:
        set_lesson_progress(db_path, course_id, lesson_id, "completed")
    else:
        mark_lesson_in_progress_if_not_started(db_path, course_id, lesson_id)
