import type { RequestHandler } from "express";
import bcrypt from "bcrypt";
import createError from "http-errors";
import prisma from "../../prisma/client.ts";
import logger from "../logger.ts";
import { createTokens, verifyToken } from "../middleware/authenticate.ts";
import { refreshSchema } from "../validators/auth.validator.ts";

export const userFields = { id: true, username: true, email: true, name: true };

export const register: RequestHandler = async (_req, res) => {
  const { username, email, password, name } = res.locals.body;
  const existing = await prisma.user.findFirst({
    where: { OR: [{ username }, { email }] },
    select: { id: true },
  });
  if (existing) throw createError(409, "Username or email already taken");

  const hash = await bcrypt.hash(password, 10);
  const result = await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: { username, email, password: hash, name },
      select: userFields,
    });
    const tokens = createTokens(user.id);
    await tx.refreshToken.create({
      data: { userId: user.id, token: tokens.refreshToken },
    });
    return { user, ...tokens };
  });

  logger.info({ userId: result.user.id }, "User registered");
  res.status(201).json(result);
};

export const login: RequestHandler = async (_req, res) => {
  const { username, password } = res.locals.body;
  const account = await prisma.user.findUnique({
    where: { username },
    select: { ...userFields, password: true },
  });

  if (!account || !(await bcrypt.compare(password, account.password))) {
    throw createError(401, "Invalid credentials");
  }

  const { password: hash, ...user } = account;
  const tokens = createTokens(user.id);
  await prisma.refreshToken.upsert({
    where: { userId: user.id },
    update: { token: tokens.refreshToken },
    create: { userId: user.id, token: tokens.refreshToken },
  });

  logger.info({ userId: user.id }, "User logged in");
  res.json({ user, ...tokens });
};

export const refresh: RequestHandler = async (req, res) => {
  const result = refreshSchema.safeParse(req.body);
  if (!result.success) throw createError(401, "Invalid refresh token");

  const token = result.data.refreshToken;
  const user = verifyToken(token, "refresh");
  if (!user) throw createError(401, "Invalid refresh token");

  const tokens = createTokens(user.sub);
  await prisma.$transaction(async (tx) => {
    const removed = await tx.refreshToken.deleteMany({
      where: { token, userId: user.sub },
    });
    if (!removed.count) throw createError(401, "Invalid refresh token");

    await tx.refreshToken.create({
      data: { userId: user.sub, token: tokens.refreshToken },
    });
  });

  res.json(tokens);
};

export const logout: RequestHandler = async (req, res) => {
  await prisma.refreshToken.deleteMany({ where: { userId: req.user.sub } });
  res.status(204).end();
};

export const me: RequestHandler = async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user.sub },
    select: { ...userFields, createdAt: true },
  });
  if (!user) throw createError(401, "Unauthorized");

  res.json(user);
};
