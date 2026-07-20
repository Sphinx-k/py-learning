from pathlib import Path

from app.services.database import initialize_database
from app.services.exercise_draft_repository import (
    delete_exercise_draft,
    get_exercise_draft,
    save_exercise_draft,
)


def test_exercise_drafts_are_upserted_and_isolated_by_task(tmp_path: Path):
    db_path = tmp_path / "learning.sqlite3"
    initialize_database(db_path)

    assert get_exercise_draft(
        db_path,
        "python-basics",
        "001-getting-started",
        "change-greeting",
    ).source is None

    first = save_exercise_draft(
        db_path,
        "python-basics",
        "001-getting-started",
        "change-greeting",
        "print('first')\n",
    )
    save_exercise_draft(
        db_path,
        "python-basics",
        "001-getting-started",
        "run-note",
        "print('other task')\n",
    )
    updated = save_exercise_draft(
        db_path,
        "python-basics",
        "001-getting-started",
        "change-greeting",
        "print('updated')\n",
    )

    assert first.source == "print('first')\n"
    assert first.updated_at
    assert updated.source == "print('updated')\n"
    assert get_exercise_draft(
        db_path,
        "python-basics",
        "001-getting-started",
        "run-note",
    ).source == "print('other task')\n"


def test_exercise_draft_preserves_empty_source_and_can_be_deleted(tmp_path: Path):
    db_path = tmp_path / "learning.sqlite3"
    initialize_database(db_path)

    saved = save_exercise_draft(
        db_path,
        "python-basics",
        "001-getting-started",
        "change-greeting",
        "",
    )
    deleted = delete_exercise_draft(
        db_path,
        "python-basics",
        "001-getting-started",
        "change-greeting",
    )

    assert saved.source == ""
    assert deleted.source is None
    assert deleted.updated_at is None
