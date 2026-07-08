import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

if (process.env.VITEST) {
  process.env.NODE_ENV = "test";
}

const testExclude = [
  "**/node_modules/**",
  "**/dist/**",
  "backend/**",
  "src-tauri/**",
  ".codex-logs/**",
  ".worktrees/**"
];

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
    watch: {
      ignored: ["**/src-tauri/**", "**/backend/**"]
    }
  },
  test: {
    environment: "jsdom",
    exclude: testExclude,
    setupFiles: ["./src/test/setup.ts"],
    globals: true
  }
});
