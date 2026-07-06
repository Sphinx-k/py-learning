import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { App } from "./App";

describe("App", () => {
  it("renders the three-column workbench", () => {
    render(<App />);

    expect(screen.getByText("Python Learning Studio")).toBeInTheDocument();
    expect(screen.getByRole("complementary", { name: "课程导航" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "代码工作区" })).toBeInTheDocument();
    expect(screen.getByRole("complementary", { name: "可视化镜头" })).toBeInTheDocument();
  });
});
