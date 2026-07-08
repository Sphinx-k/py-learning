from fastapi import APIRouter, HTTPException

from app.schemas.course import CourseCatalogResponse, LessonDetailResponse
from app.services.content_repository import (
    ContentNotFoundError,
    get_lesson_detail,
    list_course_sections,
)

router = APIRouter(prefix="/api/courses", tags=["courses"])


@router.get("", response_model=CourseCatalogResponse)
def course_catalog() -> CourseCatalogResponse:
    return CourseCatalogResponse(sections=list_course_sections())


@router.get("/{course_id}/lessons/{lesson_id}", response_model=LessonDetailResponse)
def lesson_detail(course_id: str, lesson_id: str) -> LessonDetailResponse:
    try:
        return get_lesson_detail(course_id, lesson_id)
    except ContentNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc

