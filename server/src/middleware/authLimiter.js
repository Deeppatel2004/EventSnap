import { rateLimit } from "express-rate-limit";

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many attempts, please try again later" },
  // Vitest sets NODE_ENV=test, so tests that register many users are not throttled
  skip: () => process.env.NODE_ENV === "test",
});