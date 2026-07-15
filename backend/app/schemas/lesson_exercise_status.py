from pydantic import BaseModel, Field


class LessonExerciseTaskStatus(BaseModel):
    task_id: str
    passed: bool


class LessonExerciseStatusResponse(BaseModel):
    course_id: str
    lesson_id: str
    passed_tasks: int
    total_tasks: int
    all_tasks_passed: bool
    tasks: list[LessonExerciseTaskStatus] = Field(default_factory=list)
