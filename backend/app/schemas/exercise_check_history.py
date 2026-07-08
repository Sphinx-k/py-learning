from pydantic import BaseModel, Field


class ExerciseCheckHistoryResult(BaseModel):
    id: str
    title: str
    passed: bool
    message: str


class ExerciseCheckHistoryItem(BaseModel):
    task_id: str
    course_id: str
    lesson_id: str
    passed: bool
    summary: str
    source: str
    results: list[ExerciseCheckHistoryResult] = Field(default_factory=list)
    checked_at: str


class ExerciseCheckHistoryResponse(BaseModel):
    items: list[ExerciseCheckHistoryItem] = Field(default_factory=list)
