import { Request, Response, NextFunction } from "express";
import { env } from "../config/config.js";
import jwt from "jsonwebtoken";
export function authenticateToken(
  req: Request,
  res: Response,
  next: NextFunction,
) {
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

    if (
      typeof decoded === "string" ||
      decoded.type !== "access" ||
      typeof decoded.sub !== "string" ||
      !Array.isArray(decoded.roles)
    ) {
      return res.status(401).json({
        success: false,
        error: "Invalid token",
      });
    }
    

    req.user = {
        id: decoded.sub,
        roles: decoded.roles
    } 

  return next();
  } catch {
    return res.status(401).json({
      success: false,
      error: "Invalid or expired token",
    });
  }
}
