import multer from "multer";
import ApiError from "../utils/ApiError.js";

export const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB per photo
export const MAX_FILES = 10; // per request

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/heic"];

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE, files: MAX_FILES },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_TYPES.includes(file.mimetype)) {
      return cb(new ApiError(400, "Only JPEG, PNG, WebP or HEIC images are allowed"));
    }
    cb(null, true);
  },
});

// Wrap multer so its errors become clean ApiErrors
export const uploadPhotos = (req, res, next) => {
  upload.array("photos", MAX_FILES)(req, res, (err) => {
    if (!err) return next();
    if (err.code === "LIMIT_FILE_SIZE") {
      return next(new ApiError(400, "Each photo must be 10 MB or smaller"));
    }
    if (err.code === "LIMIT_FILE_COUNT" || err.code === "LIMIT_UNEXPECTED_FILE") {
      return next(new ApiError(400, `You can upload up to ${MAX_FILES} photos at a time`));
    }
    next(err);
  });
};