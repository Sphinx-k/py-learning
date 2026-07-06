import "./Workbench.css";

const starterCode = `def gc_content(seq):
    gc = seq.count("G") + seq.count("C")
    return gc / len(seq)
`;

export function Workbench() {
  return (
    <section className="workbench" aria-label="Python 学习工作台">
      <aside className="course-panel" aria-label="课程导航">
        <p className="panel-kicker">Course Path</p>
        <h2>Python 基础路径</h2>
        <button className="lesson-item active" type="button">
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
          defaultValue={starterCode}
          spellCheck={false}
        />
        <div className="output-panel">
          <span>Output</span>
          <pre>等待运行...</pre>
        </div>
      </section>

      <aside className="lens-panel" aria-label="可视化镜头">
        <div className="lens-tabs">
          <button className="active" type="button">
            Syntax
          </button>
          <button type="button" disabled>
            Scope
          </button>
          <button type="button" disabled>
            Flow
          </button>
        </div>
        <div className="lens-empty">syntax structure lens 会在下一步接入 backend。</div>
      </aside>
    </section>
  );
}
