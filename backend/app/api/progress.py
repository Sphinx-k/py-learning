from pathlib import Path

from fastapi import APIRouter, HTTPException

from app.schemas.progress import (
    LearningProgressItem,
    LearningProgressResponse,
    UpdateLearningProgressRequest,
)
from app.services.content_repository import ContentNotFoundError, get_lesson_detail
from app.services.database import initialize_database
from app.services.progress_repository import list_progress, set_lesson_progress

DEFAULT_DB_PATH = Path(__file__).resolve().parents[3] / ".local" / "learning.sqlite3"

router = APIRouter(prefix="/api/progress", tags=["progress"])


@router.get("", response_model=LearningProgressResponse)
def progress_list() -> LearningProgressResponse:
    initialize_database(DEFAULT_DB_PATH)
    return LearningProgressResponse(items=list_progress(DEFAULT_DB_PATH))


@router.put("/{course_id}/{lesson_id}", response_model=LearningProgressItem)
def progress_update(
    course_id: str,
    lesson_id: str,
    request: UpdateLearningProgressRequest,
) -> LearningProgressItem:
    try:
        get_lesson_detail(course_id, lesson_id)
    except ContentNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc

    initialize_database(DEFAULT_DB_PATH)
    return set_lesson_progress(DEFAULT_DB_PATH, course_id, lesson_id, request.status)
