import { afterEach, describe, expect, it, vi } from "vitest";
import {
  checkExercise,
  deleteExerciseDraft,
  fetchExerciseDraft,
  fetchLessonExerciseStatus,
  fetchLearningProgress,
  fetchRunHistory,
  runPythonCode,
  saveExerciseDraft,
  updateLessonProgress,
} from "./client";

function jsonResponse(body: unknown, status = 200) {
  return Promise.resolve(
    new Response(JSON.stringify(body), {
      status,
      headers: { "Content-Type": "application/json" },
    }),
  );
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("learning progress API client", () => {
  it("fetches saved learning progress", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockReturnValue(
      jsonResponse({
        items: [
          {
            course_id: "python-basics",
            lesson_id: "001-getting-started",
            status: "completed",
            updated_at: "2026-07-08 09:30:00",
          },
        ],
      }),
    );

    const result = await fetchLearningProgress();

    expect(fetchSpy).toHaveBeenCalledWith("http://127.0.0.1:8765/api/progress");
    expect(result.items[0].status).toBe("completed");
  });

  it("updates a lesson progress status", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockReturnValue(
      jsonResponse({
        course_id: "python-basics",
        lesson_id: "001-getting-started",
        status: "in_progress",
        updated_at: "2026-07-08 09:30:00",
      }),
    );

    const result = await updateLessonProgress(
      "python-basics",
      "001-getting-started",
      "in_progress",
    );

    expect(fetchSpy).toHaveBeenCalledWith(
      "http://127.0.0.1:8765/api/progress/python-basics/001-getting-started",
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status: "in_progress" }),
      },
    );
    expect(result.status).toBe("in_progress");
  });
});

describe("run history API client", () => {
  it("sends lesson id when running Python code", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockReturnValue(
      jsonResponse({
        status: "ok",
        stdout: "hi\n",
        stderr: "",
        error: null,
      }),
    );

    await runPythonCode({ source: "print('hi')", lesson_id: "001-getting-started" });

    expect(fetchSpy).toHaveBeenCalledWith("http://127.0.0.1:8765/api/python/run", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ source: "print('hi')", lesson_id: "001-getting-started" }),
    });
  });

  it("fetches run history for a lesson", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockReturnValue(
      jsonResponse({
        items: [],
      }),
    );

    const result = await fetchRunHistory("count-motif", 5);

    expect(fetchSpy).toHaveBeenCalledWith(
      "http://127.0.0.1:8765/api/python/run-history?lesson_id=count-motif&limit=5",
    );
    expect(result.items).toEqual([]);
  });
});

describe("exercise check API client", () => {
  it("checks an exercise solution", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockReturnValue(
      jsonResponse({
        passed: true,
        summary: "练习检查通过。",
        results: [
          {
            id: "returns-sample-name",
            title: "返回值包含 sample 名称",
            passed: true,
            message: "通过",
          },
        ],
      }),
    );

    const result = await checkExercise({
      course_id: "python-basics",
      lesson_id: "001-getting-started",
      task_id: "change-greeting",
      source: "def hello_sample(sample_name):\n    return sample_name\n",
    });

    expect(fetchSpy).toHaveBeenCalledWith("http://127.0.0.1:8765/api/exercises/check", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        course_id: "python-basics",
        lesson_id: "001-getting-started",
        task_id: "change-greeting",
        source: "def hello_sample(sample_name):\n    return sample_name\n",
      }),
    });
    expect(result.passed).toBe(true);
  });

  it("fetches aggregated exercise status for a lesson", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockReturnValue(
      jsonResponse({
        course_id: "python-basics",
        lesson_id: "001-getting-started",
        passed_tasks: 1,
        total_tasks: 2,
        all_tasks_passed: false,
        tasks: [
          { task_id: "change-greeting", passed: true },
          { task_id: "run-note", passed: false },
        ],
      }),
    );

    const result = await fetchLessonExerciseStatus(
      "python-basics",
      "001-getting-started",
    );

    expect(fetchSpy).toHaveBeenCalledWith(
      "http://127.0.0.1:8765/api/exercises/lesson-status?course_id=python-basics&lesson_id=001-getting-started",
    );
    expect(result.passed_tasks).toBe(1);
    expect(result.tasks[0]).toEqual({ task_id: "change-greeting", passed: true });
  });
});

describe("exercise draft API client", () => {
  it("fetches a task draft using its full identity", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(() =>
      jsonResponse({
        course_id: "python-basics",
        lesson_id: "001-getting-started",
        task_id: "change-greeting",
        source: "print('saved')\n",
        updated_at: "2026-07-20 10:00:00",
      }),
    );

    const result = await fetchExerciseDraft(
      "python-basics",
      "001-getting-started",
      "change-greeting",
    );

    expect(fetchSpy).toHaveBeenCalledWith(
      "http://127.0.0.1:8765/api/exercises/draft?course_id=python-basics&lesson_id=001-getting-started&task_id=change-greeting",
    );
    expect(result.source).toBe("print('saved')\n");
  });

  it("saves and deletes a task draft", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(() =>
      jsonResponse({
        course_id: "python-basics",
        lesson_id: "001-getting-started",
        task_id: "change-greeting",
        source: null,
        updated_at: null,
      }),
    );
    const request = {
      course_id: "python-basics",
      lesson_id: "001-getting-started",
      task_id: "change-greeting",
      source: "print('saved')\n",
    };

    await saveExerciseDraft(request);
    await deleteExerciseDraft(
      "python-basics",
      "001-getting-started",
      "change-greeting",
    );

    expect(fetchSpy).toHaveBeenNthCalledWith(1, "http://127.0.0.1:8765/api/exercises/draft", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(request),
    });
    expect(fetchSpy).toHaveBeenNthCalledWith(
      2,
      "http://127.0.0.1:8765/api/exercises/draft?course_id=python-basics&lesson_id=001-getting-started&task_id=change-greeting",
      { method: "DELETE" },
    );
  });
});
