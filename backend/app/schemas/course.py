from typing import Literal

from pydantic import BaseModel, Field


class LessonCard(BaseModel):
    id: str
    title: str
    meta: str
    status: str
    summary: str


class CourseSection(BaseModel):
    id: str
    label: str
    title: str
    summary: str
    progress_label: str
    lessons: list[LessonCard] = Field(default_factory=list)


class CourseCatalogResponse(BaseModel):
    sections: list[CourseSection] = Field(default_factory=list)


class LessonExample(BaseModel):
    id: str
    title: str
    source: str


class LessonTaskCheck(BaseModel):
    id: str
    title: str
    kind: Literal["python_assertion"]
    code: str
    feedback: str


class LessonTask(BaseModel):
    id: str
    title: str
    prompt: str
    starter_code: str
    checks: list[LessonTaskCheck] = Field(default_factory=list)


class LessonDetailResponse(BaseModel):
    course_id: str
    id: str
    title: str
    body_markdown: str
    examples: list[LessonExample] = Field(default_factory=list)
    tasks: list[LessonTask] = Field(default_factory=list)
