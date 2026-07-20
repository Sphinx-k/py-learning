import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  checkExercise,
  deleteExerciseDraft,
  fetchCourseCatalog,
  fetchExerciseDraft,
  fetchExerciseCheckHistory,
  fetchLearningProgress,
  fetchLessonDetail,
  fetchLessonExerciseStatus,
  fetchRunHistory,
  runPythonCode,
  saveExerciseDraft,
  updateLessonProgress,
} from "../../shared/api/client";
import type {
  CourseSection,
  ExerciseCheckHistoryItem,
  ExerciseCheckResponse,
  LearningProgressItem,
  LearningProgressStatus,
  LessonDetailResponse,
  LessonExerciseStatusResponse,
  PythonRunResponse,
  RunHistoryItem,
  SourceSpan,
} from "../../shared/api/types";
import { FlowPanel } from "../visualization/FlowPanel";
import { ScopePanel } from "../visualization/ScopePanel";
import { SyntaxStructurePanel } from "../visualization/SyntaxStructurePanel";
import "./Workbench.css";

type RunState = "idle" | "running" | "done" | "error";
type EditorSourceKind = "initial" | "lesson" | "example" | "task" | "history";
type LensView = "syntax" | "scope" | "flow";
type ExerciseCheckState = "idle" | "checking" | "passed" | "failed" | "error";

const editorSourceKindLabels: Record<EditorSourceKind, string> = {
  initial: "初始代码",
  lesson: "本课草稿",
  example: "示例",
  task: "练习",
  history: "历史",
};

const exerciseCheckStateLabels: Record<ExerciseCheckState, string> = {
  idle: "未检查",
  checking: "检查中",
  passed: "通过",
  failed: "需要调整",
  error: "检查失败",
};

interface LocalLessonPage {
  id: string;
  title: string;
  meta: string;
  status: string;
  summary: string;
}

interface LocalCourseTrack {
  id: string;
  label: string;
  title: string;
  summary: string;
  progress_label: string;
  lessons: LocalLessonPage[];
}

interface ActiveTaskContext {
  courseId: string;
  lessonId: string;
  taskId: string;
}

interface PendingDraftSave {
  context: ActiveTaskContext;
  source: string;
  timeoutId: number;
}

const draftSaveDelayMs = 500;

const initialEditorSource = `def gc_content(seq):
    gc = seq.count("G") + seq.count("C")
    return gc / len(seq)
`;

const fallbackCourseTracks: LocalCourseTrack[] = [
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
        summary: "用一个 GC content 函数观察函数、变量、返回值和表达式结构。",
      },
      {
        id: "functions",
        title: "函数与返回值",
        meta: "下一节 · 12 分钟",
        status: "准备中",
        summary: "把参数、返回值和字符串格式化组合成可复用的小函数。",
      },
      {
        id: "sequences",
        title: "序列与循环",
        meta: "基础练习 · 15 分钟",
        status: "稍后",
        summary: "用循环逐个检查字符，为后续处理真实序列数据做准备。",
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
      {
        id: "quality-scores",
        title: "测序质量初识",
        meta: "FASTQ 前置 · 14 分钟",
        status: "准备中",
        summary: "用列表保存质量分数，练习平均值和阈值判断。",
      },
      {
        id: "motif-count",
        title: "Motif 计数练习",
        meta: "字符串搜索 · 16 分钟",
        status: "稍后",
        summary: "把短 motif 当作模式，在序列中统计它出现的次数。",
      },
    ],
  },
];

const fallbackCourseSections: CourseSection[] = fallbackCourseTracks;
const initialTrack = fallbackCourseSections[0];
const initialLesson = initialTrack.lessons[0];

function lessonDetailKey(courseId: string, lessonId: string) {
  return `${courseId}/${lessonId}`;
}

function exerciseDraftKey(context: ActiveTaskContext) {
  return `${context.courseId}/${context.lessonId}/${context.taskId}`;
}

function progressKey(courseId: string, lessonId: string) {
  return `${courseId}/${lessonId}`;
}

function formatRunOutput(result: PythonRunResponse) {
  const parts = [result.stdout, result.stderr, result.error?.message].filter(Boolean);
  return parts.join("\n").trimEnd() || "运行完成，没有输出。";
}

function formatRunHistoryStatus(status: RunHistoryItem["status"]) {
  if (status === "ok") {
    return "成功";
  }

  if (status === "timeout") {
    return "超时";
  }

  if (status === "empty") {
    return "空代码";
  }

  return "报错";
}

function summarizeRunHistoryItem(item: RunHistoryItem) {
  const text = item.error_message || item.stdout || item.stderr || item.source || "没有输出";
  const firstLine = text.split("\n").find((line) => line.trim().length > 0)?.trim() ?? "没有输出";

  return firstLine.length > 72 ? `${firstLine.slice(0, 69)}...` : firstLine;
}

function formatRunHistoryTime(createdAt: string) {
  const timePart = createdAt.includes(" ") ? createdAt.split(" ")[1] : createdAt.split("T")[1];

  return timePart?.slice(0, 5) || createdAt;
}

