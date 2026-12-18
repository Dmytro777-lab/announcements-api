import { randomUUID } from "node:crypto";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    globals: true,
    env: { JWT_SECRET: randomUUID() },
  },
});
