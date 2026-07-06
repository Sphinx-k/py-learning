import type { SyntaxTreeResponse } from "./types";

const metaEnv = (import.meta as ImportMeta & { env?: { VITE_API_BASE_URL?: string } }).env;
const API_BASE_URL = metaEnv?.VITE_API_BASE_URL ?? "http://127.0.0.1:8765";

export async function fetchSyntaxStructure(source: string): Promise<SyntaxTreeResponse> {
  const response = await fetch(`${API_BASE_URL}/api/visualizations/syntax-structure`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ source }),
  });

  if (!response.ok) {
    throw new Error(`Syntax structure request failed with ${response.status}`);
  }

  return response.json() as Promise<SyntaxTreeResponse>;
}
