from fastapi import APIRouter

from app.schemas.python_run import PythonRunRequest, PythonRunResponse
from app.services.python_runner import run_python_source

router = APIRouter(prefix="/api/python", tags=["python"])


@router.post("/run", response_model=PythonRunResponse)
def run_python(request: PythonRunRequest) -> PythonRunResponse:
    return run_python_source(
        request.source,
        stdin=request.stdin,
        timeout_seconds=request.timeout_seconds,
    )

