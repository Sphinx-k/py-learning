import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SyntaxStructurePanel } from "./SyntaxStructurePanel";

function createSyntaxResponse({
  label = "module",
  errors = [],
}: {
  label?: string;
  errors?: Array<{ message: string; line: number | null; offset: number | null }>;
} = {}) {
  return new Response(
    JSON.stringify({
      lens: "syntax-structure",
      root: {
        id: "module",
        kind: "Module",
        label,
        detail: null,
        span: null,
        children: [
          {
            id: "module.0",
            kind: "FunctionDef",
            label: "function gc_content",
            detail: null,
            span: null,
            children: [],
          },
        ],
      },
      errors,
    }),
    { status: 200, headers: { "Content-Type": "application/json" } },
  );
}

function deferredResponse() {
  let resolve!: (value: Response) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<Response>((res, rej) => {
    resolve = res;
    reject = rej;
  });

  return { promise, resolve, reject };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("SyntaxStructurePanel", () => {
  it("renders syntax nodes returned by the backend", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(createSyntaxResponse());

    render(<SyntaxStructurePanel source={"def gc_content(seq):\n    return 0"} />);

    await waitFor(() => {
      expect(screen.getByText("function gc_content")).toBeInTheDocument();
    });
  });

  it("marks syntax nodes with depth data for compact drawer styling", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          lens: "syntax-structure",
          root: {
            id: "module",
            kind: "Module",
            label: "module",
            detail: null,
            span: null,
            children: [
              {
                id: "module.0",
                kind: "FunctionDef",
                label: "function gc_content",
                detail: null,
                span: null,
                children: [
                  {
                    id: "module.0.args",
                    kind: "arguments",
                    label: "arguments",
                    detail: null,
                    span: null,
                    children: [],
                  },
                ],
              },
            ],
          },
          errors: [],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );

    render(<SyntaxStructurePanel source={"def gc_content(seq):\n    return 0"} />);

    const tree = await screen.findByRole("tree", { name: "语法结构树" });
    expect(tree).toHaveClass("syntax-tree compact");
    expect(screen.getByText("module").closest(".syntax-node")).toHaveAttribute("data-depth", "0");
    expect(screen.getByText("function gc_content").closest(".syntax-node")).toHaveAttribute(
      "data-depth",
      "1",
    );
    expect(screen.getAllByText("arguments")[1].closest(".syntax-node")).toHaveAttribute(
      "data-depth",
      "2",
    );
  });

  it("marks the selected syntax node and reports its source span", async () => {
    const user = userEvent.setup();
    const onSelectNode = vi.fn();
    const span = {
      start_line: 1,
      start_col: 0,
      end_line: 2,
      end_col: 12,
    };
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          lens: "syntax-structure",
          root: {
            id: "module",
            kind: "Module",
            label: "module",
            detail: null,
            span: null,
            children: [
              {
                id: "module.0",
                kind: "FunctionDef",
                label: "function gc_content",
                detail: null,
                span,
                children: [],
              },
            ],
          },
          errors: [],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );

    render(
      <SyntaxStructurePanel
        source={"def gc_content(seq):\n    return 0"}
        selectedNodeId="module.0"
        onSelectNode={onSelectNode}
      />,
    );

    const functionNode = (await screen.findByText("function gc_content")).closest(".syntax-node");
    expect(functionNode).not.toBeNull();
    expect(functionNode).toHaveAttribute("aria-selected", "true");

    await user.click(functionNode as HTMLElement);

    expect(onSelectNode).toHaveBeenCalledWith({ id: "module.0", span });
  });

  it("reports preview spans while hovering syntax nodes", async () => {
    const user = userEvent.setup();
    const onPreviewNode = vi.fn();
    const span = {
      start_line: 1,
      start_col: 0,
      end_line: 2,
      end_col: 12,
    };
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          lens: "syntax-structure",
          root: {
            id: "module",
            kind: "Module",
            label: "module",
            detail: null,
            span: null,
            children: [
              {
                id: "module.0",
                kind: "FunctionDef",
                label: "function gc_content",
                detail: null,
                span,
                children: [],
              },
            ],
          },
          errors: [],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );

    render(
      <SyntaxStructurePanel
        source={"def gc_content(seq):\n    return 0"}
        onPreviewNode={onPreviewNode}
      />,
    );

    const functionNode = (await screen.findByText("function gc_content")).closest(".syntax-node");
    expect(functionNode).not.toBeNull();

    await user.hover(functionNode as HTMLElement);

    expect(onPreviewNode).toHaveBeenCalledWith(span);

    await user.unhover(functionNode as HTMLElement);

    expect(onPreviewNode).toHaveBeenLastCalledWith(null);
  });

  it("posts the current source to the syntax structure endpoint", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(createSyntaxResponse());
    const source = "print('hello')";

    render(<SyntaxStructurePanel source={source} />);

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledTimes(1);
    });

    expect(fetchSpy).toHaveBeenCalledWith(
      "http://127.0.0.1:8765/api/visualizations/syntax-structure",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ source }),
      },
    );
  });

  it("shows loading for the latest source while a new request is pending", async () => {
    const firstRequest = deferredResponse();
    const secondRequest = deferredResponse();
    vi.spyOn(globalThis, "fetch")
      .mockReturnValueOnce(firstRequest.promise)
      .mockReturnValueOnce(secondRequest.promise);

    const { rerender } = render(<SyntaxStructurePanel source="print('first')" />);

    firstRequest.resolve(createSyntaxResponse({ label: "first module" }));

    await waitFor(() => {
      expect(screen.getByText("first module")).toBeInTheDocument();
    });

    rerender(<SyntaxStructurePanel source="print('second')" />);

    expect(screen.getByText("正在分析代码结构")).toBeInTheDocument();
    expect(screen.queryByText("first module")).not.toBeInTheDocument();

    secondRequest.resolve(createSyntaxResponse({ label: "second module" }));

    await waitFor(() => {
      expect(screen.getByText("second module")).toBeInTheDocument();
    });
  });

  it("renders parse errors returned by the backend", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      createSyntaxResponse({
        errors: [{ message: "unexpected EOF while parsing", line: 1, offset: 4 }],
      }),
    );

    render(<SyntaxStructurePanel source="def" />);

    await waitFor(() => {
      expect(screen.getByText("Python 语法需要修正")).toBeInTheDocument();
    });

    expect(screen.getByText("unexpected EOF while parsing")).toBeInTheDocument();
    expect(screen.getByText("第 1 行，第 4 列")).toBeInTheDocument();
  });

  it("renders backend errors when the request fails", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response("server down", { status: 503, statusText: "Service Unavailable" }),
    );

    render(<SyntaxStructurePanel source="print('hello')" />);

    await waitFor(() => {
      expect(screen.getByText("本地分析服务暂不可用")).toBeInTheDocument();
    });

    expect(screen.getByText(/503/)).toBeInTheDocument();
  });

  it("renders an empty state when the backend returns no syntax children", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          lens: "syntax-structure",
          root: {
            id: "module",
            kind: "Module",
            label: "module",
            detail: null,
            span: null,
            children: [],
          },
          errors: [],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );

    render(<SyntaxStructurePanel source="" />);

    await waitFor(() => {
      expect(screen.getByText("还没有可展示的结构")).toBeInTheDocument();
    });
  });
});
