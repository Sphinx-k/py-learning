import { render, screen, waitFor } from "@testing-library/react";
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

    expect(screen.getByText(/syntax structure/i)).toBeInTheDocument();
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
      expect(screen.getByText("Parse error")).toBeInTheDocument();
    });

    expect(screen.getByText("unexpected EOF while parsing")).toBeInTheDocument();
  });

  it("renders backend errors when the request fails", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response("server down", { status: 503, statusText: "Service Unavailable" }),
    );

    render(<SyntaxStructurePanel source="print('hello')" />);

    await waitFor(() => {
      expect(screen.getByText(/backend/i)).toBeInTheDocument();
    });

    expect(screen.getByText(/503/)).toBeInTheDocument();
  });
});
