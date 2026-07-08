import { afterEach, describe, expect, it, vi } from "vitest";
import {
  fetchLearningProgress,
  fetchRunHistory,
  runPythonCode,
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
