from typing import Literal

from pydantic import BaseModel, Field


class PythonRunRequest(BaseModel):
    source: str
    stdin: str = ""
    timeout_seconds: float = Field(default=3.0, gt=0, le=10)
    lesson_id: str | None = None


class PythonRunError(BaseModel):
    type: str
    message: str


class PythonRunResponse(BaseModel):
    status: Literal["ok", "error", "timeout", "empty"]
    stdout: str = ""
    stderr: str = ""
    error: PythonRunError | None = None
