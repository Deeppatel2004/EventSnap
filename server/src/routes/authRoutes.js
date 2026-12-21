import { Router } from "express";
import { register, login, getMe } from "../controllers/authController.js";
import validate from "../middleware/validateMiddleware.js";
import { protect } from "../middleware/authMiddleware.js";
import { authLimiter } from "../middleware/authLimiter.js";
import { registerSchema, loginSchema } from "../validators/authValidators.js";

const router = Router();

router.post("/register", authLimiter, validate(registerSchema), register);
router.post("/login", authLimiter, validate(loginSchema), login);
router.get("/me", protect, getMe);

export default router;