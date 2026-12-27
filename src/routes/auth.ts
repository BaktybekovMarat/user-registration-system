import express, { Request, Response } from "express";
import { registrationValidation } from "../middleware/authValidation.js";
import { registrationLimiter, loginLimiter } from "../middleware/loginLimiter.js";
import { body, validationResult } from "express-validator";
import {
  login,
  logout,
  refresh,
  register,
  resendVerification,
  verifyEmail,
} from "../services/registrationService.js";

const router = express.Router();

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
    body("emailOrUsername").isString().bail().trim().notEmpty().toLowerCase(),

    body("password").isString().bail().notEmpty().hide(),
  ],
  async (req: Request, res: Response) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        errors: errors.array().map((error) => error.msg),
      });
    }

    const result = await login(req.body.emailOrUsername, req.body.password);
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

router.post("/refresh", async (req: Request, res: Response) => {
  const token = req.body?.refreshToken;
  if (!token || typeof token !== "string") {
    return res.status(400).json({
      success: false,
      error: "Invalid refresh Token",
    });
  }
  const result = await refresh(token);
  if (!result.success) {
    return res.status(401).json(result);
  }
  return res.status(200).json(result);
});

router.post("/logout", async (req: Request, res: Response) => {
  const token = req.body?.refreshToken;
  if (!token || typeof token !== "string") {
    return res.status(400).json({
      success: false,
      error: "Invalid refresh Token",
    });
  }
  await logout(token);
  return res.status(204).send();
});

export default router;
