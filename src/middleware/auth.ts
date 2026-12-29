import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/config.js";
import type { Role } from "../types/userTypes.js";
import { UserModel } from "../models/User.js";

export async function authenticateToken(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const authHeader = req.headers.authorization;

  if (!authHeader?.startsWith("Bearer ")) {
    return res.status(401).json({
      success: false,
      error: "UNAUTHORIZED",
      message: "Access denied",
    });
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = jwt.verify(token, env.jwtSecret);

    if (
      typeof decoded === "string" ||
      decoded.type !== "access" ||
      typeof decoded.sub !== "string" ||
      (decoded.role !== "user" && decoded.role !== "admin")
    ) {
      return res.status(401).json({
        success: false,
        error: "INVALID_TOKEN",
        message: "Invalid token",
      });
    }
    const user = await UserModel.findById(decoded.sub);
    if (!user || user.isActive === false) {
      return res.status(401).json({
        success: false,
        error: "USER_INACTIVE",
        message: "User not found or deactivated",
      });
    }
    if (user.lockUntil && user.lockUntil.getTime() > Date.now()) {
      return res.status(401).json({
        success: false,
        error: "ACCOUNT_LOCKED",
        message: "Account is temporarily locked",
      });
    }
    req.user = {
      id: user._id.toString(),
      email: user.email,
      role: user.role,
      isEmailVerified: user.isEmailVerified,
    };

    return next();
  } catch {
    return res.status(401).json({
      success: false,
      error: "INVALID_OR_EXPIRED_TOKEN",
      message: "Invalid or expired token",
    });
  }
}

export function requireRole(...roles: Role[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: "UNAUTHORIZED",
        message: "Unauthorized",
      });
    }

    const hasRole = roles.includes(req.user.role);

    if (!hasRole) {
      return res
        .status(403)
        .json({ success: false, error: "FORBIDDEN", message: "Forbidden" });
    }

    return next();
  };
}
export function requireEmailVerified(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const value = req.user?.isEmailVerified;
  if (value === undefined) {
    return res.status(401).json({
      success: false,
      error: "UNAUTHORIZED",
      message: "Unauthorized",
    });
  }
  if (value === false) {
    return res.status(403).json({
      success: false,
      error: "EMAIL_NOT_VERIFIED",
      message: "Email not verified",
    });
  }
  return next();
}
