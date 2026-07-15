import json
import sqlite3
from pathlib import Path

from app.schemas.exercise import ExerciseCheckResponse
from app.schemas.exercise_check_history import (
    ExerciseCheckHistoryItem,
    ExerciseCheckHistoryResponse,
    ExerciseCheckHistoryResult,
)


def record_exercise_check(
    db_path: Path,
    course_id: str,
    lesson_id: str,
    task_id: str,
    source: str,
    result: ExerciseCheckResponse,
) -> ExerciseCheckHistoryItem:
    with sqlite3.connect(db_path) as connection:
        connection.row_factory = sqlite3.Row
        row = connection.execute(
            """
            insert into exercise_check_history (
                course_id, lesson_id, task_id, passed, summary, source, results_json, checked_at
            )
            values (?, ?, ?, ?, ?, ?, ?, current_timestamp)
            returning id, course_id, lesson_id, task_id, passed, summary, source, results_json, checked_at
            """,
            (
                course_id,
                lesson_id,
                task_id,
                1 if result.passed else 0,
                result.summary,
                source,
                json.dumps([r.model_dump() for r in result.results], ensure_ascii=False),
            ),
        ).fetchone()

    if row is None:
        raise RuntimeError("Exercise check history insert did not return a row")

    return _row_to_item(row)


def list_exercise_check_history(
    db_path: Path,
    course_id: str,
    lesson_id: str,
    task_id: str,
    limit: int = 5,
) -> ExerciseCheckHistoryResponse:
    bounded_limit = max(1, min(limit, 20))

    with sqlite3.connect(db_path) as connection:
        connection.row_factory = sqlite3.Row
        rows = connection.execute(
            """
            select id, course_id, lesson_id, task_id, passed, summary, source, results_json, checked_at
            from exercise_check_history
            where course_id = ? and lesson_id = ? and task_id = ?
            order by id desc
            limit ?
            """,
            (course_id, lesson_id, task_id, bounded_limit),
        ).fetchall()

    return ExerciseCheckHistoryResponse(items=[_row_to_item(row) for row in rows])


def list_passed_exercise_task_ids(
    db_path: Path,
    course_id: str,
    lesson_id: str,
) -> set[str]:
    with sqlite3.connect(db_path) as connection:
        rows = connection.execute(
            """
            select distinct task_id
            from exercise_check_history
            where course_id = ? and lesson_id = ? and passed = 1
            """,
            (course_id, lesson_id),
        ).fetchall()

    return {str(row[0]) for row in rows}


def _row_to_item(row: sqlite3.Row) -> ExerciseCheckHistoryItem:
    raw_results = json.loads(row["results_json"])
    return ExerciseCheckHistoryItem(
        task_id=row["task_id"],
        course_id=row["course_id"],
        lesson_id=row["lesson_id"],
        passed=bool(row["passed"]),
        summary=row["summary"],
        source=row["source"],
        results=[ExerciseCheckHistoryResult(**r) for r in raw_results],
        checked_at=row["checked_at"],
    )
