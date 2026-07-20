import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { App } from "./App";

const courseCatalogResponse = {
  sections: [
    {
      id: "python-basics",
      label: "Python 基础",
      title: "Python 基础路径",
      summary: "从可运行的小函数开始，把代码结构、变量和调试习惯放在同一个工作台里理解。",
      progress_label: "基础路径",
      lessons: [
        {
          id: "001-getting-started",
          title: "第一段 Python 代码",
          meta: "当前 · 8 分钟",
          status: "正在学习",
          summary: "用一个小函数观察函数、参数、返回值和表达式结构。",
        },
        {
          id: "002-variables",
          title: "变量、字符串和数字",
          meta: "基础 · 15 分钟",
          status: "准备中",
          summary: "用清晰的名称保存文本和数字。",
        },
      ],
    },
    {
      id: "bioinformatics-basics",
      label: "生物信息学",
      title: "Bioinformatics 入门路径",
      summary: "从 DNA 字符串、FASTA 片段和测序质量概念开始，把 Python 练习放进真实生信语境。",
      progress_label: "生信路径",
      lessons: [
        {
          id: "001-fasta-intro",
          title: "FASTA 序列入门",
          meta: "序列基础 · 10 分钟",
          status: "推荐",
          summary: "先把 DNA 序列看作普通字符串，再计算最常用的 GC 比例。",
        },
      ],
    },
  ],
};

const lessonDetailResponse = {
  course_id: "bioinformatics-basics",
  id: "001-fasta-intro",
  title: "FASTA 序列入门",
  body_markdown:
    "# FASTA 序列入门\n\n把 DNA 序列先当作普通字符串处理。\n\n要点：\n\n- 第一项\n- 第二项\n\n```python\nsequence = \"ATGCGTAA\"\nprint(sequence)\n```",
  examples: [
    {
      id: "gc-ratio",
      title: "GC 比例",
      source:
        'sequence = "ATGCGTAA"\n\ngc = sequence.count("G") + sequence.count("C")\ngc_ratio = gc / len(sequence)\nprint(gc_ratio)\n',
    },
  ],
  tasks: [
    {
      id: "count-motif",
      title: "统计 motif",
      prompt: "在一段 DNA 序列里统计短 motif 出现的次数。",
      starter_code: 'sequence = "ATGCGATGAC"\nmotif = "ATG"\n\nprint(sequence.count(motif))\n',
      checks: [
        {
          id: "prints-motif-count",
          title: "输出 motif 次数",
          kind: "python_assertion",
          code: "assert sequence.count(motif) == 2",
          feedback: "确认代码仍然统计 ATG 出现的次数。",
        },
      ],
    },
  ],
};

const pythonLessonDetailResponses = {
  "001-getting-started": {
    course_id: "python-basics",
    id: "001-getting-started",
    title: "第一段 Python 代码",
    body_markdown: "# 第一段 Python 代码\n\n先运行，再观察。",
    examples: [],
    tasks: [
      {
        id: "change-greeting",
        title: "保留样本名",
        prompt: "返回包含样本名的问候语。",
        starter_code: "def hello_sample(sample_name):\n    return sample_name\n",
        checks: [],
      },
      {
        id: "run-note",
        title: "生成运行记录",
        prompt: "返回包含文件名和 ready 的记录。",
        starter_code: "def run_note(filename):\n    return filename\n",
        checks: [],
      },
    ],
  },
  "002-variables": {
    course_id: "python-basics",
    id: "002-variables",
    title: "变量、字符串和数字",
    body_markdown: "# 变量、字符串和数字\n\n用名字保存值。",
    examples: [],
    tasks: [],
  },
};

function jsonResponse(body: unknown, status = 200) {
  return Promise.resolve(
    new Response(JSON.stringify(body), {
      status,
      headers: { "Content-Type": "application/json" },
    }),
  );
}

function createDeferred<T>() {
  let resolve!: (value: T | PromiseLike<T>) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((promiseResolve, promiseReject) => {
    resolve = promiseResolve;
    reject = promiseReject;
  });

  return { promise, resolve, reject };
}

function syntaxResponse() {
  return {
    lens: "syntax-structure",
    root: {
      id: "module",
      kind: "Module",
      label: "module",
      detail: null,
      span: null,
      children: [
        {
          id: "module.0",
          kind: "Assign",
          label: "assignment",
          detail: "sequence",
          span: {
            start_line: 1,
            start_col: 0,
            end_line: 1,
            end_col: 20,
          },
          children: [],
        },
      ],
    },
    errors: [],
  };
}

function scopeResponse() {
  return {
    lens: "scope",
    scopes: [
      {
        id: "module",
        kind: "module",
        name: "module",
        span: null,
        symbols: [],
      },
      {
        id: "function.gc_content",
        kind: "function",
        name: "gc_content",
        span: {
          start_line: 1,
          start_col: 0,
          end_line: 3,
          end_col: 24,
        },
        symbols: [
          {
            name: "seq",
            role: "parameter",
            span: {
              start_line: 1,
              start_col: 15,
              end_line: 1,
              end_col: 18,
            },
            detail: null,
          },
          {
            name: "gc",
            role: "assignment",
            span: {
              start_line: 2,
              start_col: 4,
              end_line: 2,
              end_col: 6,
            },
            detail: null,
          },
        ],
      },
    ],
    errors: [],
  };
}

function flowResponse() {
  return {
    lens: "execution-flow",
    steps: [
      {
        id: "step.0",
        order: 1,
        kind: "function",
        label: "define function gc_content",
        detail: "gc_content(seq)",
        depth: 0,
        span: {
          start_line: 1,
          start_col: 0,
          end_line: 3,
          end_col: 24,
        },
      },
      {
        id: "step.1",
        order: 2,
        kind: "assignment",
        label: "assign gc",
        detail: 'seq.count("G") + seq.count("C")',
        depth: 1,
        span: {
          start_line: 2,
          start_col: 4,
          end_line: 2,
          end_col: 40,
        },
      },
      {
        id: "step.2",
        order: 3,
        kind: "return",
        label: "return gc / len(seq)",
        detail: null,
        depth: 1,
        span: {
          start_line: 3,
          start_col: 4,
          end_line: 3,
          end_col: 24,
        },
      },
    ],
    errors: [],
  };
}

function longFlowResponse() {
  return {
    lens: "execution-flow",
    steps: [
      {
        id: "step.0",
        order: 1,
        kind: "assignment",
        label: "assign first",
        detail: "0",
        depth: 0,
        span: {
          start_line: 1,
          start_col: 0,
          end_line: 1,
          end_col: 9,
        },
      },
      {
        id: "step.1",
        order: 2,
        kind: "assignment",
        label: "assign target",
        detail: "24",
        depth: 0,
        span: {
          start_line: 25,
          start_col: 0,
          end_line: 25,
          end_col: 11,
        },
      },
    ],
    errors: [],
  };
}

interface MockProgressItem {
  course_id: string;
  lesson_id: string;
  status: "not_started" | "in_progress" | "completed";
  updated_at: string;
}

interface MockRunHistoryItem {
  id: number;
  lesson_id: string;
  status: "ok" | "error" | "timeout" | "empty";
  source: string;
  stdout: string;
  stderr: string;
  error_type: string | null;
  error_message: string | null;
  created_at: string;
}

