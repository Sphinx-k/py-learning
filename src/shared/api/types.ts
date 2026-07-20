export interface SourceSpan {
  start_line: number;
  start_col: number;
  end_line: number;
  end_col: number;
}

export interface SyntaxNode {
  id: string;
  kind: string;
  label: string;
  detail: string | null;
  span: SourceSpan | null;
  children: SyntaxNode[];
}

export interface ParseError {
  message: string;
  line: number | null;
  offset: number | null;
}

export interface SyntaxTreeResponse {
  lens: "syntax-structure";
  root: SyntaxNode;
  errors: ParseError[];
}

export interface ScopeSymbol {
  name: string;
  role: "parameter" | "assignment" | "import" | "loop_variable" | "reference";
  span: SourceSpan | null;
  detail: string | null;
}

export interface ScopeBlock {
  id: string;
  kind: "module" | "function";
  name: string;
  span: SourceSpan | null;
  symbols: ScopeSymbol[];
}

export interface ScopeResponse {
  lens: "scope";
  scopes: ScopeBlock[];
  errors: ParseError[];
}

export interface ExecutionFlowStep {
  id: string;
  order: number;
  kind:
    | "function"
    | "assignment"
    | "branch"
    | "loop"
    | "return"
    | "call"
    | "context"
    | "exception"
    | "import"
    | "loop_control"
    | "match"
    | "case"
    | "raise"
    | "expression";
  label: string;
  detail: string | null;
  depth: number;
  span: SourceSpan | null;
}

export interface ExecutionFlowResponse {
  lens: "execution-flow";
  steps: ExecutionFlowStep[];
  errors: ParseError[];
}

export interface LessonCard {
  id: string;
  title: string;
  meta: string;
  status: string;
  summary: string;
}

export interface CourseSection {
  id: string;
  label: string;
  title: string;
  summary: string;
  progress_label: string;
  lessons: LessonCard[];
}

export interface CourseCatalogResponse {
  sections: CourseSection[];
}

export interface LessonExample {
  id: string;
  title: string;
  source: string;
}

export interface LessonTaskCheck {
  id: string;
  title: string;
  kind: "python_assertion";
  code: string;
  feedback: string;
}

export interface LessonTask {
  id: string;
  title: string;
  prompt: string;
  starter_code: string;
  checks: LessonTaskCheck[];
}

export interface LessonDetailResponse {
  course_id: string;
  id: string;
  title: string;
  body_markdown: string;
  examples: LessonExample[];
  tasks: LessonTask[];
}

export interface PythonRunRequest {
  source: string;
  stdin?: string;
  timeout_seconds?: number;
  lesson_id?: string;
}

export interface PythonRunError {
  type: string;
  message: string;
}

export interface PythonRunResponse {
  status: "ok" | "error" | "timeout" | "empty";
  stdout: string;
  stderr: string;
  error: PythonRunError | null;
}

export interface RunHistoryItem {
  id: number;
  lesson_id: string | null;
  status: "ok" | "error" | "timeout" | "empty";
  source: string;
  stdout: string;
  stderr: string;
  error_type: string | null;
  error_message: string | null;
  created_at: string;
}

export interface RunHistoryResponse {
  items: RunHistoryItem[];
}

export type LearningProgressStatus = "not_started" | "in_progress" | "completed";

export interface LearningProgressItem {
  course_id: string;
  lesson_id: string;
  status: LearningProgressStatus;
  updated_at: string;
}

export interface LearningProgressResponse {
  items: LearningProgressItem[];
}

export interface UpdateLearningProgressRequest {
  status: LearningProgressStatus;
}

export interface ExerciseCheckRequest {
  course_id: string;
  lesson_id: string;
  task_id: string;
  source: string;
}

export interface ExerciseDraftRequest {
  course_id: string;
  lesson_id: string;
  task_id: string;
  source: string;
}

export interface ExerciseDraftResponse {
  course_id: string;
  lesson_id: string;
  task_id: string;
  source: string | null;
  updated_at: string | null;
}

export interface ExerciseCheckResult {
  id: string;
  title: string;
  passed: boolean;
  message: string;
}

export interface ExerciseCheckResponse {
  passed: boolean;
  summary: string;
  results: ExerciseCheckResult[];
}

export interface ExerciseCheckHistoryResult {
  id: string;
  title: string;
  passed: boolean;
  message: string;
}

export interface ExerciseCheckHistoryItem {
  task_id: string;
  course_id: string;
  lesson_id: string;
  passed: boolean;
  summary: string;
  source: string;
  results: ExerciseCheckHistoryResult[];
  checked_at: string;
}

export interface ExerciseCheckHistoryResponse {
  items: ExerciseCheckHistoryItem[];
}

export interface LessonExerciseTaskStatus {
  task_id: string;
  passed: boolean;
}

export interface LessonExerciseStatusResponse {
  course_id: string;
  lesson_id: string;
  passed_tasks: number;
  total_tasks: number;
  all_tasks_passed: boolean;
  tasks: LessonExerciseTaskStatus[];
}
