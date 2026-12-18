import type { RequestHandler } from "express";
import createError from "http-errors";
import prisma from "../../prisma/client.ts";
import { userFields } from "./auth.controller.ts";

const fields = {
  id: true,
  title: true,
  description: true,
  price: true,
  category: true,
  createdAt: true,
  updatedAt: true,
  user: { select: userFields },
};

export const list: RequestHandler = async (_req, res) => {
  const { search, sort, page } = res.locals.query;
  const perPage = 10;
  const order = sort === "oldest" ? "asc" : "desc";
  const term = search?.replace(/[\\%_]/g, "\\$&");
  const where = term
    ? { title: { contains: term, mode: "insensitive" as const } }
    : {};

  const [data, total] = await prisma.$transaction([
    prisma.announcement.findMany({
      where,
      select: fields,
      orderBy: [{ createdAt: order }, { id: order }],
      skip: (page - 1) * perPage,
      take: perPage,
    }),
    prisma.announcement.count({ where }),
  ]);

  res.json({
    data,
    pagination: { total, page, totalPages: Math.ceil(total / perPage), perPage },
  });
};

export const getById: RequestHandler = async (_req, res) => {
  const { id } = res.locals.params;
  const announcement = await prisma.announcement.findUnique({
    where: { id },
    select: fields,
  });
  if (!announcement) throw createError(404, "Announcement not found");

  res.json(announcement);
};

export const create: RequestHandler = async (req, res) => {
  const announcement = await prisma.announcement.create({
    data: { ...res.locals.body, userId: req.user.sub },
    select: fields,
  });

  res.status(201).json(announcement);
};

async function checkOwner(id: number, userId: number) {
  const announcement = await prisma.announcement.findUnique({
    where: { id },
    select: { userId: true },
  });
  if (!announcement) throw createError(404, "Announcement not found");
  if (announcement.userId !== userId) throw createError(403, "Access denied");
}

export const update: RequestHandler = async (req, res) => {
  const { id } = res.locals.params;
  await checkOwner(id, req.user.sub);

  const announcement = await prisma.announcement.update({
    where: { id },
    data: res.locals.body,
    select: fields,
  });

  res.json(announcement);
};

export const remove: RequestHandler = async (req, res) => {
  const { id } = res.locals.params;
  await checkOwner(id, req.user.sub);

  await prisma.announcement.delete({ where: { id } });
  res.status(204).end();
};
