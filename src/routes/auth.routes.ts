import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { login, logout, me, refresh, register } from "../controllers/auth.controller.ts";
import { authenticate } from "../middleware/authenticate.ts";
import { validateBody } from "../middleware/validate.ts";
import { loginSchema, registerSchema } from "../validators/auth.validator.ts";

const router = Router();

router.use(rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  message: { error: "Too many requests, please try again later" },
}));

router.post("/register", validateBody(registerSchema), register);
router.post("/login", validateBody(loginSchema), login);
router.post("/refresh", refresh);
router.post("/logout", authenticate, logout);
router.get("/me", authenticate, me);

export default router;
