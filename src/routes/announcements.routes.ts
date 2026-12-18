import { Router } from "express";
import { create, getById, list, remove, update } from "../controllers/announcements.controller.ts";
import { authenticate } from "../middleware/authenticate.ts";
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
router.post("/", authenticate, validateBody(announcementSchema), create);
router.patch("/:id", authenticate, validateParams(paramsSchema), validateBody(updateSchema), update);
router.delete("/:id", authenticate, validateParams(paramsSchema), remove);

export default router;
