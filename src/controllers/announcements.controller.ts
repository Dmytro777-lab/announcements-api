import type { RequestHandler } from "express";
import { v2 as cloudinary } from "cloudinary";
import createError from "http-errors";
import prisma from "../../prisma/client.ts";
import logger from "../logger.ts";
import { userFields } from "./auth.controller.ts";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

async function uploadImage(file: Express.Multer.File) {
  const image = await cloudinary.uploader.upload(file.path, { folder: "announcements" });
  logger.info({ imageId: image.public_id }, "Photo uploaded");
  return image.secure_url;
}

const fields = {
  id: true,
  title: true,
  description: true,
  price: true,
  category: true,
  imageUrl: true,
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
  const imageUrl = req.file ? await uploadImage(req.file) : undefined;
  const announcement = await prisma.announcement.create({
    data: { ...res.locals.body, userId: req.user.sub, imageUrl },
    select: fields,
  });

  logger.info({ announcementId: announcement.id, userId: req.user.sub }, "Announcement created");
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
  const data = res.locals.body;
  if (!req.file && !Object.keys(data).length) {
    res.status(400).json({ error: "Validation failed", details: ["Provide at least one field"] });
    return;
  }

  await checkOwner(id, req.user.sub);
  if (req.file) data.imageUrl = await uploadImage(req.file);

  const announcement = await prisma.announcement.update({
    where: { id },
    data,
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
