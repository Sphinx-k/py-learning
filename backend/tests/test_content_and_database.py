import sqlite3
from pathlib import Path

from app.services.content_repository import load_course
from app.services.database import initialize_database


def test_load_course_metadata():
    course = load_course("python-basics")

    assert course["id"] == "python-basics"
    assert course["title"] == "Python 基础路径"
    assert course["lessons"][0]["id"] == "001-getting-started"


def test_initialize_database_creates_learning_tables(tmp_path: Path):
    db_path = tmp_path / "learning.sqlite3"

    initialize_database(db_path)

    with sqlite3.connect(db_path) as connection:
        tables = {
            row[0]
            for row in connection.execute(
                "select name from sqlite_master where type = 'table'"
            )
        }

    assert {"learning_progress", "code_run_history", "exercise_drafts"} <= tables