function renderMarkdown(markdown: string) {
  const blocks: ReactNode[] = [];
  const lines = markdown.split("\n");
  let paragraph: string[] = [];
  let listItems: string[] = [];
  let code: string[] = [];
  let inCode = false;
  let blockIndex = 0;

  function flushParagraph() {
    if (paragraph.length === 0) {
      return;
    }

    blocks.push(<p key={`p-${blockIndex++}`}>{paragraph.join(" ")}</p>);
    paragraph = [];
  }

  function flushList() {
    if (listItems.length === 0) {
      return;
    }

    blocks.push(
      <ul key={`list-${blockIndex++}`}>
        {listItems.map((item, itemIndex) => (
          <li key={itemIndex}>{item}</li>
        ))}
      </ul>,
    );
    listItems = [];
  }

  function flushCode() {
    blocks.push(
      <pre className="lesson-code-block" key={`code-${blockIndex++}`}>
        {code.join("\n").trimEnd()}
      </pre>,
    );
    code = [];
  }

  for (const line of lines) {
    if (line.startsWith("```")) {
      if (inCode) {
        flushCode();
        inCode = false;
      } else {
        flushParagraph();
        flushList();
        inCode = true;
      }
      continue;
    }

    if (inCode) {
      code.push(line);
      continue;
    }

    const trimmed = line.trim();
    if (trimmed.length === 0) {
      flushParagraph();
      flushList();
      continue;
    }

    if (trimmed.startsWith("# ")) {
      flushParagraph();
      flushList();
      blocks.push(<h3 key={`h-${blockIndex++}`}>{trimmed.replace(/^#\s+/, "")}</h3>);
      continue;
    }

    if (trimmed.startsWith("## ")) {
      flushParagraph();
      flushList();
      blocks.push(<h4 key={`h-${blockIndex++}`}>{trimmed.replace(/^##\s+/, "")}</h4>);
      continue;
    }

    if (trimmed.startsWith("- ")) {
      flushParagraph();
      listItems.push(trimmed.slice(2));
      continue;
    }

    flushList();
    paragraph.push(trimmed);
  }

  flushParagraph();
  flushList();
  if (inCode) {
    flushCode();
  }

  return blocks;
}

export function Workbench() {
  const editorRef = useRef<HTMLTextAreaElement | null>(null);
  const lineGutterRef = useRef<HTMLDivElement | null>(null);
  const lineHighlightsRef = useRef<HTMLDivElement | null>(null);
  const [courseTracks, setCourseTracks] = useState<CourseSection[]>(fallbackCourseSections);
  const [courseError, setCourseError] = useState<string | null>(null);
  const [activeTrackId, setActiveTrackId] = useState<string>(initialTrack.id);
  const [drawerLessonId, setDrawerLessonId] = useState<string | null>(null);
  const [lessonDetails, setLessonDetails] = useState<Record<string, LessonDetailResponse>>({});
  const [loadingLessonKey, setLoadingLessonKey] = useState<string | null>(null);
  const [lessonError, setLessonError] = useState<string | null>(null);
  const [lessonExerciseStatuses, setLessonExerciseStatuses] = useState<
    Record<string, LessonExerciseStatusResponse>
  >({});
  const lessonExerciseRequestGenerations = useRef<Record<string, number>>({});
  const draftLoadGeneration = useRef(0);
  const pendingDraftSave = useRef<PendingDraftSave | null>(null);
  const draftSaveQueues = useRef<Record<string, Promise<void>>>({});
  const [loadingLessonExerciseKeys, setLoadingLessonExerciseKeys] = useState<
    Record<string, boolean>
  >({});
  const [lessonExerciseErrors, setLessonExerciseErrors] = useState<Record<string, string>>({});
  const [learningProgress, setLearningProgress] = useState<Record<string, LearningProgressItem>>({});
  const learningProgressRequestGeneration = useRef(0);
  const [progressLoaded, setProgressLoaded] = useState(false);
  const [progressError, setProgressError] = useState<string | null>(null);
  const [updatingProgressKey, setUpdatingProgressKey] = useState<string | null>(null);
  const [source, setSource] = useState(initialEditorSource);
  const [editorFileId, setEditorFileId] = useState(initialLesson.id);
  const [editorSourceKind, setEditorSourceKind] = useState<EditorSourceKind>("initial");
  const [activeTaskContext, setActiveTaskContext] = useState<ActiveTaskContext | null>(null);
  const [exerciseCheckState, setExerciseCheckState] = useState<ExerciseCheckState>("idle");
  const [exerciseCheckResult, setExerciseCheckResult] =
    useState<ExerciseCheckResponse | null>(null);
  const [exerciseCheckError, setExerciseCheckError] = useState<string | null>(null);
  const [exerciseCheckHistory, setExerciseCheckHistory] = useState<ExerciseCheckHistoryItem[]>([]);
  const [exerciseCheckHistoryLoading, setExerciseCheckHistoryLoading] = useState(false);
  const [isExerciseCheckHistoryOpen, setExerciseCheckHistoryOpen] = useState(false);
  const [loadingDraftKey, setLoadingDraftKey] = useState<string | null>(null);
  const [deletingDraftKey, setDeletingDraftKey] = useState<string | null>(null);
  const [draftError, setDraftError] = useState<string | null>(null);
  const [selectedSyntaxNodeId, setSelectedSyntaxNodeId] = useState<string | null>(null);
  const [selectedScopeSymbolId, setSelectedScopeSymbolId] = useState<string | null>(null);
  const [selectedFlowStepId, setSelectedFlowStepId] = useState<string | null>(null);
  const [selectedLensSpan, setSelectedLensSpan] = useState<SourceSpan | null>(null);
  const [previewLensSpan, setPreviewLensSpan] = useState<SourceSpan | null>(null);
  const [isCourseOpen, setCourseOpen] = useState(false);
  const [isLensOpen, setLensOpen] = useState(false);
  const [activeLens, setActiveLens] = useState<LensView>("syntax");
  const [runState, setRunState] = useState<RunState>("idle");
  const [output, setOutput] = useState("等待运行。");
  const [runHistory, setRunHistory] = useState<RunHistoryItem[]>([]);
  const [runHistoryLoading, setRunHistoryLoading] = useState(false);
  const [runHistoryError, setRunHistoryError] = useState<string | null>(null);
  const [isRunHistoryOpen, setRunHistoryOpen] = useState(false);

  useEffect(() => {
    let ignore = false;

    fetchCourseCatalog()
      .then((catalog) => {
        if (ignore || catalog.sections.length === 0) {
          return;
        }

        setCourseTracks(catalog.sections);
        setCourseError(null);

        if (!catalog.sections.some((track) => track.id === activeTrackId)) {
          setActiveTrackId(catalog.sections[0].id);
          setDrawerLessonId(null);
        }
      })
      .catch((error: unknown) => {
        if (!ignore) {
          setCourseError(error instanceof Error ? error.message : "课程目录请求失败。");
        }
      });

    return () => {
      ignore = true;
    };
  }, [activeTrackId]);

  const loadLearningProgress = useCallback(async () => {
    const generation = learningProgressRequestGeneration.current + 1;
    learningProgressRequestGeneration.current = generation;

    try {
      const response = await fetchLearningProgress();
      if (learningProgressRequestGeneration.current !== generation) {
        return;
      }
      setLearningProgress(
        Object.fromEntries(
          response.items.map((item) => [progressKey(item.course_id, item.lesson_id), item]),
        ),
      );
      setProgressLoaded(true);
      setProgressError(null);
    } catch (error) {
      if (learningProgressRequestGeneration.current !== generation) {
        return;
      }
      setProgressLoaded(false);
      setProgressError(error instanceof Error ? error.message : "学习进度请求失败。");
    }
  }, []);

  useEffect(() => {
    void loadLearningProgress();
  }, [loadLearningProgress]);

  const loadRunHistory = useCallback(async (fileId: string) => {
    setRunHistoryLoading(true);
    setRunHistoryError(null);

    try {
      const response = await fetchRunHistory(fileId, 5);
      setRunHistory(response.items);
    } catch (error) {
      setRunHistoryError(error instanceof Error ? error.message : "运行历史暂时无法读取。");
    } finally {
      setRunHistoryLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRunHistory(editorFileId);
  }, [editorFileId, loadRunHistory]);

  const activeTrack = courseTracks.find((track) => track.id === activeTrackId) ?? courseTracks[0];
  const drawerLesson = activeTrack.lessons.find((lesson) => lesson.id === drawerLessonId) ?? null;
  const selectedDrawerLessonId = drawerLesson?.id ?? activeTrack.lessons[0]?.id;
  const activeLesson = initialLesson;
  const activeLessonIndex = activeTrack.lessons.findIndex(
    (lesson) => lesson.id === selectedDrawerLessonId,
  );
  const completedLessonCount = progressLoaded
    ? activeTrack.lessons.filter(
        (lesson) => getLessonProgressStatus(activeTrack.id, lesson.id) === "completed",
      ).length
    : Math.max(0, activeLessonIndex + 1);
  const selectedLessonDetail =
    drawerLesson === null
      ? null
      : lessonDetails[lessonDetailKey(activeTrack.id, drawerLesson.id)] ?? null;
  const selectedLessonExerciseKey = drawerLesson
    ? lessonDetailKey(activeTrack.id, drawerLesson.id)
    : null;
  const selectedLessonExerciseStatus = selectedLessonExerciseKey
    ? lessonExerciseStatuses[selectedLessonExerciseKey] ?? null
    : null;
  const drawerLessonIndex = drawerLesson
    ? activeTrack.lessons.findIndex((lesson) => lesson.id === drawerLesson.id)
    : -1;
  const nextDrawerLesson =
    drawerLessonIndex >= 0 ? activeTrack.lessons[drawerLessonIndex + 1] ?? null : null;
  const drawerLessonProgress = drawerLesson
    ? getLessonProgressStatus(activeTrack.id, drawerLesson.id)
    : null;
  const isDrawerLessonCompleted = drawerLessonProgress === "completed";
  const selectedTaskStatus = new Map(
    selectedLessonExerciseStatus?.tasks.map((task) => [task.task_id, task.passed]) ?? [],
  );
  const activeTaskStarterCode = activeTaskContext
    ? lessonDetails[
        lessonDetailKey(activeTaskContext.courseId, activeTaskContext.lessonId)
      ]?.tasks.find((task) => task.id === activeTaskContext.taskId)?.starter_code ?? null
    : null;
  const activeDraftKey = activeTaskContext ? exerciseDraftKey(activeTaskContext) : null;
  const isDeletingActiveDraft =
    activeDraftKey !== null && deletingDraftKey === activeDraftKey;
  const lineNumbers = useMemo(
    () =>
      source
        .split("\n")
        .map((_, index) => index + 1),
    [source],
  );
  const hasOpenDrawer = isCourseOpen || isLensOpen;
  const outputStateLabel =
    runState === "running"
      ? "运行中"
      : runState === "idle"
        ? "空闲"
        : runState === "done"
          ? "已完成"
          : "需查看";
  const runButtonLabel =
    runState === "running" ? "运行中" : runState === "idle" ? "运行" : "重新运行";
  const exerciseFeedbackLabel = exerciseCheckStateLabels[exerciseCheckState];

  useEffect(() => {
    const activeLensSpan = previewLensSpan ?? selectedLensSpan;
    if (activeLensSpan === null) {
      return;
    }

    const editor = editorRef.current;
    if (!editor) {
      return;
    }

    const computedStyle = window.getComputedStyle(editor);
    const fontSize = Number.parseFloat(computedStyle.fontSize) || 14;
    const lineHeight = Number.parseFloat(computedStyle.lineHeight) || fontSize * 1.7;
    const spanLines = Math.max(1, activeLensSpan.end_line - activeLensSpan.start_line + 1);
    const targetTop =
      (activeLensSpan.start_line - 1) * lineHeight -
      Math.max(0, editor.clientHeight - spanLines * lineHeight) / 2;

    syncEditorScroll(Math.max(0, targetTop));
  }, [previewLensSpan, selectedLensSpan]);

  function closeDrawers() {
    setCourseOpen(false);
    setLensOpen(false);
  }

  function clearLensSelection() {
    setSelectedSyntaxNodeId(null);
    setSelectedScopeSymbolId(null);
    setSelectedFlowStepId(null);
    setSelectedLensSpan(null);
    setPreviewLensSpan(null);
  }

  function resetExerciseFeedback() {
    setExerciseCheckState("idle");
    setExerciseCheckResult(null);
    setExerciseCheckError(null);
  }

  async function loadExerciseCheckHistory() {
    if (!activeTaskContext) {
      return;
    }

    setExerciseCheckHistoryLoading(true);

    try {
      const response = await fetchExerciseCheckHistory(
        activeTaskContext.courseId,
        activeTaskContext.lessonId,
        activeTaskContext.taskId,
        3,
      );
      setExerciseCheckHistory(response.items);
    } catch {
      setExerciseCheckHistory([]);
    } finally {
      setExerciseCheckHistoryLoading(false);
    }
  }

  function getLessonProgressStatus(
    courseId: string,
    lessonId: string,
  ): LearningProgressStatus | null {
    if (!progressLoaded || progressError) {
      return null;
    }

    return learningProgress[progressKey(courseId, lessonId)]?.status ?? "not_started";
  }

  function getLessonStatusLabel(
    courseId: string,
    lessonId: string,
    fallbackStatus: string,
  ): string {
    const status = getLessonProgressStatus(courseId, lessonId);

    if (status === "completed") {
      return "已完成";
    }

    if (status === "in_progress") {
      return "学习中";
    }

    if (status === "not_started") {
      return "未开始";
    }

    return fallbackStatus;
  }

  function getProgressActionLabel(status: LearningProgressStatus | null) {
    if (status === "completed") {
      return "继续复习";
    }

    if (status === "in_progress") {
      return "标记完成";
    }

    return "开始学习";
  }

  function getNextProgressStatus(status: LearningProgressStatus | null): LearningProgressStatus {
    if (status === "in_progress") {
      return "completed";
    }

    return "in_progress";
  }

  const loadLessonExerciseStatus = useCallback(async (courseId: string, lessonId: string) => {
    const key = lessonDetailKey(courseId, lessonId);
    const generation = (lessonExerciseRequestGenerations.current[key] ?? 0) + 1;
    lessonExerciseRequestGenerations.current[key] = generation;
    setLoadingLessonExerciseKeys((current) => ({ ...current, [key]: true }));
    setLessonExerciseErrors((current) => {
      const next = { ...current };
      delete next[key];
      return next;
    });

    try {
      const response = await fetchLessonExerciseStatus(courseId, lessonId);
      if (lessonExerciseRequestGenerations.current[key] !== generation) {
        return null;
      }
      setLessonExerciseStatuses((current) => ({ ...current, [key]: response }));
      return response;
    } catch (error) {
      if (lessonExerciseRequestGenerations.current[key] !== generation) {
        return null;
      }
      setLessonExerciseErrors((current) => ({
        ...current,
        [key]: error instanceof Error ? error.message : "练习进度暂时无法读取。",
      }));
      return null;
    } finally {
      if (lessonExerciseRequestGenerations.current[key] === generation) {
        setLoadingLessonExerciseKeys((current) => {
          const next = { ...current };
          delete next[key];
          return next;
        });
      }
    }
  }, []);

  async function saveLessonProgress(
    courseId: string,
    lessonId: string,
    status: LearningProgressStatus,
  ) {
    const key = progressKey(courseId, lessonId);
    setUpdatingProgressKey(key);
    setProgressError(null);

    try {
      const item = await updateLessonProgress(courseId, lessonId, status);
      learningProgressRequestGeneration.current += 1;
      setLearningProgress((current) => ({ ...current, [key]: item }));
      setProgressLoaded(true);
    } catch (error) {
      setProgressError(error instanceof Error ? error.message : "学习进度更新失败。");
    } finally {
      setUpdatingProgressKey((current) => (current === key ? null : current));
    }
  }

  function isLineHighlighted(lineNumber: number) {
    const activeLensSpan = previewLensSpan ?? selectedLensSpan;

    return (
      activeLensSpan !== null &&
      lineNumber >= activeLensSpan.start_line &&
      lineNumber <= activeLensSpan.end_line
    );
  }

  function syncEditorScroll(scrollTop: number) {
    if (editorRef.current) {
      editorRef.current.scrollTop = scrollTop;
    }

    if (lineGutterRef.current) {
      lineGutterRef.current.scrollTop = scrollTop;
    }

    if (lineHighlightsRef.current) {
      lineHighlightsRef.current.scrollTop = scrollTop;
    }
  }

  function openTrack(trackId: string) {
    setActiveTrackId(trackId);
    setDrawerLessonId(null);
    setLessonError(null);
  }

  async function openLessonDetail(lessonId: string) {
    setDrawerLessonId(lessonId);
    setLessonError(null);
    void loadLessonExerciseStatus(activeTrack.id, lessonId);

    const key = lessonDetailKey(activeTrack.id, lessonId);
    const shouldMarkInProgress =
      getLessonProgressStatus(activeTrack.id, lessonId) === "not_started";

    if (shouldMarkInProgress) {
      void saveLessonProgress(activeTrack.id, lessonId, "in_progress");
    }

    if (lessonDetails[key]) {
      return;
    }

    setLoadingLessonKey(key);
    try {
      const detail = await fetchLessonDetail(activeTrack.id, lessonId);
      setLessonDetails((current) => ({ ...current, [key]: detail }));
    } catch (error) {
      setLessonError(error instanceof Error ? error.message : "章节详情请求失败。");
    } finally {
      setLoadingLessonKey((current) => (current === key ? null : current));
    }
  }

  async function runCurrentCode() {
    setRunState("running");
    setOutput("正在运行。");

    try {
      const result = await runPythonCode({ lesson_id: editorFileId, source });
      setRunState(result.status === "ok" ? "done" : "error");
      setOutput(formatRunOutput(result));
      await loadRunHistory(editorFileId);
    } catch (error) {
      setRunState("error");
      setOutput(error instanceof Error ? error.message : "Python 运行请求失败。");
    }
  }

  async function checkCurrentExercise() {
    if (!activeTaskContext) {
      return;
    }

    setExerciseCheckState("checking");
    setExerciseCheckError(null);

    try {
      const result = await checkExercise({
        course_id: activeTaskContext.courseId,
        lesson_id: activeTaskContext.lessonId,
        task_id: activeTaskContext.taskId,
        source,
      });
      setExerciseCheckResult(result);
      setExerciseCheckState(result.passed ? "passed" : "failed");
      await Promise.all([
        loadExerciseCheckHistory(),
        loadLessonExerciseStatus(activeTaskContext.courseId, activeTaskContext.lessonId),
        loadLearningProgress(),
      ]);
    } catch (error) {
      setExerciseCheckResult(null);
      setExerciseCheckState("error");
      setExerciseCheckError(error instanceof Error ? error.message : "练习检查请求失败。");
    }
  }

  function cancelPendingDraftSave() {
    const pending = pendingDraftSave.current;
    if (pending) {
      window.clearTimeout(pending.timeoutId);
      pendingDraftSave.current = null;
    }
  }

  async function flushPendingDraftSave() {
    const pending = pendingDraftSave.current;
    if (!pending) {
      return;
    }

    window.clearTimeout(pending.timeoutId);
    pendingDraftSave.current = null;

    const key = exerciseDraftKey(pending.context);
    const previousSave = draftSaveQueues.current[key] ?? Promise.resolve();
    const currentSave = previousSave
      .catch(() => undefined)
      .then(async () => {
        await saveExerciseDraft({
          course_id: pending.context.courseId,
          lesson_id: pending.context.lessonId,
          task_id: pending.context.taskId,
          source: pending.source,
        });
      });
    draftSaveQueues.current[key] = currentSave;

    try {
      await currentSave;
      setDraftError(null);
    } catch (error) {
      setDraftError(error instanceof Error ? error.message : "练习草稿保存失败。");
    } finally {
      if (draftSaveQueues.current[key] === currentSave) {
        delete draftSaveQueues.current[key];
      }
    }
  }

  function scheduleDraftSave(context: ActiveTaskContext, nextSource: string) {
    cancelPendingDraftSave();
    const timeoutId = window.setTimeout(() => {
      void flushPendingDraftSave();
    }, draftSaveDelayMs);
    pendingDraftSave.current = { context, source: nextSource, timeoutId };
  }

  async function loadTaskDraft(
    task: LessonDetailResponse["tasks"][number],
    context: ActiveTaskContext,
  ) {
    void flushPendingDraftSave();
    const generation = draftLoadGeneration.current + 1;
    draftLoadGeneration.current = generation;
    setLoadingDraftKey(exerciseDraftKey(context));
    setDraftError(null);

    try {
      const draft = await fetchExerciseDraft(context.courseId, context.lessonId, context.taskId);
      if (draftLoadGeneration.current !== generation) {
        return;
      }
      setLoadingDraftKey(null);
      loadSourceToEditor(draft.source ?? task.starter_code, task.id, "task", context);
    } catch (error) {
      if (draftLoadGeneration.current !== generation) {
        return;
      }
      setLoadingDraftKey(null);
      loadSourceToEditor(task.starter_code, task.id, "task", context);
      setDraftError(error instanceof Error ? error.message : "练习草稿读取失败。");
    }
  }

  async function restoreStarterCode() {
    if (!activeTaskContext || activeTaskStarterCode === null) {
      return;
    }

    cancelPendingDraftSave();
    const context = activeTaskContext;
    const key = exerciseDraftKey(context);
    const generation = draftLoadGeneration.current + 1;
    draftLoadGeneration.current = generation;
    setDeletingDraftKey(key);
    setDraftError(null);

    try {
      await draftSaveQueues.current[key]?.catch(() => undefined);
      await deleteExerciseDraft(context.courseId, context.lessonId, context.taskId);
      setDeletingDraftKey((current) => (current === key ? null : current));
      if (draftLoadGeneration.current !== generation) {
        return;
      }
      loadSourceToEditor(activeTaskStarterCode, context.taskId, "task", context);
    } catch (error) {
      setDeletingDraftKey((current) => (current === key ? null : current));
      if (draftLoadGeneration.current === generation) {
        setDraftError(error instanceof Error ? error.message : "恢复起始代码失败。");
      }
    }
  }

  function loadSourceToEditor(
    nextSource: string,
    nextFileId: string,
    nextSourceKind: EditorSourceKind,
    nextTaskContext: ActiveTaskContext | null = null,
  ) {
    draftLoadGeneration.current += 1;
    setLoadingDraftKey(null);
    void flushPendingDraftSave();
    setSource(nextSource);
    setEditorFileId(nextFileId);
    setEditorSourceKind(nextSourceKind);
    setActiveTaskContext(nextSourceKind === "task" ? nextTaskContext : null);
    resetExerciseFeedback();
    clearLensSelection();
    setRunState("idle");
    setOutput("等待运行。");
  }

  function enterNextLesson(nextLessonId: string) {
    const editorBelongsToDrawerLesson =
      drawerLesson !== null &&
      activeTaskContext?.courseId === activeTrack.id &&
      activeTaskContext.lessonId === drawerLesson.id;

    if (editorBelongsToDrawerLesson) {
      loadSourceToEditor("", nextLessonId, "lesson");
    }

    void openLessonDetail(nextLessonId);
  }

  function restoreRunHistoryItem(item: RunHistoryItem) {
    loadSourceToEditor(item.source, item.lesson_id ?? editorFileId, "history");
  }

  return (
    <section
      className={`workbench${isCourseOpen ? " course-open" : ""}${isLensOpen ? " lens-open" : ""}`}
      aria-label="Python 学习工作台"
    >
      {hasOpenDrawer ? (
        <button
          className="drawer-scrim"
          type="button"
          aria-label="点击外部关闭抽屉"
          onClick={closeDrawers}
        />
      ) : null}

      <button
        className="drawer-toggle drawer-toggle-left"
        type="button"
        aria-label="打开课程导航"
        aria-controls="course-drawer"
        aria-expanded={isCourseOpen}
        onClick={() => setCourseOpen(true)}
      >
        课程
      </button>

      <button
        className="drawer-toggle drawer-toggle-right"
        type="button"
        aria-label="打开可视化镜头"
        aria-controls="lens-drawer"
        aria-expanded={isLensOpen}
        onClick={() => setLensOpen(true)}
      >
        结构
      </button>

      {isCourseOpen ? (
        <aside
          id="course-drawer"
          className="drawer-panel course-panel course-drawer"
          aria-label="课程导航"
        >
          <div className="drawer-topbar">
            <span>课程导航</span>
            <button
              className="drawer-close"
              type="button"
              aria-label="关闭课程导航"
              onClick={() => setCourseOpen(false)}
            >
              ×
            </button>
          </div>

          {drawerLesson ? (
            <section className="lesson-detail-page" aria-label="章节教程详情">
              <button
                className="back-button"
                type="button"
                aria-label="返回章节列表"
                onClick={() => setDrawerLessonId(null)}
              >
                ← 返回章节列表
              </button>

              <div className="panel-header">
                <p className="panel-kicker">{activeTrack.label}</p>
                <h2>{drawerLesson.title}</h2>
                <p className="panel-summary">{drawerLesson.summary}</p>
              </div>

              <div className="lesson-progress-actions" aria-label="章节学习进度">
                <span className="lesson-progress-status">
                  {getLessonStatusLabel(activeTrack.id, drawerLesson.id, drawerLesson.status)}
                </span>
                <button
                  className="lesson-load-button"
                  type="button"
                  disabled={updatingProgressKey === progressKey(activeTrack.id, drawerLesson.id)}
                  onClick={() => {
                    const status = getLessonProgressStatus(activeTrack.id, drawerLesson.id);
                    void saveLessonProgress(
                      activeTrack.id,
                      drawerLesson.id,
                      getNextProgressStatus(status),
                    );
                  }}
                >
                  {updatingProgressKey === progressKey(activeTrack.id, drawerLesson.id)
                    ? "保存中"
                    : getProgressActionLabel(getLessonProgressStatus(activeTrack.id, drawerLesson.id))}
                </button>
              </div>

              {progressError ? <p className="progress-error">{progressError}</p> : null}

              {selectedLessonExerciseKey && loadingLessonExerciseKeys[selectedLessonExerciseKey] ? (
                <p className="lesson-exercise-loading">正在读取练习进度。</p>
              ) : selectedLessonExerciseKey && lessonExerciseErrors[selectedLessonExerciseKey] ? (
                <p className="progress-error">练习进度暂时无法读取。</p>
              ) : selectedLessonExerciseStatus ? (
                <div className="lesson-exercise-progress" aria-label="练习进度">
                  <span>练习进度</span>
                  <strong>
                    {selectedLessonExerciseStatus.passed_tasks} /{" "}
                    {selectedLessonExerciseStatus.total_tasks}
                  </strong>
                  <span className="lesson-exercise-progress-track" aria-hidden="true">
                    <span
                      style={{
                        width: `${
                          selectedLessonExerciseStatus.total_tasks === 0
                            ? 0
                            : (selectedLessonExerciseStatus.passed_tasks /
                                selectedLessonExerciseStatus.total_tasks) *
                              100
                        }%`,
                      }}
                    />
                  </span>
                </div>
              ) : null}

              <div className="lesson-detail-card">
                <strong>教程内容</strong>
                {loadingLessonKey === lessonDetailKey(activeTrack.id, drawerLesson.id) ? (
                  <p>正在加载章节内容。</p>
                ) : lessonError ? (
                  <p>{lessonError}</p>
                ) : selectedLessonDetail ? (
                  <div className="lesson-markdown">{renderMarkdown(selectedLessonDetail.body_markdown)}</div>
                ) : (
                  <p>{drawerLesson.summary}</p>
                )}
              </div>

              {selectedLessonDetail?.examples.map((example) => (
                <div className="lesson-detail-card" key={example.id}>
                  <div className="lesson-card-heading">
                    <strong>{example.title}</strong>
                    <button
                      className="lesson-load-button"
                      type="button"
                      onClick={() => loadSourceToEditor(example.source, example.id, "example")}
                    >
                      载入示例
                    </button>
                  </div>
                  <pre className="lesson-code-block">{example.source.trimEnd()}</pre>
                </div>
              ))}

              {selectedLessonDetail?.tasks.map((task) => (
                <div className="lesson-detail-card" key={task.id}>
                  <div className="lesson-card-heading">
                    <div className="lesson-task-heading">
                      <strong>{task.title}</strong>
                      {selectedTaskStatus.has(task.id) ? (
                        <span
                          className={`lesson-task-status${selectedTaskStatus.get(task.id) ? " passed" : ""}`}
                        >
                          {selectedTaskStatus.get(task.id) ? "已通过" : "未通过"}
                        </span>
                      ) : null}
                    </div>
                    <button
                      className="lesson-load-button"
                      type="button"
                      disabled={
                        loadingDraftKey ===
                        exerciseDraftKey({
                          courseId: activeTrack.id,
                          lessonId: drawerLesson.id,
                          taskId: task.id,
                        })
                      }
                      onClick={() => {
                        void loadTaskDraft(task, {
                          courseId: activeTrack.id,
                          lessonId: drawerLesson.id,
                          taskId: task.id,
                        });
                      }}
                    >
                      {loadingDraftKey ===
                      exerciseDraftKey({
                        courseId: activeTrack.id,
                        lessonId: drawerLesson.id,
                        taskId: task.id,
                      })
                        ? "恢复草稿中"
                        : "载入练习"}
                    </button>
                  </div>
                  <p>{task.prompt}</p>
                </div>
              ))}

              {isDrawerLessonCompleted ? (
                <section className="lesson-completion" aria-label="章节完成">
                  <div>
                    <strong>本课完成</strong>
                    {selectedLessonExerciseStatus ? (
                      <span>
                        练习 {selectedLessonExerciseStatus.passed_tasks} /{" "}
                        {selectedLessonExerciseStatus.total_tasks}
                      </span>
                    ) : null}
                  </div>
                  {nextDrawerLesson ? (
                    <button
                      className="lesson-next-button"
                      type="button"
                      onClick={() => enterNextLesson(nextDrawerLesson.id)}
                    >
                      进入下一课 <span aria-hidden="true">→</span>
                    </button>
                  ) : (
                    <span className="lesson-path-complete">{activeTrack.title}已完成</span>
                  )}
                </section>
              ) : null}
            </section>
          ) : (
            <>
              <div className="course-tabs" role="tablist" aria-label="课程分区">
                {courseTracks.map((track) => (
                  <button
                    key={track.id}
                    id={`course-tab-${track.id}`}
                    className={`course-tab${track.id === activeTrack.id ? " active" : ""}`}
                    type="button"
                    role="tab"
                    aria-selected={track.id === activeTrack.id}
                    aria-controls="course-section-panel"
                    onClick={() => openTrack(track.id)}
                  >
                    {track.label}
                  </button>
                ))}
              </div>

              <div
                id="course-section-panel"
                role="tabpanel"
                aria-labelledby={`course-tab-${activeTrack.id}`}
              >
                <div className="panel-header">
                  <p className="panel-kicker">课程路径</p>
                  <h2>{activeTrack.title}</h2>
                  <p className="panel-summary">{activeTrack.summary}</p>
                </div>

                <div className="course-progress" aria-label="当前学习进度">
                  <span>{activeTrack.progress_label}</span>
                  <strong>
                    {completedLessonCount} / {activeTrack.lessons.length}
                  </strong>
                </div>

                {progressError ? <p className="progress-error">{progressError}</p> : null}

                {courseError ? (
                  <div className="lesson-detail-card">
                    <strong>课程目录暂不可用</strong>
                    <p>{courseError}</p>
                  </div>
                ) : null}

                <nav className="lesson-list" aria-label="章节列表">
                  {activeTrack.lessons.map((lesson, index) => (
                    <button
                      key={lesson.id}
                      className={`lesson-item${lesson.id === selectedDrawerLessonId ? " active" : ""}`}
                      type="button"
                      aria-current={lesson.id === selectedDrawerLessonId ? "step" : undefined}
                      onClick={() => {
                        void openLessonDetail(lesson.id);
                      }}
                    >
                      <span className="lesson-index">{String(index + 1).padStart(2, "0")}</span>
                      <span className="lesson-copy">
                        <span className="lesson-title">{lesson.title}</span>
                        <span className="lesson-meta">{lesson.meta}</span>
                      </span>
                      <span className="lesson-status">
                        {getLessonStatusLabel(activeTrack.id, lesson.id, lesson.status)}
                      </span>
                    </button>
                  ))}
                </nav>
              </div>
            </>
          )}
        </aside>
      ) : null}

      <section
        className={`editor-panel${isCourseOpen ? " docked-course" : ""}`}
        aria-label="代码工作区"
      >
        <div className="editor-shell">
          <div className="editor-toolbar">
            <div className="file-chip" aria-label="当前文件">
              <span className="file-dot" />
              <span>{editorFileId}.py</span>
              <span className="source-kind" data-testid="editor-source-kind">
                {editorSourceKindLabels[editorSourceKind]}
              </span>
            </div>
            <div className="editor-actions">
              <button
                className="ghost-button"
                type="button"
                onClick={() => {
                  setActiveLens("syntax");
                  setLensOpen(true);
                }}
              >
                分析结构
              </button>
              <button
                className="primary-button"
                type="button"
                disabled={runState === "running"}
                onClick={() => {
                  void runCurrentCode();
                }}
              >
                {runButtonLabel}
              </button>
            </div>
          </div>

          <div className="editor-body">
            <div className="line-gutter" aria-hidden="true" ref={lineGutterRef}>
              {lineNumbers.map((lineNumber) => (
                <span
                  key={lineNumber}
                  className={isLineHighlighted(lineNumber) ? "line-number-highlighted" : undefined}
                  data-line-number={lineNumber}
                >
                  {lineNumber}
                </span>
              ))}
            </div>
            <div className="editor-code-cell">
              <div className="code-line-highlights" aria-hidden="true" ref={lineHighlightsRef}>
                {lineNumbers.map((lineNumber) => (
                  <span
                    key={lineNumber}
                    className={isLineHighlighted(lineNumber) ? "code-line-highlighted" : undefined}
                    data-code-line-number={lineNumber}
                  />
                ))}
              </div>
              <textarea
                className="code-editor"
                aria-label="Python code editor"
                ref={editorRef}
                value={source}
                disabled={isDeletingActiveDraft}
                onChange={(event) => {
                  const nextSource = event.target.value;
                  setSource(nextSource);
                  if (editorSourceKind === "task" && activeTaskContext) {
                    resetExerciseFeedback();
                    scheduleDraftSave(activeTaskContext, nextSource);
                  }
                  clearLensSelection();
                  setRunState("idle");
                  setOutput("等待运行。");
                }}
                onScroll={(event) => syncEditorScroll(event.currentTarget.scrollTop)}
                spellCheck={false}
              />
            </div>
          </div>
        </div>

        <div
          className={`run-console${isRunHistoryOpen ? " history-open" : " history-collapsed"}${
            editorSourceKind === "task" && activeTaskContext ? " with-feedback" : ""
          }`}
        >
          <div className="output-panel" aria-live="polite">
            <div className="output-header">
              <span>运行输出</span>
              <span className="output-state">{outputStateLabel}</span>
            </div>
            <pre>{output}</pre>
          </div>

          {editorSourceKind === "task" && activeTaskContext ? (
            <section className={`exercise-feedback ${exerciseCheckState}`} aria-label="练习反馈">
              <div className="exercise-feedback-header">
                <span>练习反馈</span>
                <span className="exercise-feedback-state">{exerciseFeedbackLabel}</span>
              </div>
              <div className="exercise-feedback-body">
                <p>{exerciseCheckError ?? exerciseCheckResult?.summary ?? "待检查"}</p>
                <div className="exercise-feedback-actions">
                  <button
                    className="exercise-reset-button"
                    type="button"
                    disabled={isDeletingActiveDraft || activeTaskStarterCode === null}
                    onClick={() => {
                      void restoreStarterCode();
                    }}
                  >
                    {isDeletingActiveDraft ? "恢复中" : "恢复起始代码"}
                  </button>
                  <button
                    className="exercise-check-button"
                    type="button"
                    disabled={exerciseCheckState === "checking"}
                    onClick={() => {
                      void checkCurrentExercise();
                    }}
                  >
                    {exerciseCheckState === "checking" ? "检查中" : "检查练习"}
                  </button>
                </div>
              </div>
              {draftError ? (
                <p className="exercise-draft-error" role="alert">
                  {draftError}
                </p>
              ) : null}
              {exerciseCheckResult ? (
                <ul className="exercise-check-list">
                  {exerciseCheckResult.results.map((result) => (
                    <li key={result.id} className={result.passed ? "passed" : "failed"}>
                      <span>{result.title}</span>
                      <span>{result.message}</span>
                    </li>
                  ))}
                </ul>
              ) : null}
              <button
                className={`exercise-check-history-toggle${
                  isExerciseCheckHistoryOpen ? " open" : ""
                }`}
                type="button"
                aria-expanded={isExerciseCheckHistoryOpen}
                aria-controls="exercise-check-history-content"
                onClick={() => {
                  if (!isExerciseCheckHistoryOpen) {
                    void loadExerciseCheckHistory();
                  }
                  setExerciseCheckHistoryOpen((current) => !current);
                }}
              >
                <span>最近检查</span>
                <span>
                  {exerciseCheckHistoryLoading
                    ? "读取中"
                    : exerciseCheckHistory.length > 0
                      ? `${exerciseCheckHistory.length} 条`
                      : "无记录"}
                </span>
              </button>
              {isExerciseCheckHistoryOpen ? (
                <div
                  className="exercise-check-history-content"
                  id="exercise-check-history-content"
                >
                  {exerciseCheckHistory.length === 0 ? (
                    <p className="run-history-message">还没有检查记录。</p>
                  ) : (
                    <div className="exercise-check-history-list">
                      {exerciseCheckHistory.map((item, index) => (
                        <div
                          key={index}
                          className={`exercise-check-history-item ${item.passed ? "passed" : "failed"}`}
                        >
                          <div className="exercise-check-history-item-header">
                            <span className="exercise-check-history-item-time">
                              {item.checked_at.includes(" ")
                                ? item.checked_at.split(" ")[1]?.slice(0, 5)
                                : item.checked_at.slice(0, 5)}
                            </span>
                            <span
                              className={`exercise-check-history-item-badge ${item.passed ? "passed" : "failed"}`}
                            >
                              {item.passed ? "通过" : "需调整"}
                            </span>
                          </div>
                          <ul className="exercise-check-history-item-results">
                            {item.results.map((result) => (
                              <li key={result.id} className={result.passed ? "passed" : "failed"}>
                                <span>{result.title}</span>
                                <span>{result.message}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : null}
            </section>
          ) : null}

          <section
            className={`run-history${isRunHistoryOpen ? " open" : " collapsed"}`}
            aria-label="最近运行"
          >
            <button
              className={`run-history-toggle${isRunHistoryOpen ? "" : " run-history-side-tab"}`}
              type="button"
              aria-expanded={isRunHistoryOpen}
              aria-controls="run-history-content"
              onClick={() => setRunHistoryOpen((current) => !current)}
            >
              <span>最近运行</span>
              <span>
                {runHistoryLoading
                  ? "读取中"
                  : runHistory.length > 0
                    ? `${runHistory.length} 条`
                    : "无记录"}
              </span>
            </button>

            {isRunHistoryOpen ? (
              <div className="run-history-content" id="run-history-content">
                {runHistoryError ? <p className="run-history-message">{runHistoryError}</p> : null}
                {!runHistoryError && runHistory.length === 0 ? (
                  <p className="run-history-message">还没有运行记录。</p>
                ) : null}

                {runHistory.length > 0 ? (
                  <div className="run-history-list">
                    {runHistory.map((item) => {
                      const summary = summarizeRunHistoryItem(item);

                      return (
                        <button
                          className="run-history-item"
                          key={item.id}
                          type="button"
                          aria-label={`载回 ${summary}`}
                          onClick={() => restoreRunHistoryItem(item)}
                        >
                          <span className={`run-history-status ${item.status}`}>
                            {formatRunHistoryStatus(item.status)}
                          </span>
                          <span className="run-history-summary">{summary}</span>
                          <span className="run-history-time">
                            {formatRunHistoryTime(item.created_at)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ) : null}
              </div>
            ) : null}
          </section>
        </div>
      </section>

      {isLensOpen ? (
        <aside
          id="lens-drawer"
          className="drawer-panel lens-panel lens-drawer"
          aria-label="可视化镜头"
        >
          <div className="drawer-topbar">
            <span>可视化镜头</span>
            <button
              className="drawer-close"
              type="button"
              aria-label="关闭可视化镜头"
              onClick={() => setLensOpen(false)}
            >
              ×
            </button>
          </div>

          <div className="lens-header">
            <div>
              <p className="panel-kicker">镜头</p>
              <h2>
                {activeLens === "syntax"
                  ? "代码结构"
                  : activeLens === "scope"
                    ? "作用域"
                    : "执行流"}
              </h2>
            </div>
            <span className="lens-badge">当前</span>
          </div>
          <div className="lens-tabs" role="tablist" aria-label="可视化镜头">
            <button
              id="lens-tab-syntax"
              className={`lens-tab${activeLens === "syntax" ? " active" : ""}`}
              type="button"
              role="tab"
              aria-selected={activeLens === "syntax"}
              aria-controls="lens-panel-syntax"
              tabIndex={activeLens === "syntax" ? 0 : -1}
              onClick={() => {
                setActiveLens("syntax");
                clearLensSelection();
              }}
            >
              语法结构
            </button>
            <button
              id="lens-tab-scope"
              className={`lens-tab${activeLens === "scope" ? " active" : ""}`}
              type="button"
              role="tab"
              aria-selected={activeLens === "scope"}
              aria-controls="lens-panel-scope"
              tabIndex={activeLens === "scope" ? 0 : -1}
              onClick={() => {
                setActiveLens("scope");
                clearLensSelection();
              }}
            >
              作用域
            </button>
            <button
              id="lens-tab-flow"
              className={`lens-tab${activeLens === "flow" ? " active" : ""}`}
              type="button"
              role="tab"
              aria-selected={activeLens === "flow"}
              aria-controls="lens-panel-flow"
              tabIndex={activeLens === "flow" ? 0 : -1}
              onClick={() => {
                setActiveLens("flow");
                clearLensSelection();
              }}
            >
              执行流
            </button>
          </div>
          {activeLens === "syntax" ? (
            <div id="lens-panel-syntax" role="tabpanel" aria-labelledby="lens-tab-syntax">
              <SyntaxStructurePanel
                source={source}
                selectedNodeId={selectedSyntaxNodeId}
                onSelectNode={({ id, span }) => {
                  setSelectedSyntaxNodeId(id);
                  setSelectedScopeSymbolId(null);
                  setSelectedFlowStepId(null);
                  setSelectedLensSpan(span);
                  setPreviewLensSpan(null);
                }}
                onPreviewNode={setPreviewLensSpan}
              />
            </div>
          ) : activeLens === "scope" ? (
            <div id="lens-panel-scope" role="tabpanel" aria-labelledby="lens-tab-scope">
              <ScopePanel
                source={source}
                selectedSymbolId={selectedScopeSymbolId}
                onSelectSymbol={({ id, span }) => {
                  setSelectedScopeSymbolId(id);
                  setSelectedSyntaxNodeId(null);
                  setSelectedFlowStepId(null);
                  setSelectedLensSpan(span);
                  setPreviewLensSpan(null);
                }}
                onPreviewSymbol={setPreviewLensSpan}
              />
            </div>
          ) : (
            <div id="lens-panel-flow" role="tabpanel" aria-labelledby="lens-tab-flow">
              <FlowPanel
                source={source}
                selectedStepId={selectedFlowStepId}
                onSelectStep={({ id, span }) => {
                  setSelectedFlowStepId(id);
                  setSelectedSyntaxNodeId(null);
                  setSelectedScopeSymbolId(null);
                  setSelectedLensSpan(span);
                  setPreviewLensSpan(null);
                }}
                onPreviewStep={setPreviewLensSpan}
              />
            </div>
          )}
        </aside>
      ) : null}
    </section>
  );
}
