import sqlite3
from pathlib import Path

from app.schemas.progress import LearningProgressItem, LearningProgressStatus


def list_progress(db_path: Path) -> list[LearningProgressItem]:
    with sqlite3.connect(db_path) as connection:
        connection.row_factory = sqlite3.Row
        rows = connection.execute(
            """
            select course_id, lesson_id, status, updated_at
            from learning_progress
            order by course_id, lesson_id
            """
        ).fetchall()

    return [LearningProgressItem(**dict(row)) for row in rows]


def set_lesson_progress(
    db_path: Path,
    course_id: str,
    lesson_id: str,
    status: LearningProgressStatus,
) -> LearningProgressItem:
    with sqlite3.connect(db_path) as connection:
        connection.row_factory = sqlite3.Row
        row = connection.execute(
            """
            insert into learning_progress (course_id, lesson_id, status, updated_at)
            values (?, ?, ?, current_timestamp)
            on conflict(course_id, lesson_id) do update set
                status = excluded.status,
                updated_at = current_timestamp
            returning course_id, lesson_id, status, updated_at
            """,
            (course_id, lesson_id, status),
        ).fetchone()

    if row is None:
        raise RuntimeError("Learning progress update did not return a row")

    return LearningProgressItem(**dict(row))


def mark_lesson_in_progress_if_not_started(
    db_path: Path,
    course_id: str,
    lesson_id: str,
) -> None:
    with sqlite3.connect(db_path) as connection:
        connection.execute(
            """
            insert into learning_progress (course_id, lesson_id, status, updated_at)
            values (?, ?, 'in_progress', current_timestamp)
            on conflict(course_id, lesson_id) do update set
                status = excluded.status,
                updated_at = current_timestamp
            where learning_progress.status = 'not_started'
            """,
            (course_id, lesson_id),
        )
