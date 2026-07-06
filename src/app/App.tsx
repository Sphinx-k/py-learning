import { Workbench } from "../features/workbench/Workbench";

export function App() {
  return (
    <main className="app-shell">
      <header className="app-topbar">
        <div>
          <p className="eyebrow">Personal Python Studio</p>
          <h1>Python Learning Studio</h1>
        </div>
      </header>
      <Workbench />
    </main>
  );
}
