from pathlib import Path

from app.schemas.python_run import PythonRunError, PythonRunResponse
from app.services.database import initialize_database
from app.services.run_history_repository import list_run_history, record_run_history


def test_record_run_history_saves_result_details(tmp_path: Path):
    db_path = tmp_path / "learning.sqlite3"
    initialize_database(db_path)

    item = record_run_history(
        db_path,
        lesson_id="count-motif",
        source="print('ACGT')",
        result=PythonRunResponse(status="ok", stdout="ACGT\n", stderr="", error=None),
    )

    assert item.id > 0
    assert item.lesson_id == "count-motif"
    assert item.status == "ok"
    assert item.source == "print('ACGT')"
    assert item.stdout == "ACGT\n"
    assert item.stderr == ""
    assert item.error_type is None
    assert item.error_message is None
    assert item.created_at


def test_list_run_history_filters_by_lesson_and_limit(tmp_path: Path):
    db_path = tmp_path / "learning.sqlite3"
    initialize_database(db_path)

    record_run_history(db_path, "one", "print(1)", PythonRunResponse(status="ok", stdout="1\n"))
    record_run_history(db_path, "two", "print(2)", PythonRunResponse(status="ok", stdout="2\n"))
    record_run_history(db_path, "one", "print(3)", PythonRunResponse(status="ok", stdout="3\n"))

    items = list_run_history(db_path, lesson_id="one", limit=1)

    assert len(items) == 1
    assert items[0].lesson_id == "one"
    assert items[0].source == "print(3)"


def test_record_run_history_saves_error_summary(tmp_path: Path):
    db_path = tmp_path / "learning.sqlite3"
    initialize_database(db_path)

    item = record_run_history(
        db_path,
        "loops",
        "raise RuntimeError('bad')",
        PythonRunResponse(
            status="error",
            stdout="",
            stderr="Traceback...",
            error=PythonRunError(type="RuntimeError", message="bad"),
        ),
    )

    assert item.status == "error"
    assert item.error_type == "RuntimeError"
    assert item.error_message == "bad"
