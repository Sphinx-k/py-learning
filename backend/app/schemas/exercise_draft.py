from pydantic import BaseModel


class ExerciseDraftRequest(BaseModel):
    course_id: str
    lesson_id: str
    task_id: str
    source: str


class ExerciseDraftResponse(BaseModel):
    course_id: str
    lesson_id: str
    task_id: str
    source: str | None = None
    updated_at: str | None = None
