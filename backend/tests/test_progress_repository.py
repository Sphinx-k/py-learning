from pathlib import Path

from app.services import progress_repository
from app.services.database import initialize_database
from app.services.progress_repository import list_progress, set_lesson_progress


def test_set_lesson_progress_upserts_and_lists_items(tmp_path: Path):
    db_path = tmp_path / "learning.sqlite3"
    initialize_database(db_path)

    first = set_lesson_progress(
        db_path,
        "python-basics",
        "001-getting-started",
        "in_progress",
    )
    second = set_lesson_progress(
        db_path,
        "python-basics",
        "001-getting-started",
        "completed",
    )

    assert first.course_id == "python-basics"
    assert first.lesson_id == "001-getting-started"
    assert first.status == "in_progress"
    assert second.status == "completed"
    assert second.updated_at
    assert list_progress(db_path) == [second]


def test_mark_lesson_in_progress_if_not_started_preserves_completed(tmp_path: Path):
    db_path = tmp_path / "learning.sqlite3"
    initialize_database(db_path)
    set_lesson_progress(
        db_path,
        "python-basics",
        "001-getting-started",
        "completed",
    )

    progress_repository.mark_lesson_in_progress_if_not_started(
        db_path,
        "python-basics",
        "001-getting-started",
    )

    assert list_progress(db_path)[0].status == "completed"


def test_mark_lesson_in_progress_if_not_started_creates_or_starts_progress(
    tmp_path: Path,
):
    db_path = tmp_path / "learning.sqlite3"
    initialize_database(db_path)

    progress_repository.mark_lesson_in_progress_if_not_started(
        db_path,
        "python-basics",
        "001-getting-started",
    )
    assert list_progress(db_path)[0].status == "in_progress"

    set_lesson_progress(
        db_path,
        "python-basics",
        "001-getting-started",
        "not_started",
    )
    progress_repository.mark_lesson_in_progress_if_not_started(
        db_path,
        "python-basics",
        "001-getting-started",
    )
    assert list_progress(db_path)[0].status == "in_progress"
