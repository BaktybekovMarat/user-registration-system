import type { Role } from "../types/userTypes.js";
import crypto from "crypto";
import "dotenv/config";
import { env } from "../config/config.js";
import jwt from "jsonwebtoken";
export function generateVerificationToken() {
  const createToken = crypto.randomBytes(32).toString("hex");

  const hashedToken = crypto
    .createHash("sha256")
    .update(createToken)
    .digest("hex");

  const expiresDate = new Date(Date.now() + 24 * 60 * 60 * 1000);

  return {
    createToken,
    hashedToken,
    expiresDate,
  };
}
export function generateAccessToken(
  userId: string,
  roles: Role[],
) {
  const payload = {
    sub: userId,
    type: "access",
    roles,
    jti: crypto.randomUUID(),
  };

  const token = jwt.sign(payload, env.jwtSecret, {
    expiresIn: "15m",
  });

  return token;
}

export function generateRefreshToken(
  userId: string,
  roles: Role[],
) {
  const payload = {
    sub: userId,
    type: "refresh",
    roles,
    jti: crypto.randomUUID(),
  };

  const token = jwt.sign(payload, env.jwtRefreshSecret, {
    expiresIn: "7d",
  });

  return token;
}
