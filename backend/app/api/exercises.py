from fastapi import APIRouter, HTTPException

from app.schemas.exercise import ExerciseCheckRequest, ExerciseCheckResponse
from app.services.content_repository import ContentNotFoundError
from app.services.exercise_checker import check_exercise

router = APIRouter(prefix="/api/exercises", tags=["exercises"])


@router.post("/check", response_model=ExerciseCheckResponse)
def exercise_check(request: ExerciseCheckRequest) -> ExerciseCheckResponse:
    try:
        return check_exercise(request)
    except ContentNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
