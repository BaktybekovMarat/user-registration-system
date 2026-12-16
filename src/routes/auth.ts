import express, { Request, Response, NextFunction } from "express";
import { registrationValidation } from "../middleware/authValidation";
import { registrationLimiter, loginLimiter } from "../middleware/loginLimiter";
import { body, validationResult } from "express-validator";
import {
  getProfile,
  login,
  register,
  resendVerification,
  updateProfile,
  verifyEmail,
} from "../services/registrationService";
import jwt from "jsonwebtoken";
import { env } from "../config/config";

const router = express.Router();

function authenticateToken(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;

  if (!authHeader?.startsWith("Bearer ")) {
    return res.status(401).json({
      success: false,
      error: "Access denied",
    });
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = jwt.verify(token, env.jwtSecret);

    if (typeof decoded === "string" || typeof decoded.userId !== "string") {
      return res.status(401).json({
        success: false,
        error: "Invalid token",
      });
    }

    res.locals.userId = decoded.userId;

    next();
  } catch {
    return res.status(401).json({
      success: false,
      error: "Invalid or expired token",
    });
  }
}

router.post(
  "/register",
  registrationLimiter,
  registrationValidation,
  async (req: Request, res: Response) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res
        .status(400)
        .json({ errors: errors.array().map((error) => error.msg) });
    }
    const result = await register(req.body);
    if (!result.success) {
      return res.status(409).json(result);
    }
    return res.status(201).json(result);
  },
);

router.get("/verify-email", async (req: Request, res: Response) => {
  const token = req.query.token;

  if (typeof token !== "string" || !token.trim()) {
    return res.status(400).json({
      success: false,
      error: "Invalid data",
    });
  }
  const result = await verifyEmail(token);

  if (!result.success) {
    return res.status(400).json(result);
  }
  return res.status(200).json(result);
});

router.post(
  "/resend-verification",
  body("email")
    .isString()
    .bail()
    .trim()
    .toLowerCase()
    .isEmail()
    .withMessage("Invalid email address"),
  async (req: Request, res: Response) => {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
      return res.status(400).json({
        errors: errors.array().map((error) => error.msg),
      });
    }

    const result = await resendVerification(req.body.email);

    if (!result.success) {
      if (result.code === "USER_NOT_FOUND") {
        return res.status(404).json(result);
      }

      if (result.code === "EMAIL_ALREADY_VERIFIED") {
        return res.status(409).json(result);
      }
      return res.status(500).json({
        success: false,
        error: "Internal Server Error",
      });
    }

    return res.status(200).json(result);
  },
);

router.post(
  "/login",
  loginLimiter,
  [
    body("email").isString().bail().trim().toLowerCase().isEmail(),

    body("password").isString().bail().notEmpty().hide(),
  ],
  async (req: Request, res: Response) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        errors: errors.array().map((error) => error.msg),
      });
    }

    const result = await login(req.body.email, req.body.password);
    if (!result.success) {
      if (result.code === "INVALID_CREDENTIALS") {
        return res.status(401).json(result);
      }
      if (result.code === "ACCOUNT_LOCKED") {
        return res.status(423).json(result);
      }
      if (result.code === "EMAIL_NOT_VERIFIED") {
        return res.status(403).json(result);
      }

      return res.status(500).json({
        success: false,
        error: "Internal Server Error",
      });
    }

    return res.status(200).json(result);
  },
);

router.patch(
  "/profile",
  authenticateToken,
  [
    body("firstName")
      .optional()
      .isString()
      .bail()
      .trim()
      .isLength({ min: 2, max: 20 })
      .withMessage("First name must be 2-20 characters"),

    body("lastName")
      .optional()
      .isString()
      .bail()
      .trim()
      .isLength({ min: 2, max: 20 })
      .withMessage("Last name must be 2-20 characters"),

    body("bio")
      .optional()
      .isString()
      .bail()
      .trim()
      .isLength({ max: 200 })
      .withMessage("Bio must not exceed 200 characters"),
  ],
  async (req: Request, res: Response) => {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array().map((error) => error.msg),
      });
    }

    const userId = res.locals.userId;
    const result = await updateProfile(userId, req.body);

    if (!result.success) {
      return res.status(404).json(result);
    }

    return res.status(200).json(result);
  },
);
router.get(
  "/profile",
  authenticateToken,
  async (req: Request, res: Response) => {
    const userId = res.locals.userId;
    const result = await getProfile(userId);
    if (!result.success) {
      return res.status(404).json(result);
    }
    return res.status(200).json(result);
  },
);

export default router;
