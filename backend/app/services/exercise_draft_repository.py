import sqlite3
from pathlib import Path

from app.schemas.exercise_draft import ExerciseDraftResponse


def get_exercise_draft(
    db_path: Path,
    course_id: str,
    lesson_id: str,
    task_id: str,
) -> ExerciseDraftResponse:
    with sqlite3.connect(db_path) as connection:
        connection.row_factory = sqlite3.Row
        row = connection.execute(
            """
            select course_id, lesson_id, task_id, source, updated_at
            from exercise_drafts
            where course_id = ? and lesson_id = ? and task_id = ?
            """,
            (course_id, lesson_id, task_id),
        ).fetchone()

    if row is None:
        return ExerciseDraftResponse(
            course_id=course_id,
            lesson_id=lesson_id,
            task_id=task_id,
        )

    return ExerciseDraftResponse(**dict(row))


def save_exercise_draft(
    db_path: Path,
    course_id: str,
    lesson_id: str,
    task_id: str,
    source: str,
) -> ExerciseDraftResponse:
    with sqlite3.connect(db_path) as connection:
        connection.execute(
            """
            insert into exercise_drafts (course_id, lesson_id, task_id, source, updated_at)
            values (?, ?, ?, ?, current_timestamp)
            on conflict(course_id, lesson_id, task_id) do update set
                source = excluded.source,
                updated_at = current_timestamp
            """,
            (course_id, lesson_id, task_id, source),
        )

    return get_exercise_draft(db_path, course_id, lesson_id, task_id)


def delete_exercise_draft(
    db_path: Path,
    course_id: str,
    lesson_id: str,
    task_id: str,
) -> ExerciseDraftResponse:
    with sqlite3.connect(db_path) as connection:
        connection.execute(
            """
            delete from exercise_drafts
            where course_id = ? and lesson_id = ? and task_id = ?
            """,
            (course_id, lesson_id, task_id),
        )

    return ExerciseDraftResponse(
        course_id=course_id,
        lesson_id=lesson_id,
        task_id=task_id,
    )
