from app.schemas.exercise import (
    ExerciseCheckRequest,
    ExerciseCheckResponse,
    ExerciseCheckResult,
)
from app.services.content_repository import get_lesson_task
from app.services.python_runner import run_python_source


def check_exercise(request: ExerciseCheckRequest) -> ExerciseCheckResponse:
    task = get_lesson_task(request.course_id, request.lesson_id, request.task_id)

    if not request.source.strip():
        return ExerciseCheckResponse(
            passed=False,
            summary="还有 1 项需要调整。",
            results=[
                ExerciseCheckResult(
                    id="source-not-empty",
                    title="写下练习代码",
                    passed=False,
                    message="先写一点代码再检查。",
                )
            ],
        )

    results = [_run_python_assertion(request.source, check) for check in task.checks]
    failed_count = sum(1 for result in results if not result.passed)

    return ExerciseCheckResponse(
        passed=failed_count == 0,
        summary="练习检查通过。" if failed_count == 0 else f"还有 {failed_count} 项需要调整。",
        results=results,
    )


def _run_python_assertion(source: str, check) -> ExerciseCheckResult:
    result = run_python_source(
        f"{source.rstrip()}\n\n{check.code}\n",
        timeout_seconds=3.0,
    )
    passed = result.status == "ok"

    return ExerciseCheckResult(
        id=check.id,
        title=check.title,
        passed=passed,
        message="通过" if passed else check.feedback,
    )
