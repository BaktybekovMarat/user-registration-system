import { rateLimit } from "express-rate-limit";
export const registrationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: {
    success: false,
    error: "TOO_MANY_REQUESTS",
    message: "Too many registration attempts",
  },
  standardHeaders: true,
  legacyHeaders: false,
});
export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: {
    success: false,
    error: "TOO_MANY_REQUESTS",
    message: "Too many login attempts, please try again later",
  },
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
});
