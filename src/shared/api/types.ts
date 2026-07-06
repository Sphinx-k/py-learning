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
