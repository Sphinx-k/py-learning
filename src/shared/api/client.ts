import type {
  CourseCatalogResponse,
  ExecutionFlowResponse,
  ExerciseCheckHistoryResponse,
  ExerciseCheckRequest,
  ExerciseCheckResponse,
  ExerciseDraftRequest,
  ExerciseDraftResponse,
  LearningProgressItem,
  LearningProgressResponse,
  LearningProgressStatus,
  LessonExerciseStatusResponse,
  LessonDetailResponse,
  PythonRunRequest,
  PythonRunResponse,
  RunHistoryResponse,
  ScopeResponse,
  SyntaxTreeResponse,
  UpdateLearningProgressRequest,
} from "./types";

const metaEnv = (import.meta as ImportMeta & { env?: { VITE_API_BASE_URL?: string } }).env;
const API_BASE_URL = metaEnv?.VITE_API_BASE_URL ?? "http://127.0.0.1:8765";

export async function fetchSyntaxStructure(source: string): Promise<SyntaxTreeResponse> {
  const response = await fetch(`${API_BASE_URL}/api/visualizations/syntax-structure`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ source }),
  });

  if (!response.ok) {
    throw new Error(`语法结构请求失败，状态码 ${response.status}`);
  }

  return response.json() as Promise<SyntaxTreeResponse>;
}

export async function fetchScopeStructure(source: string): Promise<ScopeResponse> {
  const response = await fetch(`${API_BASE_URL}/api/visualizations/scope`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ source }),
  });

  if (!response.ok) {
    throw new Error(`作用域分析请求失败，状态码 ${response.status}`);
  }

  return response.json() as Promise<ScopeResponse>;
}

export async function fetchExecutionFlow(source: string): Promise<ExecutionFlowResponse> {
  const response = await fetch(`${API_BASE_URL}/api/visualizations/execution-flow`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ source }),
  });

  if (!response.ok) {
    throw new Error(`执行流分析请求失败，状态码 ${response.status}`);
  }

  return response.json() as Promise<ExecutionFlowResponse>;
}

export async function fetchCourseCatalog(): Promise<CourseCatalogResponse> {
  const response = await fetch(`${API_BASE_URL}/api/courses`);

  if (!response.ok) {
    throw new Error(`课程目录请求失败，状态码 ${response.status}`);
  }

  return response.json() as Promise<CourseCatalogResponse>;
}

export async function fetchLessonDetail(
  courseId: string,
  lessonId: string,
): Promise<LessonDetailResponse> {
  const response = await fetch(`${API_BASE_URL}/api/courses/${courseId}/lessons/${lessonId}`);

  if (!response.ok) {
    throw new Error(`章节详情请求失败，状态码 ${response.status}`);
  }

  return response.json() as Promise<LessonDetailResponse>;
}

export async function runPythonCode(request: PythonRunRequest): Promise<PythonRunResponse> {
  const response = await fetch(`${API_BASE_URL}/api/python/run`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    throw new Error(`Python 运行请求失败，状态码 ${response.status}`);
  }

  return response.json() as Promise<PythonRunResponse>;
}

export async function fetchRunHistory(
  lessonId: string,
  limit = 5,
): Promise<RunHistoryResponse> {
  const params = new URLSearchParams({
    lesson_id: lessonId,
    limit: String(limit),
  });
  const response = await fetch(`${API_BASE_URL}/api/python/run-history?${params.toString()}`);

  if (!response.ok) {
    throw new Error(`运行历史请求失败，状态码 ${response.status}`);
  }

  return response.json() as Promise<RunHistoryResponse>;
}

export async function fetchLearningProgress(): Promise<LearningProgressResponse> {
  const response = await fetch(`${API_BASE_URL}/api/progress`);

  if (!response.ok) {
    throw new Error(`学习进度请求失败，状态码 ${response.status}`);
  }

  return response.json() as Promise<LearningProgressResponse>;
}

export async function updateLessonProgress(
  courseId: string,
  lessonId: string,
  status: LearningProgressStatus,
): Promise<LearningProgressItem> {
  const request: UpdateLearningProgressRequest = { status };
  const response = await fetch(`${API_BASE_URL}/api/progress/${courseId}/${lessonId}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    throw new Error(`学习进度更新失败，状态码 ${response.status}`);
  }

  return response.json() as Promise<LearningProgressItem>;
}

export async function checkExercise(
  request: ExerciseCheckRequest,
): Promise<ExerciseCheckResponse> {
  const response = await fetch(`${API_BASE_URL}/api/exercises/check`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    throw new Error(`练习检查请求失败，状态码 ${response.status}`);
  }

  return response.json() as Promise<ExerciseCheckResponse>;
}

export async function fetchExerciseCheckHistory(
  courseId: string,
  lessonId: string,
  taskId: string,
  limit = 3,
): Promise<ExerciseCheckHistoryResponse> {
  const params = new URLSearchParams({
    course_id: courseId,
    lesson_id: lessonId,
    task_id: taskId,
    limit: String(limit),
  });
  const response = await fetch(`${API_BASE_URL}/api/exercises/check-history?${params.toString()}`);

  if (!response.ok) {
    throw new Error(`练习检查历史请求失败，状态码 ${response.status}`);
  }

  return response.json() as Promise<ExerciseCheckHistoryResponse>;
}

export async function fetchLessonExerciseStatus(
  courseId: string,
  lessonId: string,
): Promise<LessonExerciseStatusResponse> {
  const params = new URLSearchParams({
    course_id: courseId,
    lesson_id: lessonId,
  });
  const response = await fetch(
    `${API_BASE_URL}/api/exercises/lesson-status?${params.toString()}`,
  );

  if (!response.ok) {
    throw new Error(`练习进度请求失败，状态码 ${response.status}`);
  }

  return response.json() as Promise<LessonExerciseStatusResponse>;
}

function exerciseDraftUrl(courseId: string, lessonId: string, taskId: string) {
  const params = new URLSearchParams({
    course_id: courseId,
    lesson_id: lessonId,
    task_id: taskId,
  });
  return `${API_BASE_URL}/api/exercises/draft?${params.toString()}`;
}

export async function fetchExerciseDraft(
  courseId: string,
  lessonId: string,
  taskId: string,
): Promise<ExerciseDraftResponse> {
  const response = await fetch(exerciseDraftUrl(courseId, lessonId, taskId));

  if (!response.ok) {
    throw new Error(`练习草稿读取失败，状态码 ${response.status}`);
  }

  return response.json() as Promise<ExerciseDraftResponse>;
}

export async function saveExerciseDraft(
  request: ExerciseDraftRequest,
): Promise<ExerciseDraftResponse> {
  const response = await fetch(`${API_BASE_URL}/api/exercises/draft`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    throw new Error(`练习草稿保存失败，状态码 ${response.status}`);
  }

  return response.json() as Promise<ExerciseDraftResponse>;
}

export async function deleteExerciseDraft(
  courseId: string,
  lessonId: string,
  taskId: string,
): Promise<ExerciseDraftResponse> {
  const response = await fetch(exerciseDraftUrl(courseId, lessonId, taskId), {
    method: "DELETE",
  });

  if (!response.ok) {
    throw new Error(`练习草稿删除失败，状态码 ${response.status}`);
  }

  return response.json() as Promise<ExerciseDraftResponse>;
}
