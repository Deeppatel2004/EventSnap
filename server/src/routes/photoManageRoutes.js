import { Router } from "express";
import { deletePhoto } from "../controllers/photoController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = Router();

router.delete("/:photoId", protect, deletePhoto);

export default router;