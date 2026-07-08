import sqlite3
from pathlib import Path

from app.schemas.python_run import PythonRunResponse
from app.schemas.run_history import RunHistoryItem


def record_run_history(
    db_path: Path,
    lesson_id: str,
    source: str,
    result: PythonRunResponse,
) -> RunHistoryItem:
    error_type = result.error.type if result.error else None
    error_message = result.error.message if result.error else None

    with sqlite3.connect(db_path) as connection:
        connection.row_factory = sqlite3.Row
        row = connection.execute(
            """
            insert into code_run_history (
                lesson_id, source, stdout, stderr, status, error_type, error_message, created_at
            )
            values (?, ?, ?, ?, ?, ?, ?, current_timestamp)
            returning id, lesson_id, status, source, stdout, stderr, error_type, error_message, created_at
            """,
            (
                lesson_id,
                source,
                result.stdout,
                result.stderr,
                result.status,
                error_type,
                error_message,
            ),
        ).fetchone()

    if row is None:
        raise RuntimeError("Run history insert did not return a row")

    return RunHistoryItem(**dict(row))


def list_run_history(
    db_path: Path,
    lesson_id: str | None = None,
    limit: int = 5,
) -> list[RunHistoryItem]:
    bounded_limit = max(1, min(limit, 20))
    where_clause = ""
    params: tuple[object, ...]
    if lesson_id:
        where_clause = "where lesson_id = ?"
        params = (lesson_id, bounded_limit)
    else:
        params = (bounded_limit,)

    with sqlite3.connect(db_path) as connection:
        connection.row_factory = sqlite3.Row
        rows = connection.execute(
            f"""
            select id, lesson_id, status, source, stdout, stderr, error_type, error_message, created_at
            from code_run_history
            {where_clause}
            order by id desc
            limit ?
            """,
            params,
        ).fetchall()

    return [RunHistoryItem(**dict(row)) for row in rows]
