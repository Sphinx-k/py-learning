from pydantic import BaseModel


class ExerciseCheckRequest(BaseModel):
    course_id: str
    lesson_id: str
    task_id: str
    source: str


class ExerciseCheckResult(BaseModel):
    id: str
    title: str
    passed: bool
    message: str


class ExerciseCheckResponse(BaseModel):
    passed: bool
    summary: str
    results: list[ExerciseCheckResult]
