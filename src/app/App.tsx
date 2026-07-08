import { Workbench } from "../features/workbench/Workbench";

export function App() {
  return (
    <main className="app-shell">
      <header className="app-topbar">
        <div>
          <p className="eyebrow">Personal Python Studio</p>
          <h1>Python Learning Studio</h1>
        </div>
        <div className="app-topbar-meta" aria-label="本地服务状态">
          <span className="app-status-dot" aria-hidden="true" />
          <span>本地工作区</span>
        </div>
      </header>
      <Workbench />
    </main>
  );
}
