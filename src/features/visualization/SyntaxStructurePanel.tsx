import { useEffect, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { fetchSyntaxStructure } from "../../shared/api/client";
import type { SourceSpan, SyntaxNode, SyntaxTreeResponse } from "../../shared/api/types";

interface SyntaxStructurePanelProps {
  source: string;
  selectedNodeId?: string | null;
  onSelectNode?: (selection: { id: string; span: SourceSpan | null }) => void;
  onPreviewNode?: (span: SourceSpan | null) => void;
}

export function SyntaxStructurePanel({
  source,
  selectedNodeId = null,
  onSelectNode,
  onPreviewNode,
}: SyntaxStructurePanelProps) {
  const [tree, setTree] = useState<SyntaxTreeResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    setTree(null);
    setError(null);

    fetchSyntaxStructure(source)
      .then((result) => {
        if (!cancelled) {
          setTree(result);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setTree(null);
          setError(err instanceof Error ? err.message : "无法加载语法结构");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [source]);

  if (error) {
    return (
      <LensState tone="error" title="本地分析服务暂不可用">
        {error}
      </LensState>
    );
  }

  if (!tree) {
    return <LensState title="正在分析代码结构">等待本地 Python 服务返回 AST 结构。</LensState>;
  }

  if (tree.errors.length > 0) {
    const firstError = tree.errors[0];

    return (
      <LensState tone="warning" title="Python 语法需要修正">
        <span>{firstError.message}</span>
        {firstError.line !== null || firstError.offset !== null ? (
          <span>
            第 {firstError.line ?? "-"} 行，第 {firstError.offset ?? "-"} 列
          </span>
        ) : null}
      </LensState>
    );
  }

  if (tree.root.children.length === 0) {
    return (
      <LensState title="还没有可展示的结构">
        输入一段函数、循环或赋值语句后，这里会展示语法层级。
      </LensState>
    );
  }

  return (
    <div className="syntax-tree compact" role="tree" aria-label="语法结构树">
      <SyntaxNodeView
        node={tree.root}
        depth={0}
        selectedNodeId={selectedNodeId}
        onSelectNode={onSelectNode}
        onPreviewNode={onPreviewNode}
      />
    </div>
  );
}

function LensState({
  children,
  title,
  tone,
}: {
  children: ReactNode;
  title: string;
  tone?: "warning" | "error";
}) {
  return (
    <div className={`lens-state${tone ? ` ${tone}` : ""}`}>
      <strong className="lens-state-title">{title}</strong>
      <p>{children}</p>
    </div>
  );
}

function SyntaxNodeView({
  node,
  depth,
  selectedNodeId,
  onSelectNode,
  onPreviewNode,
}: {
  node: SyntaxNode;
  depth: number;
  selectedNodeId: string | null;
  onSelectNode?: (selection: { id: string; span: SourceSpan | null }) => void;
  onPreviewNode?: (span: SourceSpan | null) => void;
}) {
  const isSelected = node.id === selectedNodeId;

  function selectNode() {
    onSelectNode?.({ id: node.id, span: node.span });
  }

  return (
    <div
      className={`syntax-node${isSelected ? " selected" : ""}`}
      data-depth={depth}
      role="treeitem"
      aria-level={depth + 1}
      aria-selected={isSelected}
      tabIndex={0}
      onClick={(event) => {
        event.stopPropagation();
        selectNode();
      }}
      onMouseEnter={() => onPreviewNode?.(node.span)}
      onMouseLeave={() => onPreviewNode?.(null)}
      onFocus={() => onPreviewNode?.(node.span)}
      onBlur={() => onPreviewNode?.(null)}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          event.stopPropagation();
          selectNode();
        }
      }}
      style={{ "--syntax-depth": depth } as CSSProperties}
    >
      <span className="syntax-kind">{node.kind}</span>
      <span className="syntax-label">{node.label}</span>
      {node.detail ? <code className="syntax-detail">{node.detail}</code> : null}
      {node.span ? <span className="syntax-span">{formatSpan(node.span)}</span> : null}
      {node.children.map((child) => (
        <SyntaxNodeView
          key={child.id}
          node={child}
          depth={depth + 1}
          selectedNodeId={selectedNodeId}
          onSelectNode={onSelectNode}
          onPreviewNode={onPreviewNode}
        />
      ))}
    </div>
  );
}

function formatSpan(span: SourceSpan) {
  return `L${span.start_line}:${span.start_col} - L${span.end_line}:${span.end_col}`;
}
