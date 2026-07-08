import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ScopePanel } from "./ScopePanel";

function createScopeResponse() {
  return new Response(
    JSON.stringify({
      lens: "scope",
      scopes: [
        {
          id: "module",
          kind: "module",
          name: "module",
          span: null,
          symbols: [],
        },
        {
          id: "function.gc_content",
          kind: "function",
          name: "gc_content",
          span: {
            start_line: 1,
            start_col: 0,
            end_line: 3,
            end_col: 24,
          },
          symbols: [
            {
              name: "seq",
              role: "parameter",
              span: {
                start_line: 1,
                start_col: 15,
                end_line: 1,
                end_col: 18,
              },
              detail: null,
            },
            {
              name: "gc",
              role: "assignment",
              span: {
                start_line: 2,
                start_col: 4,
                end_line: 2,
                end_col: 6,
              },
              detail: null,
            },
          ],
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

describe("ScopePanel", () => {
  it("renders static scope symbols returned by the backend", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(createScopeResponse());

    render(<ScopePanel source={"def gc_content(seq):\n    gc = 1\n    return gc"} />);

    const functionScope = await screen.findByRole("group", { name: "function gc_content" });
    expect(functionScope).toHaveTextContent("gc_content");
    expect(within(functionScope).getByText("seq")).toBeInTheDocument();
    expect(within(functionScope).getByText("parameter")).toBeInTheDocument();
    expect(within(functionScope).getByText("gc")).toBeInTheDocument();
    expect(within(functionScope).getByText("assignment")).toBeInTheDocument();
  });

  it("marks the selected symbol and reports its source span", async () => {
    const user = userEvent.setup();
    const onSelectSymbol = vi.fn();
    vi.spyOn(globalThis, "fetch").mockResolvedValue(createScopeResponse());

    render(
      <ScopePanel
        source={"def gc_content(seq):\n    gc = 1\n    return gc"}
        selectedSymbolId="function.gc_content:seq:parameter:0"
        onSelectSymbol={onSelectSymbol}
      />,
    );

    const seqSymbol = await screen.findByRole("button", { name: /seq parameter/ });
    expect(seqSymbol).toHaveAttribute("aria-pressed", "true");

    await user.click(seqSymbol);

    expect(onSelectSymbol).toHaveBeenCalledWith({
      id: "function.gc_content:seq:parameter:0",
      span: {
        start_line: 1,
        start_col: 15,
        end_line: 1,
        end_col: 18,
      },
    });
  });

  it("reports preview spans while hovering symbols", async () => {
    const user = userEvent.setup();
    const onPreviewSymbol = vi.fn();
    vi.spyOn(globalThis, "fetch").mockResolvedValue(createScopeResponse());

    render(
      <ScopePanel
        source={"def gc_content(seq):\n    gc = 1\n    return gc"}
        onPreviewSymbol={onPreviewSymbol}
      />,
    );

    const gcSymbol = await screen.findByRole("button", { name: /gc assignment/ });

    await user.hover(gcSymbol);

    expect(onPreviewSymbol).toHaveBeenCalledWith({
      start_line: 2,
      start_col: 4,
      end_line: 2,
      end_col: 6,
    });

    await user.unhover(gcSymbol);

    expect(onPreviewSymbol).toHaveBeenLastCalledWith(null);
  });

  it("posts the current source to the scope endpoint", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(createScopeResponse());
    const source = "name = 'Ada'";

    render(<ScopePanel source={source} />);

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledTimes(1);
    });

    expect(fetchSpy).toHaveBeenCalledWith("http://127.0.0.1:8765/api/visualizations/scope", {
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
          lens: "scope",
          scopes: [
            {
              id: "module",
              kind: "module",
              name: "module",
              span: null,
              symbols: [],
            },
          ],
          errors: [{ message: "invalid syntax", line: 1, offset: 12 }],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );

    render(<ScopePanel source="def broken(:" />);

    await waitFor(() => {
      expect(screen.getByText("Python 作用域需要先修正语法")).toBeInTheDocument();
    });
    expect(screen.getByText("invalid syntax")).toBeInTheDocument();
    expect(screen.getByText("第 1 行，第 12 列")).toBeInTheDocument();
  });
});