interface MockExerciseCheckResponse {
  passed: boolean;
  summary: string;
  results: Array<{
    id: string;
    title: string;
    passed: boolean;
    message: string;
  }>;
}

interface MockBackendOptions {
  runResponse?:
    | {
        status: "ok" | "error" | "timeout" | "empty";
        stdout: string;
        stderr: string;
        error: { type: string; message: string } | null;
      }
    | ((source: string) => {
        status: "ok" | "error" | "timeout" | "empty";
        stdout: string;
        stderr: string;
        error: { type: string; message: string } | null;
      });
  progressItems?: MockProgressItem[];
  learningProgressHandler?: () => Promise<Response>;
  runHistoryItems?: MockRunHistoryItem[];
  exerciseCheckResponse?: MockExerciseCheckResponse;
  lessonExerciseStatus?: {
    course_id: string;
    lesson_id: string;
    passed_tasks: number;
    total_tasks: number;
    all_tasks_passed: boolean;
    tasks: Array<{ task_id: string; passed: boolean }>;
  };
  lessonExerciseStatusError?: boolean;
  lessonExerciseStatusHandler?: (url: string) => Promise<Response>;
  draftSources?: Record<string, string>;
  exerciseDraftHandler?: (url: string, init?: RequestInit) => Promise<Response>;
}

