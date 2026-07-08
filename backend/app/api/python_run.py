from contextlib import suppress
from pathlib import Path

from fastapi import APIRouter, Query

from app.schemas.python_run import PythonRunRequest, PythonRunResponse
from app.schemas.run_history import RunHistoryResponse
from app.services.database import initialize_database
from app.services.python_runner import run_python_source
from app.services.run_history_repository import list_run_history, record_run_history

DEFAULT_DB_PATH = Path(__file__).resolve().parents[3] / ".local" / "learning.sqlite3"

router = APIRouter(prefix="/api/python", tags=["python"])


@router.post("/run", response_model=PythonRunResponse)
def run_python(request: PythonRunRequest) -> PythonRunResponse:
    result = run_python_source(
        request.source,
        stdin=request.stdin,
        timeout_seconds=request.timeout_seconds,
    )

    if request.lesson_id:
        with suppress(Exception):
            initialize_database(DEFAULT_DB_PATH)
            record_run_history(DEFAULT_DB_PATH, request.lesson_id, request.source, result)

    return result


@router.get("/run-history", response_model=RunHistoryResponse)
def run_history(
    lesson_id: str | None = None,
    limit: int = Query(default=5, ge=1, le=20),
) -> RunHistoryResponse:
    initialize_database(DEFAULT_DB_PATH)
    return RunHistoryResponse(
        items=list_run_history(DEFAULT_DB_PATH, lesson_id=lesson_id, limit=limit),
    )
