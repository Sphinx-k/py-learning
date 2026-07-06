import { render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SyntaxStructurePanel } from "./SyntaxStructurePanel";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("SyntaxStructurePanel", () => {
  it("renders syntax nodes returned by the backend", async () => {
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
                children: [],
              },
            ],
          },
          errors: [],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );

    render(<SyntaxStructurePanel source={"def gc_content(seq):\n    return 0"} />);

    await waitFor(() => {
      expect(screen.getByText("function gc_content")).toBeInTheDocument();
    });
  });
});
