import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { App } from "./App";

describe("App", () => {
  it("renders the task 6 workbench mvp state", () => {
    render(<App />);

    expect(screen.getByText("Python Learning Studio")).toBeInTheDocument();
    expect(screen.getByRole("region", { name: /python .*工作台/i })).toBeInTheDocument();
    expect(screen.getByRole("complementary", { name: /课程导航/i })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: /代码工作区/i })).toBeInTheDocument();
    expect(screen.getByRole("complementary", { name: /可视化镜头/i })).toBeInTheDocument();

    const tablist = screen.getByRole("tablist", { name: /lens views/i });
    const syntaxTab = within(tablist).getByRole("tab", { name: "Syntax" });
    const scopeTab = within(tablist).getByRole("tab", { name: "Scope" });
    const flowTab = within(tablist).getByRole("tab", { name: "Flow" });

    expect(syntaxTab).toHaveAttribute("aria-selected", "true");
    expect(scopeTab).toHaveAttribute("aria-selected", "false");
    expect(scopeTab).toBeDisabled();
    expect(flowTab).toHaveAttribute("aria-selected", "false");
    expect(flowTab).toBeDisabled();

    expect(screen.getByRole("button", { name: /python/i })).toHaveAttribute(
      "aria-current",
      "step",
    );
    expect(screen.getByRole("textbox", { name: /python code editor/i })).toHaveValue(`def gc_content(seq):
    gc = seq.count("G") + seq.count("C")
    return gc / len(seq)
`);
    expect(screen.getByText("Output")).toBeInTheDocument();
    expect(screen.getByText(/等待运行|waiting to run/i)).toBeInTheDocument();
  });
});
