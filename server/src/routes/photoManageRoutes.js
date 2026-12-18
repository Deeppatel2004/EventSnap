import { Router } from "express";
import { deletePhoto, setPhotoModeration } from "../controllers/photoController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = Router();

router.delete("/:photoId", protect, deletePhoto);
router.patch("/:photoId/moderation", protect, setPhotoModeration);

export default router;