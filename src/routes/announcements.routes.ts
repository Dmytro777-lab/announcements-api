import { Router } from "express";
import { create, getById, list, remove, update } from "../controllers/announcements.controller.ts";
import { authenticate } from "../middleware/authenticate.ts";
import { uploadPhoto } from "../middleware/upload.ts";
import { validateBody, validateParams, validateQuery } from "../middleware/validate.ts";
import {
  announcementSchema,
  paramsSchema,
  querySchema,
  updateSchema,
} from "../validators/announcements.validator.ts";

const router = Router();

router.get("/", validateQuery(querySchema), list);
router.get("/:id", validateParams(paramsSchema), getById);
router.post("/", authenticate, uploadPhoto, validateBody(announcementSchema), create);
router.patch("/:id", authenticate, validateParams(paramsSchema), uploadPhoto, validateBody(updateSchema), update);
router.delete("/:id", authenticate, validateParams(paramsSchema), remove);

export default router;
