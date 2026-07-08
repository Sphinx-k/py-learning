from typing import Literal

from pydantic import BaseModel, Field

LearningProgressStatus = Literal["not_started", "in_progress", "completed"]


class LearningProgressItem(BaseModel):
    course_id: str
    lesson_id: str
    status: LearningProgressStatus
    updated_at: str


class LearningProgressResponse(BaseModel):
    items: list[LearningProgressItem] = Field(default_factory=list)


class UpdateLearningProgressRequest(BaseModel):
    status: LearningProgressStatus
