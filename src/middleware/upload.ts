import { unlink } from "node:fs/promises";
import type { RequestHandler } from "express";
import multer from "multer";
import createError from "http-errors";
import logger from "../logger.ts";

const upload = multer({
  dest: "uploads/",
  fileFilter(_req, file, callback) {
    if (!file.mimetype.startsWith("image/")) {
      return callback(createError(400, "Only images are allowed"));
    }
    callback(null, true);
  },
}).single("image");

export const uploadPhoto: RequestHandler = (req, res, next) => {
  upload(req, res, (err) => {
    if (err) return next(err);

    const path = req.file?.path;
    if (path) {
      res.once("close", () => {
        unlink(path).catch((err) => logger.error({ err }, "Cannot remove temporary image"));
      });
    }

    if (req.is("multipart/form-data") && typeof req.body?.price === "string") {
      req.body.price = Number(req.body.price);
    }
    next();
  });
};
