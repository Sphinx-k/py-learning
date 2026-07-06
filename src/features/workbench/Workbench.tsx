import { useState } from "react";
import { SyntaxStructurePanel } from "../visualization/SyntaxStructurePanel";
import "./Workbench.css";

const starterCode = `def gc_content(seq):
    gc = seq.count("G") + seq.count("C")
    return gc / len(seq)
`;

export function Workbench() {
  const [source, setSource] = useState(starterCode);

  return (
    <section className="workbench" aria-label="Python 学习工作台">
      <aside className="course-panel" aria-label="课程导航">
        <p className="panel-kicker">Course Path</p>
        <h2>Python 基础路径</h2>
        <button className="lesson-item active" type="button" aria-current="step">
          第一段 Python 代码
        </button>
        <button className="lesson-item" type="button">
          函数与返回值
        </button>
        <button className="lesson-item" type="button">
          序列与循环
        </button>
      </aside>

      <section className="editor-panel" aria-label="代码工作区">
        <div className="editor-toolbar">
          <span>lesson.py</span>
          <button type="button">Run</button>
        </div>
        <textarea
          className="code-editor"
          aria-label="Python code editor"
          value={source}
          onChange={(event) => setSource(event.target.value)}
          spellCheck={false}
        />
        <div className="output-panel">
          <span>Output</span>
          <pre>等待运行...</pre>
        </div>
      </section>

      <aside className="lens-panel" aria-label="可视化镜头">
        <div className="lens-tabs" role="tablist" aria-label="Lens views">
          <button
            id="lens-tab-syntax"
            className="lens-tab active"
            type="button"
            role="tab"
            aria-selected="true"
            aria-controls="lens-panel-syntax"
            tabIndex={0}
          >
            Syntax
          </button>
          <button
            id="lens-tab-scope"
            className="lens-tab"
            type="button"
            role="tab"
            aria-selected="false"
            aria-controls="lens-panel-syntax"
            aria-disabled="true"
            disabled
            tabIndex={-1}
          >
            Scope
          </button>
          <button
            id="lens-tab-flow"
            className="lens-tab"
            type="button"
            role="tab"
            aria-selected="false"
            aria-controls="lens-panel-syntax"
            aria-disabled="true"
            disabled
            tabIndex={-1}
          >
            Flow
          </button>
        </div>
        <div id="lens-panel-syntax" role="tabpanel" aria-labelledby="lens-tab-syntax">
          <SyntaxStructurePanel source={source} />
        </div>
      </aside>
    </section>
  );
}
