import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FlowPanel } from "./FlowPanel";

function createFlowResponse() {
  return new Response(
    JSON.stringify({
      lens: "execution-flow",
      steps: [
        {
          id: "step.0",
          order: 1,
          kind: "function",
          label: "define function gc_content",
          detail: "gc_content(seq)",
          depth: 0,
          span: {
            start_line: 1,
            start_col: 0,
            end_line: 3,
            end_col: 24,
          },
        },
        {
          id: "step.1",
          order: 2,
          kind: "assignment",
          label: "assign gc",
          detail: 'seq.count("G") + seq.count("C")',
          depth: 1,
          span: {
            start_line: 2,
            start_col: 4,
            end_line: 2,
            end_col: 40,
          },
        },
        {
          id: "step.2",
          order: 3,
          kind: "return",
          label: "return gc / len(seq)",
          detail: null,
          depth: 1,
          span: {
            start_line: 3,
            start_col: 4,
            end_line: 3,
            end_col: 24,
          },
        },
      ],
      errors: [],
    }),
    { status: 200, headers: { "Content-Type": "application/json" } },
  );
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("FlowPanel", () => {
  it("renders ordered execution flow steps returned by the backend", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(createFlowResponse());

    render(<FlowPanel source={"def gc_content(seq):\n    gc = 1\n    return gc"} />);

    expect(await screen.findByRole("button", { name: /1 function define function gc_content/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /2 assignment assign gc/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /3 return return gc/ })).toBeInTheDocument();
  });

  it("marks the selected step and reports its source span", async () => {
    const user = userEvent.setup();
    const onSelectStep = vi.fn();
    vi.spyOn(globalThis, "fetch").mockResolvedValue(createFlowResponse());

    render(
      <FlowPanel
        source={"def gc_content(seq):\n    gc = 1\n    return gc"}
        selectedStepId="step.1"
        onSelectStep={onSelectStep}
      />,
    );

    const assignmentStep = await screen.findByRole("button", { name: /2 assignment assign gc/ });
    expect(assignmentStep).toHaveAttribute("aria-pressed", "true");

    await user.click(assignmentStep);

    expect(onSelectStep).toHaveBeenCalledWith({
      id: "step.1",
      span: {
        start_line: 2,
        start_col: 4,
        end_line: 2,
        end_col: 40,
      },
    });
  });

  it("reports preview spans while hovering flow steps", async () => {
    const user = userEvent.setup();
    const onPreviewStep = vi.fn();
    vi.spyOn(globalThis, "fetch").mockResolvedValue(createFlowResponse());

    render(
      <FlowPanel
        source={"def gc_content(seq):\n    gc = 1\n    return gc"}
        onPreviewStep={onPreviewStep}
      />,
    );

    const returnStep = await screen.findByRole("button", { name: /3 return return gc/ });

    await user.hover(returnStep);

    expect(onPreviewStep).toHaveBeenCalledWith({
      start_line: 3,
      start_col: 4,
      end_line: 3,
      end_col: 24,
    });

    await user.unhover(returnStep);

    expect(onPreviewStep).toHaveBeenLastCalledWith(null);
  });

  it("posts the current source to the execution flow endpoint", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(createFlowResponse());
    const source = "print('hello')";

    render(<FlowPanel source={source} />);

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledTimes(1);
    });

    expect(fetchSpy).toHaveBeenCalledWith("http://127.0.0.1:8765/api/visualizations/execution-flow", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ source }),
    });
  });

  it("renders parse errors returned by the backend", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          lens: "execution-flow",
          steps: [],
          errors: [{ message: "invalid syntax", line: 1, offset: 12 }],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );

    render(<FlowPanel source="def broken(:" />);

    await waitFor(() => {
      expect(screen.getByText("invalid syntax")).toBeInTheDocument();
    });
  });
});
