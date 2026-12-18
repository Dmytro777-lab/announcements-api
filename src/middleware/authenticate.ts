import "dotenv/config";
import type { RequestHandler } from "express";
import { randomUUID } from "node:crypto";
import jwt from "jsonwebtoken";

declare global {
  namespace Express {
    interface Request {
      user: { sub: number };
    }
  }
}

const secret = process.env.JWT_SECRET!;
if (!secret) throw new Error("JWT_SECRET is required");

export function createTokens(userId: number) {
  const accessToken = jwt.sign({ sub: userId, type: "access" }, secret, {
    expiresIn: "15m",
    jwtid: randomUUID(),
  });
  const refreshToken = jwt.sign({ sub: userId, type: "refresh" }, secret, {
    expiresIn: "7d",
    jwtid: randomUUID(),
  });

  return { accessToken, refreshToken };
}

export function verifyToken(token: string, type: "access" | "refresh") {
  try {
    const payload = jwt.verify(token, secret, { algorithms: ["HS256"] });
    if (typeof payload === "string" || payload.type !== type) return null;

    const sub = Number(payload.sub);
    if (!Number.isInteger(sub) || sub < 1) return null;
    return { ...payload, sub };
  } catch {
    return null;
  }
}

export const authenticate: RequestHandler = (req, res, next) => {
  const match = req.headers.authorization?.match(/^Bearer (\S+)$/i);
  const user = match && verifyToken(match[1], "access");

  if (!user) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  req.user = user;
  next();
};
