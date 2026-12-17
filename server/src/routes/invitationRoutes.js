import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { validateInvitation, revokeInvitation } from "../controllers/invitationController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = Router();

const publicLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many requests, please try again later" },
});

router.get("/:token", publicLimiter, validateInvitation);
router.delete("/:invitationId", protect, revokeInvitation);

export default router;