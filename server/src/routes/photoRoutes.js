import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { uploadPhotos } from "../controllers/photoController.js";
import { uploadPhotos as parseUpload } from "../middleware/uploadMiddleware.js";
import { optionalAuth } from "../middleware/authMiddleware.js";

const router = Router({ mergeParams: true });

const uploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many uploads, please try again later" },
});

router.post("/", uploadLimiter, optionalAuth, parseUpload, uploadPhotos);

export default router;