import type { Request, Response, NextFunction } from "express";
import type { Role } from "../types/userTypes.js";
export function authorize(...roles: Role[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ success: false, error: "Unauthorized" });
    }

    const hasRole = req.user.roles.some((role) => roles.includes(role));

    if (!hasRole) {
      return res.status(403).json({ success: false, error: "Forbidden" });
    }

   return next();
  };
}
