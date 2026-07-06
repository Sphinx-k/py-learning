import json
from pathlib import Path
from typing import Any


PROJECT_ROOT = Path(__file__).resolve().parents[3]
CONTENT_ROOT = PROJECT_ROOT / "content" / "courses"


def load_course(course_id: str) -> dict[str, Any]:
    course_path = CONTENT_ROOT / course_id / "course.json"
    with course_path.open("r", encoding="utf-8") as file:
        return json.load(file)
