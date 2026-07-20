import sqlite3
from pathlib import Path


def _ensure_column(
    connection: sqlite3.Connection,
    table: str,
    column: str,
    definition: str,
) -> None:
    columns = {row[1] for row in connection.execute(f"pragma table_info({table})")}
    if column not in columns:
        connection.execute(f"alter table {table} add column {column} {definition}")


def initialize_database(db_path: Path) -> None:
    db_path.parent.mkdir(parents=True, exist_ok=True)

    with sqlite3.connect(db_path) as connection:
        connection.execute(
            """
            create table if not exists learning_progress (
                id integer primary key autoincrement,
                course_id text not null,
                lesson_id text not null,
                status text not null,
                updated_at text not null default current_timestamp,
                unique(course_id, lesson_id)
            )
            """
        )
        connection.execute(
            """
            create table if not exists code_run_history (
                id integer primary key autoincrement,
                lesson_id text,
                source text not null,
                stdout text not null default '',
                stderr text not null default '',
                created_at text not null default current_timestamp
            )
            """
        )
        _ensure_column(connection, "code_run_history", "status", "text not null default 'ok'")
        _ensure_column(connection, "code_run_history", "error_type", "text")
        _ensure_column(connection, "code_run_history", "error_message", "text")
        connection.execute(
            """
            create table if not exists exercise_check_history (
                id integer primary key autoincrement,
                course_id text not null,
                lesson_id text not null,
                task_id text not null,
                passed integer not null default 0,
                summary text not null default '',
                source text not null default '',
                results_json text not null default '[]',
                checked_at text not null default current_timestamp
            )
            """
        )
        connection.execute(
            """
            create table if not exists exercise_drafts (
                id integer primary key autoincrement,
                course_id text not null,
                lesson_id text not null,
                task_id text not null,
                source text not null,
                updated_at text not null default current_timestamp,
                unique(course_id, lesson_id, task_id)
            )
            """
        )
