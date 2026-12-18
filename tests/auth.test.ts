import { expect, test, vi } from "vitest";
import { createTokens, verifyToken } from "../src/middleware/authenticate.ts";

test("both tokens identify the user", () => {
  const { accessToken, refreshToken } = createTokens(12);
  expect(verifyToken(accessToken, "access")?.sub).toBe(12);
  expect(verifyToken(refreshToken, "refresh")?.sub).toBe(12);
});

test("access and refresh tokens cannot replace each other", () => {
  const { accessToken, refreshToken } = createTokens(12);
  expect(verifyToken(refreshToken, "access")).toBeNull();
  expect(verifyToken(accessToken, "refresh")).toBeNull();
});

test("access expires after 15 minutes and refresh after 7 days", () => {
  vi.useFakeTimers();
  try {
    const { accessToken, refreshToken } = createTokens(12);
    const start = Date.now();
    vi.setSystemTime(start + 15 * 60 * 1000);
    expect(verifyToken(accessToken, "access")).toBeNull();
    expect(verifyToken(refreshToken, "refresh")?.sub).toBe(12);

    vi.setSystemTime(start + 7 * 24 * 60 * 60 * 1000);
    expect(verifyToken(refreshToken, "refresh")).toBeNull();
  } finally {
    vi.useRealTimers();
  }
});

test("the same user receives different refresh tokens", () => {
  expect(createTokens(12).refreshToken).not.toBe(createTokens(12).refreshToken);
});
