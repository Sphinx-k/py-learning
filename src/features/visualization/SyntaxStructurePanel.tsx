import { useEffect, useState } from "react";
import { fetchSyntaxStructure } from "../../shared/api/client";
import type { SyntaxNode, SyntaxTreeResponse } from "../../shared/api/types";

interface SyntaxStructurePanelProps {
  source: string;
}

export function SyntaxStructurePanel({ source }: SyntaxStructurePanelProps) {
  const [tree, setTree] = useState<SyntaxTreeResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    fetchSyntaxStructure(source)
      .then((result) => {
        if (!cancelled) {
          setTree(result);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "无法读取 syntax structure");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [source]);

  if (error) {
    return <div className="lens-empty">Backend 暂不可用：{error}</div>;
  }

  if (!tree) {
    return <div className="lens-empty">正在解析 syntax structure...</div>;
  }

  if (tree.errors.length > 0) {
    return (
      <div className="lens-empty">
        <strong>Parse error</strong>
        <p>{tree.errors[0].message}</p>
      </div>
    );
  }

  return (
    <div className="syntax-tree">
      <SyntaxNodeView node={tree.root} depth={0} />
    </div>
  );
}

function SyntaxNodeView({ node, depth }: { node: SyntaxNode; depth: number }) {
  return (
    <div className="syntax-node" style={{ paddingLeft: depth * 12 }}>
      <span className="syntax-kind">{node.kind}</span>
      <span>{node.label}</span>
      {node.detail ? <code>{node.detail}</code> : null}
      {node.children.map((child) => (
        <SyntaxNodeView key={child.id} node={child} depth={depth + 1} />
      ))}
    </div>
  );
}
