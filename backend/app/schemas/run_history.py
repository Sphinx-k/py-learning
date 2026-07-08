from typing import Literal

from pydantic import BaseModel


class RunHistoryItem(BaseModel):
    id: int
    lesson_id: str | None
    status: Literal["ok", "error", "timeout", "empty"]
    source: str
    stdout: str
    stderr: str
    error_type: str | None = None
    error_message: str | None = None
    created_at: str


class RunHistoryResponse(BaseModel):
    items: list[RunHistoryItem]
