import { useEffect, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { fetchExecutionFlow } from "../../shared/api/client";
import type { ExecutionFlowResponse, SourceSpan } from "../../shared/api/types";

interface FlowPanelProps {
  source: string;
  selectedStepId?: string | null;
  onSelectStep?: (selection: { id: string; span: SourceSpan | null }) => void;
  onPreviewStep?: (span: SourceSpan | null) => void;
}

export function FlowPanel({
  source,
  selectedStepId = null,
  onSelectStep,
  onPreviewStep,
}: FlowPanelProps) {
  const [flow, setFlow] = useState<ExecutionFlowResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    setFlow(null);
    setError(null);

    fetchExecutionFlow(source)
      .then((result) => {
        if (!cancelled) {
          setFlow(result);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setFlow(null);
          setError(err instanceof Error ? err.message : "无法加载执行流");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [source]);

  if (error) {
    return (
      <LensState tone="error" title="本地执行流分析服务暂不可用">
        {error}
      </LensState>
    );
  }

  if (!flow) {
    return <LensState title="正在分析执行流">等待本地 Python 服务返回 flow 信息。</LensState>;
  }

  if (flow.errors.length > 0) {
    const firstError = flow.errors[0];

    return (
      <LensState tone="warning" title="Python 执行流需要先修正语法">
        <span>{firstError.message}</span>
        {firstError.line !== null || firstError.offset !== null ? (
          <span>
            第 {firstError.line ?? "-"} 行，第 {firstError.offset ?? "-"} 列
          </span>
        ) : null}
      </LensState>
    );
  }

  if (flow.steps.length === 0) {
    return (
      <LensState title="还没有可展示的执行步骤">
        输入赋值、函数、循环或返回语句后，这里会按源码顺序展示静态执行路径。
      </LensState>
    );
  }

  return (
    <ol className="flow-list" aria-label="执行流步骤">
      {flow.steps.map((step) => {
        const isSelected = selectedStepId === step.id;

        return (
          <li className="flow-step-item" key={step.id}>
            <button
              className={`flow-step${isSelected ? " selected" : ""}`}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onSelectStep?.({ id: step.id, span: step.span })}
              onMouseEnter={() => onPreviewStep?.(step.span)}
              onMouseLeave={() => onPreviewStep?.(null)}
              onFocus={() => onPreviewStep?.(step.span)}
              onBlur={() => onPreviewStep?.(null)}
              style={{ "--flow-depth": step.depth } as CSSProperties}
            >
              <span className="flow-order">{step.order}</span>
              <span className="flow-kind">{step.kind}</span>
              <span className="flow-label">{step.label}</span>
              {step.detail ? <code>{step.detail}</code> : null}
            </button>
          </li>
        );
      })}
    </ol>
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