function mockBackend(
  input:
    | {
        status: "ok" | "error" | "timeout" | "empty";
        stdout: string;
        stderr: string;
        error: { type: string; message: string } | null;
      }
    | ((source: string) => {
        status: "ok" | "error" | "timeout" | "empty";
        stdout: string;
        stderr: string;
        error: { type: string; message: string } | null;
      })
    | MockBackendOptions = { status: "ok", stdout: "hello\n", stderr: "", error: null },
) {
  const options: MockBackendOptions =
    typeof input === "function" || "status" in input ? { runResponse: input } : input;
  const runResponse = options.runResponse ?? {
    status: "ok",
    stdout: "hello\n",
    stderr: "",
    error: null,
  };
  let progressItems = options.progressItems ?? [];
  const runHistoryItems = options.runHistoryItems ?? [];
  const draftSources = { ...(options.draftSources ?? {}) };
  let lessonExerciseStatus = options.lessonExerciseStatus ?? {
    course_id: "bioinformatics-basics",
    lesson_id: "001-fasta-intro",
    passed_tasks: 0,
    total_tasks: 1,
    all_tasks_passed: false,
    tasks: [{ task_id: "count-motif", passed: false }],
  };

  return vi.spyOn(globalThis, "fetch").mockImplementation((input, init) => {
    const url = input.toString();

    if (url.endsWith("/api/courses")) {
      return jsonResponse(courseCatalogResponse);
    }

    if (url.endsWith("/api/courses/python-basics/lessons/001-getting-started")) {
      return jsonResponse(pythonLessonDetailResponses["001-getting-started"]);
    }

    if (url.endsWith("/api/courses/python-basics/lessons/002-variables")) {
      return jsonResponse(pythonLessonDetailResponses["002-variables"]);
    }

    if (url.endsWith("/api/progress") && init?.method !== "PUT") {
      if (options.learningProgressHandler) {
        return options.learningProgressHandler();
      }
      return jsonResponse({ items: progressItems });
    }

    if (url.includes("/api/progress/") && init?.method === "PUT") {
      const request = JSON.parse(init?.body?.toString() ?? "{}") as {
        status?: MockProgressItem["status"];
      };
      const [, progressPath] = url.split("/api/progress/");
      const [courseId, lessonId] = progressPath.split("/");
      const item = {
        course_id: courseId,
        lesson_id: lessonId,
        status: request.status ?? "in_progress",
        updated_at: "2026-07-08 09:30:00",
      };
      progressItems = progressItems.filter(
        (current) => current.course_id !== courseId || current.lesson_id !== lessonId,
      );
      progressItems.push(item);
      return jsonResponse(item);
    }

    if (url.endsWith("/api/courses/bioinformatics-basics/lessons/001-fasta-intro")) {
      return jsonResponse(lessonDetailResponse);
    }

    if (url.endsWith("/api/python/run")) {
      const request = JSON.parse(init?.body?.toString() ?? "{}") as { source?: string };
      const body = typeof runResponse === "function" ? runResponse(request.source ?? "") : runResponse;
      return jsonResponse(body);
    }

    if (url.includes("/api/python/run-history")) {
      const parsedUrl = new URL(url);
      const lessonId = parsedUrl.searchParams.get("lesson_id");
      const limit = Number.parseInt(parsedUrl.searchParams.get("limit") ?? "5", 10);
      const items = runHistoryItems
        .filter((item) => lessonId === null || item.lesson_id === lessonId)
        .slice(0, limit);
      return jsonResponse({ items });
    }

    if (url.includes("/api/exercises/lesson-status")) {
      if (options.lessonExerciseStatusHandler) {
        return options.lessonExerciseStatusHandler(url);
      }
      if (options.lessonExerciseStatusError) {
        return jsonResponse({ detail: "Unavailable" }, 503);
      }
      const parsedUrl = new URL(url);
      const courseId = parsedUrl.searchParams.get("course_id");
      const lessonId = parsedUrl.searchParams.get("lesson_id");
      if (
        lessonExerciseStatus.course_id === courseId &&
        lessonExerciseStatus.lesson_id === lessonId
      ) {
        return jsonResponse(lessonExerciseStatus);
      }
      return jsonResponse({
        course_id: courseId ?? "",
        lesson_id: lessonId ?? "",
        passed_tasks: 0,
        total_tasks: 0,
        all_tasks_passed: false,
        tasks: [],
      });
    }

    if (url.includes("/api/exercises/draft")) {
      if (options.exerciseDraftHandler) {
        return options.exerciseDraftHandler(url, init);
      }
      if (init?.method === "PUT") {
        const request = JSON.parse(init.body?.toString() ?? "{}") as {
          course_id: string;
          lesson_id: string;
          task_id: string;
          source: string;
        };
        const key = `${request.course_id}/${request.lesson_id}/${request.task_id}`;
        draftSources[key] = request.source;
        return jsonResponse({ ...request, updated_at: "2026-07-20 10:00:00" });
      }

      const parsedUrl = new URL(url);
      const courseId = parsedUrl.searchParams.get("course_id") ?? "";
      const lessonId = parsedUrl.searchParams.get("lesson_id") ?? "";
      const taskId = parsedUrl.searchParams.get("task_id") ?? "";
      const key = `${courseId}/${lessonId}/${taskId}`;

      if (init?.method === "DELETE") {
        delete draftSources[key];
      }

      return jsonResponse({
        course_id: courseId,
        lesson_id: lessonId,
        task_id: taskId,
        source: draftSources[key] ?? null,
        updated_at: draftSources[key] === undefined ? null : "2026-07-20 10:00:00",
      });
    }

    if (url.endsWith("/api/exercises/check")) {
      const checkResponse = options.exerciseCheckResponse ?? {
        passed: true,
        summary: "练习检查通过。",
        results: [],
      };
      if (checkResponse.passed) {
        lessonExerciseStatus = {
          ...lessonExerciseStatus,
          passed_tasks: lessonExerciseStatus.total_tasks,
          all_tasks_passed: lessonExerciseStatus.total_tasks > 0,
          tasks: lessonExerciseStatus.tasks.map((task) => ({ ...task, passed: true })),
        };
        if (lessonExerciseStatus.all_tasks_passed) {
          progressItems = progressItems.filter(
            (item) =>
              item.course_id !== lessonExerciseStatus.course_id ||
              item.lesson_id !== lessonExerciseStatus.lesson_id,
          );
          progressItems.push({
            course_id: lessonExerciseStatus.course_id,
            lesson_id: lessonExerciseStatus.lesson_id,
            status: "completed",
            updated_at: "2026-07-16 10:00:00",
          });
        }
      }
      return jsonResponse(checkResponse);
    }

    if (url.endsWith("/api/visualizations/syntax-structure")) {
      return jsonResponse(syntaxResponse());
    }

    if (url.endsWith("/api/visualizations/scope")) {
      return jsonResponse(scopeResponse());
    }

    if (url.endsWith("/api/visualizations/execution-flow")) {
      const request = JSON.parse(init?.body?.toString() ?? "{}") as { source?: string };
      return jsonResponse(request.source?.includes("line_24") ? longFlowResponse() : flowResponse());
    }

    return jsonResponse({ detail: "Not found" }, 404);
  });
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("App", () => {
  it("renders the editor-focused workbench with side drawers closed by default", () => {
    vi.spyOn(globalThis, "fetch").mockReturnValue(new Promise(() => {}));

    render(<App />);

    expect(screen.getByText("Python Learning Studio")).toBeInTheDocument();
    expect(screen.getByTestId("editor-source-kind")).toHaveTextContent("初始代码");
    expect(screen.getByRole("region", { name: "Python 学习工作台" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "代码工作区" })).toBeInTheDocument();
    expect(screen.queryByRole("complementary", { name: "课程导航" })).not.toBeInTheDocument();
    expect(screen.queryByRole("complementary", { name: "可视化镜头" })).not.toBeInTheDocument();

    expect(screen.getByRole("button", { name: "打开课程导航" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
    expect(screen.getByRole("button", { name: "打开可视化镜头" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
    expect(screen.getByRole("textbox", { name: /python code editor/i })).toHaveValue(`def gc_content(seq):
    gc = seq.count("G") + seq.count("C")
    return gc / len(seq)
`);
    expect(screen.getByText("运行输出")).toBeInTheDocument();
    expect(screen.getByText("等待运行。")).toBeInTheDocument();
  });

  it("opens the course and lens drawers from the side buttons", async () => {
    const user = userEvent.setup();
    mockBackend();

    render(<App />);

    await user.click(screen.getByRole("button", { name: "打开课程导航" }));

    expect(screen.getByRole("complementary", { name: "课程导航" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "关闭课程导航" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /第一段 Python 代码/i })).toHaveAttribute(
      "aria-current",
      "step",
    );

    await user.click(screen.getByRole("button", { name: "打开可视化镜头" }));

    const lens = screen.getByRole("complementary", { name: "可视化镜头" });
    const tablist = within(lens).getByRole("tablist", { name: "可视化镜头" });
    expect(within(tablist).getByRole("tab", { name: "语法结构" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByRole("button", { name: "关闭可视化镜头" })).toBeInTheDocument();
  });

  it("switches the visualization drawer to the scope lens", async () => {
    const user = userEvent.setup();
    const fetchSpy = mockBackend();

    render(<App />);

    await user.click(screen.getByRole("button", { name: "打开可视化镜头" }));

    const scopeTab = screen.getByRole("tab", { name: "作用域" });
    expect(scopeTab).not.toBeDisabled();

    await user.click(scopeTab);

    expect(scopeTab).toHaveAttribute("aria-selected", "true");
    const functionScope = await screen.findByRole("group", { name: "function gc_content" });
    expect(functionScope).toHaveTextContent("gc_content");
    expect(within(functionScope).getByText("seq")).toBeInTheDocument();
    expect(within(functionScope).getByText("parameter")).toBeInTheDocument();
    expect(within(functionScope).getByText("gc")).toBeInTheDocument();
    expect(within(functionScope).getByText("assignment")).toBeInTheDocument();
    expect(fetchSpy).toHaveBeenCalledWith("http://127.0.0.1:8765/api/visualizations/scope", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        source: `def gc_content(seq):
    gc = seq.count("G") + seq.count("C")
    return gc / len(seq)
`,
      }),
    });
  });

  it("highlights editor line numbers when selecting scope symbols", async () => {
    const user = userEvent.setup();
    mockBackend();
    const { container } = render(<App />);

    await user.click(screen.getByRole("button", { name: "打开可视化镜头" }));
    await user.click(screen.getByRole("tab", { name: "作用域" }));

    const seqSymbol = await screen.findByRole("button", { name: /seq parameter/ });
    await user.click(seqSymbol);

    expect(seqSymbol).toHaveAttribute("aria-pressed", "true");
    expect(container.querySelector('[data-line-number="1"]')).toHaveClass("line-number-highlighted");
    expect(container.querySelector('[data-code-line-number="1"]')).toHaveClass(
      "code-line-highlighted",
    );
    expect(container.querySelector('[data-line-number="2"]')).not.toHaveClass(
      "line-number-highlighted",
    );
    expect(container.querySelector('[data-code-line-number="2"]')).not.toHaveClass(
      "code-line-highlighted",
    );

    const gcSymbol = screen.getByRole("button", { name: /gc assignment/ });
    await user.click(gcSymbol);

    expect(gcSymbol).toHaveAttribute("aria-pressed", "true");
    expect(container.querySelector('[data-line-number="1"]')).not.toHaveClass(
      "line-number-highlighted",
    );
    expect(container.querySelector('[data-line-number="2"]')).toHaveClass("line-number-highlighted");
    expect(container.querySelector('[data-code-line-number="2"]')).toHaveClass(
      "code-line-highlighted",
    );
  });

  it("switches to the execution flow lens and highlights selected steps", async () => {
    const user = userEvent.setup();
    const fetchSpy = mockBackend();
    const { container } = render(<App />);

    await user.click(screen.getByRole("button", { name: "打开可视化镜头" }));

    const flowTab = screen.getByRole("tab", { name: "执行流" });
    expect(flowTab).not.toBeDisabled();

    await user.click(flowTab);

    expect(flowTab).toHaveAttribute("aria-selected", "true");
    const assignmentStep = await screen.findByRole("button", { name: /2 assignment assign gc/ });
    await user.click(assignmentStep);

    expect(assignmentStep).toHaveAttribute("aria-pressed", "true");
    expect(container.querySelector('[data-line-number="1"]')).not.toHaveClass(
      "line-number-highlighted",
    );
    expect(container.querySelector('[data-line-number="2"]')).toHaveClass("line-number-highlighted");
    expect(container.querySelector('[data-code-line-number="2"]')).toHaveClass(
      "code-line-highlighted",
    );

    const returnStep = screen.getByRole("button", { name: /3 return return gc/ });
    await user.hover(returnStep);

    expect(container.querySelector('[data-code-line-number="2"]')).not.toHaveClass(
      "code-line-highlighted",
    );
    expect(container.querySelector('[data-code-line-number="3"]')).toHaveClass(
      "code-line-highlighted",
    );

    await user.unhover(returnStep);

    expect(container.querySelector('[data-code-line-number="2"]')).toHaveClass(
      "code-line-highlighted",
    );
    expect(container.querySelector('[data-code-line-number="3"]')).not.toHaveClass(
      "code-line-highlighted",
    );
    expect(fetchSpy).toHaveBeenCalledWith(
      "http://127.0.0.1:8765/api/visualizations/execution-flow",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          source: `def gc_content(seq):
    gc = seq.count("G") + seq.count("C")
    return gc / len(seq)
`,
        }),
      },
    );
  });

  it("scrolls the editor to selected execution flow steps in long code", async () => {
    const user = userEvent.setup();
    mockBackend();
    const { container } = render(<App />);

    const longSource = Array.from({ length: 30 }, (_, index) => `line_${index} = ${index}`).join(
      "\n",
    );
    const editor = screen.getByRole("textbox", { name: /python code editor/i });
    Object.defineProperty(editor, "clientHeight", { value: 96, configurable: true });

    fireEvent.change(editor, { target: { value: longSource } });
    const lensToggle = container.querySelector(".drawer-toggle-right") as HTMLElement;
    expect(lensToggle).not.toBeNull();
    await user.click(lensToggle);

    const flowTab = container.querySelector("#lens-tab-flow") as HTMLElement;
    expect(flowTab).not.toBeNull();
    await user.click(flowTab);

    const targetStep = await screen.findByRole("button", { name: /2 assignment assign target/ });
    await user.click(targetStep);

    const lineGutter = container.querySelector(".line-gutter") as HTMLElement;
    const lineHighlights = container.querySelector(".code-line-highlights") as HTMLElement;

    expect(editor.scrollTop).toBeGreaterThan(300);
    expect(lineGutter.scrollTop).toBe(editor.scrollTop);
    expect(lineHighlights.scrollTop).toBe(editor.scrollTop);
  });

  it("restores the selected editor scroll after previewing execution flow steps", async () => {
    const user = userEvent.setup();
    mockBackend();
    const { container } = render(<App />);

    const longSource = Array.from({ length: 30 }, (_, index) => `line_${index} = ${index}`).join(
      "\n",
    );
    const editor = screen.getByRole("textbox", { name: /python code editor/i });
    Object.defineProperty(editor, "clientHeight", { value: 96, configurable: true });

    fireEvent.change(editor, { target: { value: longSource } });
    const lensToggle = container.querySelector(".drawer-toggle-right") as HTMLElement;
    expect(lensToggle).not.toBeNull();
    await user.click(lensToggle);

    const flowTab = container.querySelector("#lens-tab-flow") as HTMLElement;
    expect(flowTab).not.toBeNull();
    await user.click(flowTab);

    const firstStep = await screen.findByRole("button", { name: /1 assignment assign first/ });
    const targetStep = await screen.findByRole("button", { name: /2 assignment assign target/ });

    await user.click(firstStep);
    expect(editor.scrollTop).toBe(0);

    await user.hover(targetStep);
    expect(editor.scrollTop).toBeGreaterThan(300);

    await user.unhover(targetStep);
    expect(editor.scrollTop).toBe(0);
  });

  it("switches between Python and bioinformatics course sections", async () => {
    const user = userEvent.setup();
    mockBackend();

    render(<App />);

    await user.click(screen.getByRole("button", { name: "打开课程导航" }));

    const courseTabs = screen.getByRole("tablist", { name: "课程分区" });
    expect(within(courseTabs).getByRole("tab", { name: "Python 基础" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /第一段 Python 代码/i })).toBeInTheDocument();
    });

    await user.click(within(courseTabs).getByRole("tab", { name: "生物信息学" }));

    expect(within(courseTabs).getByRole("tab", { name: "生物信息学" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByRole("button", { name: /FASTA 序列入门/i })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /第一段 Python 代码/i })).not.toBeInTheDocument();
  });

  it("loads lesson details inside the course drawer without replacing the editor", async () => {
    const user = userEvent.setup();
    const fetchSpy = mockBackend();

    render(<App />);

    await user.click(screen.getByRole("button", { name: "打开课程导航" }));
    await user.click(screen.getByRole("tab", { name: "生物信息学" }));
    await user.click(screen.getByRole("button", { name: /FASTA 序列入门/i }));

    const detail = screen.getByRole("region", { name: "章节教程详情" });
    expect(detail).toHaveTextContent("FASTA 序列入门");
    await waitFor(() => {
      expect(detail).toHaveTextContent("把 DNA 序列先当作普通字符串处理。");
    });
    expect(
      within(detail).getByRole("heading", { level: 3, name: "FASTA 序列入门" }),
    ).toBeInTheDocument();
    expect(within(detail).getByRole("list")).toBeInTheDocument();
    expect(within(detail).getAllByRole("listitem")).toHaveLength(2);
    expect(detail).toHaveTextContent('sequence = "ATGCGTAA"');
    expect(detail).toHaveTextContent("GC 比例");
    expect(detail).toHaveTextContent("统计 motif");
    expect(screen.getByRole("button", { name: "返回章节列表" })).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: /python code editor/i })).toHaveValue(
      `def gc_content(seq):
    gc = seq.count("G") + seq.count("C")
    return gc / len(seq)
`,
    );
    expect(screen.queryByText("已打开课程页面：FASTA 序列入门")).not.toBeInTheDocument();
    expect(fetchSpy).toHaveBeenCalledWith(
      "http://127.0.0.1:8765/api/courses/bioinformatics-basics/lessons/001-fasta-intro",
    );

    await user.click(screen.getByRole("button", { name: "返回章节列表" }));

    expect(screen.getByRole("button", { name: /FASTA 序列入门/i })).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "章节教程详情" })).not.toBeInTheDocument();
  });

  it("shows lesson exercise progress and per-task status", async () => {
    const user = userEvent.setup();
    mockBackend();
    render(<App />);

    await user.click(screen.getByRole("button", { name: "打开课程导航" }));
    await user.click(screen.getByRole("tab", { name: "生物信息学" }));
    await user.click(screen.getByRole("button", { name: /FASTA 序列入门/i }));

    const detail = await screen.findByRole("region", { name: "章节教程详情" });
    expect(within(detail).getByLabelText("练习进度")).toHaveTextContent("0 / 1");
    expect(within(detail).getByText("未通过")).toBeInTheDocument();
  });

  it("refreshes lesson exercise progress after a successful check", async () => {
    const user = userEvent.setup();
    const fetchSpy = mockBackend();
    render(<App />);

    await user.click(screen.getByRole("button", { name: "打开课程导航" }));
    await user.click(screen.getByRole("tab", { name: "生物信息学" }));
    await user.click(screen.getByRole("button", { name: /FASTA 序列入门/i }));
    await user.click(await screen.findByRole("button", { name: "载入练习" }));
    await user.click(screen.getByRole("button", { name: "检查练习" }));

    expect(await screen.findByText("已通过")).toBeInTheDocument();
    expect(screen.getByLabelText("练习进度")).toHaveTextContent("1 / 1");
    expect(
      fetchSpy.mock.calls.filter(([url]) => url.toString().includes("/lesson-status")),
    ).toHaveLength(2);
  });

  it("refreshes lesson exercise progress after a failed check", async () => {
    const user = userEvent.setup();
    const fetchSpy = mockBackend({
      exerciseCheckResponse: {
        passed: false,
        summary: "还有 1 项需要调整。",
        results: [],
      },
    });
    render(<App />);

    await user.click(screen.getByRole("button", { name: "打开课程导航" }));
    await user.click(screen.getByRole("tab", { name: "生物信息学" }));
    await user.click(screen.getByRole("button", { name: /FASTA 序列入门/i }));
    await user.click(await screen.findByRole("button", { name: "载入练习" }));
    await user.click(screen.getByRole("button", { name: "检查练习" }));

    expect(await screen.findByText("还有 1 项需要调整。")).toBeInTheDocument();
    await waitFor(() => {
      expect(
        fetchSpy.mock.calls.filter(([url]) => url.toString().includes("/lesson-status")),
      ).toHaveLength(2);
    });
  });

  it("keeps lesson content usable when exercise status fails", async () => {
    const user = userEvent.setup();
    mockBackend({ lessonExerciseStatusError: true });
    render(<App />);

    await user.click(screen.getByRole("button", { name: "打开课程导航" }));
    await user.click(screen.getByRole("tab", { name: "生物信息学" }));
    await user.click(screen.getByRole("button", { name: /FASTA 序列入门/i }));

    expect(await screen.findByText("练习进度暂时无法读取。")).toBeInTheDocument();
    expect(screen.queryByText("未通过")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "载入练习" }));
    await user.click(screen.getByRole("button", { name: "检查练习" }));
    const feedback = await screen.findByRole("region", { name: "练习反馈" });
    expect(feedback).toHaveTextContent("练习检查通过。");

    expect(await screen.findByRole("button", { name: "继续复习" })).toBeEnabled();
  });

  it("keeps lesson status loading and results isolated across out-of-order requests", async () => {
    const user = userEvent.setup();
    const pythonStatus = createDeferred<Response>();
    const firstBioStatus = createDeferred<Response>();
    const latestBioStatus = createDeferred<Response>();
    let bioRequestCount = 0;

    mockBackend({
      lessonExerciseStatusHandler: (url) => {
        const courseId = new URL(url).searchParams.get("course_id");
        if (courseId === "python-basics") {
          return pythonStatus.promise;
        }

        bioRequestCount += 1;
        return bioRequestCount === 1 ? firstBioStatus.promise : latestBioStatus.promise;
      },
    });
    render(<App />);

    await user.click(screen.getByRole("button", { name: "打开课程导航" }));
    await user.click(screen.getByRole("tab", { name: "生物信息学" }));
    await user.click(screen.getByRole("button", { name: /FASTA 序列入门/i }));
    expect(await screen.findByText("正在读取练习进度。")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "返回章节列表" }));
    await user.click(screen.getByRole("tab", { name: "Python 基础" }));
    await user.click(screen.getByRole("button", { name: /第一段 Python 代码/i }));
    expect(await screen.findByText("正在读取练习进度。")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "返回章节列表" }));
    await user.click(screen.getByRole("tab", { name: "生物信息学" }));
    await user.click(screen.getByRole("button", { name: /FASTA 序列入门/i }));
    expect(await screen.findByText("正在读取练习进度。")).toBeInTheDocument();

    await act(async () => {
      pythonStatus.resolve(await jsonResponse({ detail: "Unavailable" }, 503));
      await pythonStatus.promise;
    });
    await waitFor(() => {
      expect(screen.getByText("正在读取练习进度。")).toBeInTheDocument();
      expect(screen.queryByText("练习进度暂时无法读取。")).not.toBeInTheDocument();
    });

    await act(async () => {
      latestBioStatus.resolve(
        await jsonResponse({
          course_id: "bioinformatics-basics",
          lesson_id: "001-fasta-intro",
          passed_tasks: 1,
          total_tasks: 1,
          all_tasks_passed: true,
          tasks: [{ task_id: "count-motif", passed: true }],
        }),
      );
      await latestBioStatus.promise;
    });
    expect(await screen.findByLabelText("练习进度")).toHaveTextContent("1 / 1");
    expect(screen.getByText("已通过")).toBeInTheDocument();

    await act(async () => {
      firstBioStatus.resolve(await jsonResponse({ detail: "Unavailable" }, 503));
      await firstBioStatus.promise;
    });
    await waitFor(() => {
      expect(screen.getByLabelText("练习进度")).toHaveTextContent("1 / 1");
      expect(screen.getByText("已通过")).toBeInTheDocument();
      expect(screen.queryByText("练习进度暂时无法读取。")).not.toBeInTheDocument();
    });
  });

  it("shows saved learning progress in the course drawer", async () => {
    const user = userEvent.setup();
    mockBackend({
      progressItems: [
        {
          course_id: "python-basics",
          lesson_id: "001-getting-started",
          status: "completed",
          updated_at: "2026-07-08 09:30:00",
        },
      ],
    });

    render(<App />);

    await user.click(screen.getByRole("button", { name: "打开课程导航" }));

    const lessonButton = await screen.findByRole("button", {
      name: /第一段 Python 代码/i,
    });
    expect(lessonButton).toHaveTextContent("已完成");
  });

  it("marks an opened lesson as in progress and then completed", async () => {
    const user = userEvent.setup();
    const fetchSpy = mockBackend({ progressItems: [] });

    render(<App />);

    await user.click(screen.getByRole("button", { name: "打开课程导航" }));
    await user.click(
      await screen.findByRole("button", { name: /第一段 Python 代码/i }),
    );

    await waitFor(() => {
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
    });

    await user.click(await screen.findByRole("button", { name: "标记完成" }));

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        "http://127.0.0.1:8765/api/progress/python-basics/001-getting-started",
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ status: "completed" }),
        },
      );
    });
  });

  it("moves a loaded exercise into a clean editor context when entering the next lesson", async () => {
    const user = userEvent.setup();
    mockBackend({
      progressItems: [
        {
          course_id: "python-basics",
          lesson_id: "001-getting-started",
          status: "completed",
          updated_at: "2026-07-16 10:00:00",
        },
      ],
      lessonExerciseStatus: {
        course_id: "python-basics",
        lesson_id: "001-getting-started",
        passed_tasks: 0,
        total_tasks: 2,
        all_tasks_passed: false,
        tasks: [
          { task_id: "change-greeting", passed: false },
          { task_id: "run-note", passed: false },
        ],
      },
    });
    render(<App />);

    await user.click(screen.getByRole("button", { name: "打开课程导航" }));
    await user.click(await screen.findByRole("button", { name: /第一段 Python 代码/i }));

    const completion = await screen.findByRole("region", { name: "章节完成" });
    expect(completion).toHaveTextContent("本课完成");
    expect(completion).toHaveTextContent("练习 0 / 2");

    await user.click(within(screen.getByRole("region", { name: "章节教程详情" })).getAllByRole(
      "button",
      { name: "载入练习" },
    )[0]);
    const editor = screen.getByRole("textbox", { name: /python code editor/i });
    expect(editor).toHaveValue(
      pythonLessonDetailResponses["001-getting-started"].tasks[0].starter_code,
    );
    expect(screen.getByRole("region", { name: "练习反馈" })).toBeInTheDocument();

    await user.click(within(completion).getByRole("button", { name: "进入下一课" }));
    expect(
      await screen.findByRole("heading", { level: 2, name: "变量、字符串和数字" }),
    ).toBeInTheDocument();
    expect(editor).toHaveValue("");
    expect(screen.getByText("002-variables.py")).toBeInTheDocument();
    expect(screen.getByTestId("editor-source-kind")).toHaveTextContent("本课草稿");
    expect(screen.queryByRole("region", { name: "练习反馈" })).not.toBeInTheDocument();
    expect(screen.getByText("等待运行。")).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "章节完成" })).not.toBeInTheDocument();
    expect(await screen.findByLabelText("练习进度")).toHaveTextContent("0 / 0");
  });

  it("keeps a newer completion refresh when the initial progress request resolves last", async () => {
    const user = userEvent.setup();
    const initialProgress = createDeferred<Response>();
    const refreshedProgress = createDeferred<Response>();
    let progressRequestCount = 0;
    mockBackend({
      learningProgressHandler: () => {
        progressRequestCount += 1;
        return progressRequestCount === 1 ? initialProgress.promise : refreshedProgress.promise;
      },
    });
    render(<App />);

    await user.click(screen.getByRole("button", { name: "打开课程导航" }));
    await user.click(screen.getByRole("tab", { name: "生物信息学" }));
    await user.click(screen.getByRole("button", { name: /FASTA 序列入门/i }));
    await user.click(await screen.findByRole("button", { name: "载入练习" }));
    await user.click(screen.getByRole("button", { name: "检查练习" }));

    await waitFor(() => expect(progressRequestCount).toBe(2));
    await act(async () => {
      refreshedProgress.resolve(
        await jsonResponse({
          items: [
            {
              course_id: "bioinformatics-basics",
              lesson_id: "001-fasta-intro",
              status: "completed",
              updated_at: "2026-07-16 10:00:00",
            },
          ],
        }),
      );
      await refreshedProgress.promise;
    });
    expect(await screen.findByRole("region", { name: "章节完成" })).toBeInTheDocument();

    await act(async () => {
      initialProgress.resolve(
        await jsonResponse({
          items: [
            {
              course_id: "bioinformatics-basics",
              lesson_id: "001-fasta-intro",
              status: "in_progress",
              updated_at: "2026-07-16 09:00:00",
            },
          ],
        }),
      );
      await initialProgress.promise;
      await Promise.resolve();
    });

    expect(screen.getByRole("region", { name: "章节完成" })).toBeInTheDocument();
  });

  it("keeps an authoritative manual completion when an older progress request resolves last", async () => {
    const user = userEvent.setup();
    const initialProgress = createDeferred<Response>();
    mockBackend({ learningProgressHandler: () => initialProgress.promise });
    render(<App />);

    await user.click(screen.getByRole("button", { name: "打开课程导航" }));
    await user.click(await screen.findByRole("button", { name: /第一段 Python 代码/i }));
    await user.click(await screen.findByRole("button", { name: "开始学习" }));
    await user.click(await screen.findByRole("button", { name: "标记完成" }));
    expect(await screen.findByRole("region", { name: "章节完成" })).toBeInTheDocument();

    await act(async () => {
      initialProgress.resolve(
        await jsonResponse({
          items: [
            {
              course_id: "python-basics",
              lesson_id: "001-getting-started",
              status: "in_progress",
              updated_at: "2026-07-16 09:00:00",
            },
          ],
        }),
      );
      await initialProgress.promise;
      await Promise.resolve();
    });

    expect(screen.getByRole("region", { name: "章节完成" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "继续复习" })).toBeEnabled();
  });

  it("shows path completion instead of a next button on the final lesson", async () => {
    const user = userEvent.setup();
    mockBackend({
      progressItems: [
        {
          course_id: "python-basics",
          lesson_id: "002-variables",
          status: "completed",
          updated_at: "2026-07-16 10:00:00",
        },
      ],
      lessonExerciseStatus: {
        course_id: "python-basics",
        lesson_id: "002-variables",
        passed_tasks: 0,
        total_tasks: 0,
        all_tasks_passed: false,
        tasks: [],
      },
    });
    render(<App />);

    await user.click(screen.getByRole("button", { name: "打开课程导航" }));
    await user.click(screen.getByRole("button", { name: /变量、字符串和数字/i }));

    const completion = await screen.findByRole("region", { name: "章节完成" });
    expect(completion).toHaveTextContent("Python 基础路径已完成");
    expect(
      within(completion).queryByRole("button", { name: "进入下一课" }),
    ).not.toBeInTheDocument();
  });

  it("shows completion after the final exercise passes without closing the lesson", async () => {
    const user = userEvent.setup();
    mockBackend({
      progressItems: [
        {
          course_id: "bioinformatics-basics",
          lesson_id: "001-fasta-intro",
          status: "in_progress",
          updated_at: "2026-07-16 09:00:00",
        },
      ],
    });
    render(<App />);

    await user.click(screen.getByRole("button", { name: "打开课程导航" }));
    await user.click(screen.getByRole("tab", { name: "生物信息学" }));
    await user.click(screen.getByRole("button", { name: /FASTA 序列入门/i }));
    await user.click(await screen.findByRole("button", { name: "载入练习" }));
    await user.click(screen.getByRole("button", { name: "检查练习" }));

    const completion = await screen.findByRole("region", { name: "章节完成" });
    expect(completion).toHaveTextContent("本课完成");
    expect(completion).toHaveTextContent("练习 1 / 1");
  });

  it("loads examples and tasks into the editor only after explicit commands", async () => {
    const user = userEvent.setup();
    mockBackend();

    render(<App />);

    await user.click(screen.getByRole("button", { name: "打开课程导航" }));
    await user.click(screen.getByRole("tab", { name: "生物信息学" }));
    await user.click(screen.getByRole("button", { name: /FASTA 序列入门/i }));

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "载入示例" })).toBeInTheDocument();
    });

    const editor = screen.getByRole("textbox", { name: /python code editor/i });
    expect(editor).toHaveValue(`def gc_content(seq):
    gc = seq.count("G") + seq.count("C")
    return gc / len(seq)
`);

    await user.click(screen.getByRole("button", { name: "载入示例" }));

    expect(editor).toHaveValue(lessonDetailResponse.examples[0].source);
    expect(screen.getByText("gc-ratio.py")).toBeInTheDocument();
    expect(screen.getByTestId("editor-source-kind")).toHaveTextContent("示例");
    expect(screen.getByText("等待运行。")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "载入练习" }));

    expect(editor).toHaveValue(lessonDetailResponse.tasks[0].starter_code);
    expect(screen.getByText("count-motif.py")).toBeInTheDocument();
    expect(screen.getByTestId("editor-source-kind")).toHaveTextContent("练习");
  });

  it("restores a saved draft when loading its exercise", async () => {
    const user = userEvent.setup();
    mockBackend({
      draftSources: {
        "bioinformatics-basics/001-fasta-intro/count-motif":
          'sequence = "saved draft"\nprint(sequence)\n',
      },
    });
    render(<App />);

    await user.click(screen.getByRole("button", { name: "打开课程导航" }));
    await user.click(screen.getByRole("tab", { name: "生物信息学" }));
    await user.click(screen.getByRole("button", { name: /FASTA 序列入门/i }));
    await user.click(await screen.findByRole("button", { name: "载入练习" }));

    expect(screen.getByRole("textbox", { name: /python code editor/i })).toHaveValue(
      'sequence = "saved draft"\nprint(sequence)\n',
    );
  });

  it("does not let an older task draft replace the newly selected task", async () => {
    const user = userEvent.setup();
    const firstDraft = createDeferred<Response>();
    const secondDraft = createDeferred<Response>();
    mockBackend({
      exerciseDraftHandler: (url) =>
        url.includes("task_id=change-greeting") ? firstDraft.promise : secondDraft.promise,
    });
    render(<App />);

    await user.click(screen.getByRole("button", { name: "打开课程导航" }));
    await user.click(screen.getByRole("button", { name: /第一段 Python 代码/i }));

    const firstTask = (await screen.findByText("保留样本名")).closest(".lesson-detail-card");
    const secondTask = screen.getByText("生成运行记录").closest(".lesson-detail-card");
    expect(firstTask).not.toBeNull();
    expect(secondTask).not.toBeNull();
    await user.click(within(firstTask as HTMLElement).getByRole("button", { name: "载入练习" }));
    await user.click(within(secondTask as HTMLElement).getByRole("button", { name: "载入练习" }));

    await act(async () => {
      secondDraft.resolve(
        await jsonResponse({
          course_id: "python-basics",
          lesson_id: "001-getting-started",
          task_id: "run-note",
          source: "print('second task draft')\n",
          updated_at: "2026-07-20 10:01:00",
        }),
      );
      await secondDraft.promise;
    });
    expect(screen.getByRole("textbox", { name: /python code editor/i })).toHaveValue(
      "print('second task draft')\n",
    );

    await act(async () => {
      firstDraft.resolve(
        await jsonResponse({
          course_id: "python-basics",
          lesson_id: "001-getting-started",
          task_id: "change-greeting",
          source: "print('first task draft')\n",
          updated_at: "2026-07-20 10:00:00",
        }),
      );
      await firstDraft.promise;
      await Promise.resolve();
    });
    expect(screen.getByRole("textbox", { name: /python code editor/i })).toHaveValue(
      "print('second task draft')\n",
    );
  });

  it("automatically saves edits under the active task identity", async () => {
    const user = userEvent.setup();
    const fetchSpy = mockBackend();
    render(<App />);

    await user.click(screen.getByRole("button", { name: "打开课程导航" }));
    await user.click(screen.getByRole("tab", { name: "生物信息学" }));
    await user.click(screen.getByRole("button", { name: /FASTA 序列入门/i }));
    await user.click(await screen.findByRole("button", { name: "载入练习" }));

    const editor = screen.getByRole("textbox", { name: /python code editor/i });
    fireEvent.change(editor, { target: { value: "print('draft')\n" } });

    await waitFor(
      () => {
        expect(fetchSpy).toHaveBeenCalledWith("http://127.0.0.1:8765/api/exercises/draft", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            course_id: "bioinformatics-basics",
            lesson_id: "001-fasta-intro",
            task_id: "count-motif",
            source: "print('draft')\n",
          }),
        });
      },
      { timeout: 2000 },
    );
  });

  it("deletes the saved draft and restores starter code", async () => {
    const user = userEvent.setup();
    const fetchSpy = mockBackend({
      draftSources: {
        "bioinformatics-basics/001-fasta-intro/count-motif": "print('saved draft')\n",
      },
    });
    render(<App />);

    await user.click(screen.getByRole("button", { name: "打开课程导航" }));
    await user.click(screen.getByRole("tab", { name: "生物信息学" }));
    await user.click(screen.getByRole("button", { name: /FASTA 序列入门/i }));
    await user.click(await screen.findByRole("button", { name: "载入练习" }));
    await user.click(screen.getByRole("button", { name: "恢复起始代码" }));

    expect(screen.getByRole("textbox", { name: /python code editor/i })).toHaveValue(
      lessonDetailResponse.tasks[0].starter_code,
    );
    expect(fetchSpy).toHaveBeenCalledWith(
      "http://127.0.0.1:8765/api/exercises/draft?course_id=bioinformatics-basics&lesson_id=001-fasta-intro&task_id=count-motif",
      { method: "DELETE" },
    );
  });

  it("runs and analyzes the loaded exercise source", async () => {
    const user = userEvent.setup();
    const fetchSpy = mockBackend((source) => ({
      status: "ok",
      stdout: source.includes('motif = "ATG"') ? "2\n" : "unexpected source\n",
      stderr: "",
      error: null,
    }));

    render(<App />);

    await user.click(screen.getByRole("button", { name: "打开课程导航" }));
    await user.click(screen.getByRole("tab", { name: "生物信息学" }));
    await user.click(screen.getByRole("button", { name: /FASTA 序列入门/i }));

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "载入练习" })).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: "载入练习" }));
    await user.click(screen.getByRole("button", { name: "运行" }));

    await waitFor(() => {
      const outputPanel = screen.getByText("运行输出").closest(".output-panel");
      expect(outputPanel).not.toBeNull();
      expect(within(outputPanel as HTMLElement).getByText("2")).toBeInTheDocument();
    });

    expect(fetchSpy).toHaveBeenCalledWith("http://127.0.0.1:8765/api/python/run", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        lesson_id: "count-motif",
        source: lessonDetailResponse.tasks[0].starter_code,
      }),
    });

    await user.click(screen.getByRole("button", { name: "分析结构" }));

    await waitFor(() => {
      expect(screen.getByRole("tree", { name: "语法结构树" })).toBeInTheDocument();
    });
    expect(fetchSpy).toHaveBeenCalledWith(
      "http://127.0.0.1:8765/api/visualizations/syntax-structure",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ source: lessonDetailResponse.tasks[0].starter_code }),
      },
    );
  });

  it("checks a loaded exercise and shows feedback", async () => {
    const user = userEvent.setup();
    const fetchSpy = mockBackend({
      exerciseCheckResponse: {
        passed: true,
        summary: "练习检查通过。",
        results: [
          {
            id: "prints-motif-count",
            title: "输出 motif 次数",
            passed: true,
            message: "通过",
          },
        ],
      },
    });

    render(<App />);

    await user.click(screen.getByRole("button", { name: "打开课程导航" }));
    await user.click(screen.getByRole("tab", { name: "生物信息学" }));
    await user.click(screen.getByRole("button", { name: /FASTA 序列入门/i }));
    await user.click(await screen.findByRole("button", { name: "载入练习" }));
    await user.click(screen.getByRole("button", { name: "检查练习" }));

    const feedback = await screen.findByRole("region", { name: "练习反馈" });
    expect(feedback).toHaveTextContent("练习检查通过。");
    expect(feedback).toHaveTextContent("输出 motif 次数");
    expect(feedback).toHaveTextContent("通过");
    expect(fetchSpy).toHaveBeenCalledWith("http://127.0.0.1:8765/api/exercises/check", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        course_id: "bioinformatics-basics",
        lesson_id: "001-fasta-intro",
        task_id: "count-motif",
        source: lessonDetailResponse.tasks[0].starter_code,
      }),
    });
  });

  it("clears exercise feedback after editing the checked source", async () => {
    const user = userEvent.setup();
    mockBackend({
      exerciseCheckResponse: {
        passed: false,
        summary: "还有 1 项需要调整。",
        results: [
          {
            id: "prints-motif-count",
            title: "输出 motif 次数",
            passed: false,
            message: "确认代码仍然统计 ATG 出现的次数。",
          },
        ],
      },
    });

    render(<App />);

    await user.click(screen.getByRole("button", { name: "打开课程导航" }));
    await user.click(screen.getByRole("tab", { name: "生物信息学" }));
    await user.click(screen.getByRole("button", { name: /FASTA 序列入门/i }));
    await user.click(await screen.findByRole("button", { name: "载入练习" }));
    await user.click(screen.getByRole("button", { name: "检查练习" }));

    expect(await screen.findByText("还有 1 项需要调整。")).toBeInTheDocument();

    await user.type(screen.getByRole("textbox", { name: /python code editor/i }), "\nprint('again')");

    expect(screen.queryByText("还有 1 项需要调整。")).not.toBeInTheDocument();
    expect(screen.getByText("待检查")).toBeInTheDocument();
  });

  it("highlights editor line numbers when selecting syntax structure nodes", async () => {
    const user = userEvent.setup();
    mockBackend();
    const { container } = render(<App />);

    await user.click(screen.getByRole("button", { name: "分析结构" }));

    const assignmentNode = (await screen.findByText("assignment")).closest(".syntax-node");
    expect(assignmentNode).not.toBeNull();
    await user.click(assignmentNode as HTMLElement);

    expect(assignmentNode).toHaveAttribute("aria-selected", "true");
    expect(container.querySelector('[data-line-number="1"]')).toHaveClass("line-number-highlighted");
    expect(container.querySelector('[data-code-line-number="1"]')).toHaveClass(
      "code-line-highlighted",
    );
    expect(container.querySelector('[data-line-number="2"]')).not.toHaveClass(
      "line-number-highlighted",
    );
    expect(container.querySelector('[data-code-line-number="2"]')).not.toHaveClass(
      "code-line-highlighted",
    );
  });

  it("keeps only the editor and output modules in the main workbench", () => {
    vi.spyOn(globalThis, "fetch").mockReturnValue(new Promise(() => {}));

    render(<App />);

    expect(screen.queryByRole("region", { name: "当前课程页面" })).not.toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: /python code editor/i })).toBeInTheDocument();
    expect(screen.getByText("运行输出")).toBeInTheDocument();
  });

  it("docks the editor to the right when the course drawer is open", async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, "fetch").mockReturnValue(new Promise(() => {}));

    render(<App />);

    await user.click(screen.getByRole("button", { name: "打开课程导航" }));

    expect(screen.getByRole("region", { name: "Python 学习工作台" })).toHaveClass(
      "course-open",
    );
    expect(screen.getByRole("region", { name: "代码工作区" })).toHaveClass("docked-course");
  });

  it("closes an open drawer when clicking the outside overlay", async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, "fetch").mockReturnValue(new Promise(() => {}));

    render(<App />);

    await user.click(screen.getByRole("button", { name: "打开课程导航" }));
    expect(screen.getByRole("complementary", { name: "课程导航" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "点击外部关闭抽屉" }));

    expect(screen.queryByRole("complementary", { name: "课程导航" })).not.toBeInTheDocument();
  });

  it("updates the output panel when running the current code", async () => {
    const user = userEvent.setup();
    const fetchSpy = mockBackend({ status: "ok", stdout: "hello from backend\n", stderr: "", error: null });

    render(<App />);

    await user.click(screen.getByRole("button", { name: "运行" }));

    await waitFor(() => {
      expect(screen.getByText("已完成")).toBeInTheDocument();
      expect(screen.getByText("hello from backend")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "重新运行" })).toBeInTheDocument();
    });
    expect(fetchSpy).toHaveBeenCalledWith("http://127.0.0.1:8765/api/python/run", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        lesson_id: "001-getting-started",
        source: `def gc_content(seq):
    gc = seq.count("G") + seq.count("C")
    return gc / len(seq)
`,
      }),
    });
  });

  it("keeps run history collapsed until the user opens it", async () => {
    const user = userEvent.setup();
    mockBackend({
      runHistoryItems: [
        {
          id: 1,
          lesson_id: "001-getting-started",
          status: "ok",
          source: "print('saved')",
          stdout: "saved\n",
          stderr: "",
          error_type: null,
          error_message: null,
          created_at: "2026-07-09 08:00:00",
        },
      ],
    });

    render(<App />);

    const toggle = await screen.findByRole("button", { name: /最近运行/ });
    const runConsole = toggle.closest(".run-console");
    const historyRegion = screen.getByRole("region", { name: "最近运行" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(toggle).toHaveClass("run-history-side-tab");
    expect(runConsole).toHaveClass("history-collapsed");
    expect(historyRegion).toHaveClass("collapsed");
    expect(screen.queryByText("saved")).not.toBeInTheDocument();

    await user.click(toggle);

    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(within(historyRegion).getByText("saved")).toBeInTheDocument();

    await user.click(toggle);

    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByText("saved")).not.toBeInTheDocument();
  });

  it("refreshes run history after running code without opening it", async () => {
    const user = userEvent.setup();
    const fetchSpy = mockBackend({
      runHistoryItems: [
        {
          id: 3,
          lesson_id: "001-getting-started",
          status: "ok",
          source: "print('after run')",
          stdout: "after run\n",
          stderr: "",
          error_type: null,
          error_message: null,
          created_at: "2026-07-09 08:02:00",
        },
      ],
    });

    render(<App />);

    const toggle = await screen.findByRole("button", { name: /最近运行/ });
    await user.click(screen.getByRole("button", { name: "运行" }));

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        "http://127.0.0.1:8765/api/python/run-history?lesson_id=001-getting-started&limit=5",
      );
    });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByText("after run")).not.toBeInTheDocument();
  });

  it("loads a run history source into the editor without running it", async () => {
    const user = userEvent.setup();
    mockBackend({
      runHistoryItems: [
        {
          id: 2,
          lesson_id: "001-getting-started",
          status: "error",
          source: "print('from history')",
          stdout: "",
          stderr: "",
          error_type: "RuntimeError",
          error_message: "bad",
          created_at: "2026-07-09 08:01:00",
        },
      ],
    });

    render(<App />);

    await user.click(await screen.findByRole("button", { name: /最近运行/ }));
    await user.click(await screen.findByRole("button", { name: /载回.*bad/ }));

    expect(screen.getByDisplayValue("print('from history')")).toBeInTheDocument();
    expect(screen.getByText("等待运行。")).toBeInTheDocument();
  });

  it("shows backend run errors and empty-source results in the output panel", async () => {
    const user = userEvent.setup();
    mockBackend((source) =>
      source.trim().length === 0
        ? {
            status: "empty",
            stdout: "",
            stderr: "",
            error: { type: "EmptySource", message: "没有可运行的代码。" },
          }
        : {
            status: "error",
            stdout: "",
            stderr: "Traceback...\nValueError: bad data\n",
            error: { type: "RuntimeError", message: "Python 代码运行失败。" },
          },
    );

    render(<App />);

    const editor = screen.getByRole("textbox", { name: /python code editor/i });
    await user.clear(editor);
    await user.click(screen.getByRole("button", { name: "运行" }));

    await waitFor(() => {
      expect(screen.getByText("没有可运行的代码。")).toBeInTheDocument();
    });

    await user.type(editor, "raise ValueError('bad data')");
    await user.click(screen.getByRole("button", { name: "运行" }));

    await waitFor(() => {
      expect(screen.getByText(/ValueError: bad data/)).toBeInTheDocument();
    });
  });
});
