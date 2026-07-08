import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { fetchScopeStructure } from "../../shared/api/client";
import type { ScopeResponse, ScopeSymbol, SourceSpan } from "../../shared/api/types";

interface ScopePanelProps {
  source: string;
  selectedSymbolId?: string | null;
  onSelectSymbol?: (selection: { id: string; span: SourceSpan | null }) => void;
  onPreviewSymbol?: (span: SourceSpan | null) => void;
}

const roleLabels: Record<ScopeSymbol["role"], string> = {
  parameter: "parameter",
  assignment: "assignment",
  import: "import",
  loop_variable: "loop variable",
  reference: "reference",
};

export function ScopePanel({
  source,
  selectedSymbolId,
  onSelectSymbol,
  onPreviewSymbol,
}: ScopePanelProps) {
  const [scope, setScope] = useState<ScopeResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    setScope(null);
    setError(null);

    fetchScopeStructure(source)
      .then((result) => {
        if (!cancelled) {
          setScope(result);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setScope(null);
          setError(err instanceof Error ? err.message : "无法加载作用域信息");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [source]);

  if (error) {
    return (
      <LensState tone="error" title="本地作用域分析服务暂不可用">
        {error}
      </LensState>
    );
  }

  if (!scope) {
    return <LensState title="正在分析作用域">等待本地 Python 服务返回 scope 信息。</LensState>;
  }

  if (scope.errors.length > 0) {
    const firstError = scope.errors[0];

    return (
      <LensState tone="warning" title="Python 作用域需要先修正语法">
        <span>{firstError.message}</span>
        {firstError.line !== null || firstError.offset !== null ? (
          <span>
            第 {firstError.line ?? "-"} 行，第 {firstError.offset ?? "-"} 列
          </span>
        ) : null}
      </LensState>
    );
  }

  return (
    <div className="scope-list" aria-label="作用域列表">
      {scope.scopes.map((scopeBlock) => (
        <section
          className="scope-block"
          key={scopeBlock.id}
          role="group"
          aria-label={`${scopeBlock.kind} ${scopeBlock.name}`}
        >
          <div className="scope-heading">
            <span className="scope-kind">{scopeBlock.kind}</span>
            <strong>{scopeBlock.name}</strong>
          </div>
          {scopeBlock.symbols.length > 0 ? (
            <ul className="scope-symbols">
              {scopeBlock.symbols.map((symbol, index) => {
                const symbolId = `${scopeBlock.id}:${symbol.name}:${symbol.role}:${index}`;
                const isSelected = selectedSymbolId === symbolId;

                return (
                  <li key={symbolId} className="scope-symbol-item">
                    <button
                      className={`scope-symbol${isSelected ? " selected" : ""}`}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => onSelectSymbol?.({ id: symbolId, span: symbol.span })}
                      onMouseEnter={() => onPreviewSymbol?.(symbol.span)}
                      onMouseLeave={() => onPreviewSymbol?.(null)}
                      onFocus={() => onPreviewSymbol?.(symbol.span)}
                      onBlur={() => onPreviewSymbol?.(null)}
                    >
                      <span className="scope-symbol-name">{symbol.name}</span>
                      <span className="scope-symbol-role">{roleLabels[symbol.role]}</span>
                      {symbol.detail ? <code>{symbol.detail}</code> : null}
                    </button>
                </li>
                );
              })}
            </ul>
          ) : (
            <p className="scope-empty">没有在这一层定义名称。</p>
          )}
        </section>
      ))}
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
