import subprocess
import sys
import tempfile
from pathlib import Path

from app.schemas.python_run import PythonRunError, PythonRunResponse


def run_python_source(
    source: str,
    *,
    stdin: str = "",
    timeout_seconds: float = 3.0,
) -> PythonRunResponse:
    if not source.strip():
        return PythonRunResponse(
            status="empty",
            error=PythonRunError(
                type="EmptySource",
                message="没有可运行的代码。",
            ),
        )

    with tempfile.TemporaryDirectory(prefix="python-learning-run-") as temp_dir:
        script_path = Path(temp_dir) / "lesson.py"
        script_path.write_text(source, encoding="utf-8")

        try:
            completed = subprocess.run(
                [sys.executable, "-I", str(script_path)],
                cwd=temp_dir,
                input=stdin,
                capture_output=True,
                text=True,
                timeout=timeout_seconds,
                check=False,
            )
        except subprocess.TimeoutExpired as exc:
            return PythonRunResponse(
                status="timeout",
                stdout=exc.stdout or "",
                stderr=exc.stderr or "",
                error=PythonRunError(
                    type="Timeout",
                    message="Python 代码运行超时。",
                ),
            )

    if completed.returncode == 0:
        return PythonRunResponse(
            status="ok",
            stdout=completed.stdout,
            stderr=completed.stderr,
        )

    return PythonRunResponse(
        status="error",
        stdout=completed.stdout,
        stderr=completed.stderr,
        error=PythonRunError(
            type="RuntimeError",
            message="Python 代码运行失败。",
        ),
    )

