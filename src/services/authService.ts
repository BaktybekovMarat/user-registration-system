import { UserModel, type IUser } from "../models/User.js";
import RefreshTokenModel from "../models/RefreshToken.js";
import type { Types } from "mongoose";
import bcrypt from "bcrypt";
import crypto from "node:crypto";
import { generateAccessToken, generateRefreshToken } from "../utils/tokenUtils.js";

export async function login(emailOrUsername: string, password: string) {
  const identifier = emailOrUsername.trim().toLowerCase();

  const user = await UserModel.findOne({
    $or: [{ email: identifier }, { username: identifier }],
  }).select("+password");

  if (!user) {
    return {
      success: false,
      error: "INVALID_CREDENTIALS",
      message: "Invalid credentials",
    };
  }

  if (user.isActive === false) {
    return {
      success: false,
      error: "ACCOUNT_INACTIVE",
      message: "Account is deactivated",
    };
  }

  const userLockUntil = user.lockUntil;

  if (userLockUntil && userLockUntil.getTime() > Date.now()) {
    return {
      success: false,
      error: "ACCOUNT_LOCKED",
      message: "Account is temporarily locked",
    };
  }

  if (userLockUntil && userLockUntil.getTime() <= Date.now()) {
    user.loginAttempts = 0;
    user.lockUntil = undefined;
  }

  const isValid = await bcrypt.compare(password, user.password);

  if (!isValid) {
    user.loginAttempts += 1;

    if (user.loginAttempts >= 5) {
      user.lockUntil = new Date(Date.now() + 15 * 60 * 1000);
    }

    await user.save();

    return {
      success: false,
      error: "INVALID_CREDENTIALS",
      message: "Invalid credentials",
    };
  }

  user.lockUntil = undefined;
  user.loginAttempts = 0;

  await user.save();

  if (!user.isEmailVerified) {
    return {
      success: false,
      error: "EMAIL_NOT_VERIFIED",
      message: "Email is not verified",
    };
  }

  const accessToken = generateAccessToken(user._id.toString(), user.role);

  const refreshToken = generateRefreshToken(user._id.toString(), user.role);

  const hashedRefreshToken = crypto
    .createHash("sha256")
    .update(refreshToken)
    .digest("hex");

  await RefreshTokenModel.create({
    tokenHash: hashedRefreshToken,
    user: user._id,
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    revokedAt: null,
  });

  return {
    success: true,
    accessToken,
    refreshToken,
    data: {
      id: user._id.toString(),
      email: user.email,
      username: user.username,
      profile: user.profile,
      role: user.role,
      isEmailVerified: user.isEmailVerified,
    },
  };
}

export async function refresh(refreshToken: string) {
  const hashedRefreshToken = crypto
    .createHash("sha256")
    .update(refreshToken)
    .digest("hex");

  const token = await RefreshTokenModel.findOne({
    tokenHash: hashedRefreshToken,
  }).populate<{
    user: (IUser & { _id: Types.ObjectId }) | null;
  }>("user");

  if (!token) {
    return {
      success: false,
      error: "INVALID_REFRESH_TOKEN",
      message: "Invalid refresh token",
    };
  }

  if (token.expiresAt.getTime() <= Date.now()) {
    return {
      success: false,
      error: "EXPIRED_REFRESH_TOKEN",
      message: "Refresh token expired",
    };
  }

  if (token.revokedAt) {
    return {
      success: false,
      error: "REVOKED_REFRESH_TOKEN",
      message: "Refresh token revoked",
    };
  }

  const user = token.user;

  if (!user) {
    return {
      success: false,
      error: "USER_NOT_FOUND",
      message: "User not found",
    };
  }

  if (user.isActive === false) {
    return {
      success: false,
      error: "ACCOUNT_INACTIVE",
      message: "Account is deactivated",
    };
  }

  if (user.lockUntil && user.lockUntil.getTime() > Date.now()) {
    return {
      success: false,
      error: "ACCOUNT_LOCKED",
      message: "Account is temporarily locked",
    };
  }

  const accessToken = generateAccessToken(user._id.toString(), user.role);

  const newRefreshToken = generateRefreshToken(user._id.toString(), user.role);

  const newHashedRefreshToken = crypto
    .createHash("sha256")
    .update(newRefreshToken)
    .digest("hex");

  const updatedToken = await RefreshTokenModel.findOneAndUpdate(
    {
      tokenHash: hashedRefreshToken,
      revokedAt: null,
      expiresAt: { $gt: new Date() },
    },
    {
      $set: {
        tokenHash: newHashedRefreshToken,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    },
    {
      returnDocument: "after",
      runValidators: true,
    },
  );

  if (!updatedToken) {
    return {
      success: false,
      error: "INVALID_REFRESH_TOKEN",
      message: "Invalid refresh token",
    };
  }

  return {
    success: true,
    accessToken,
    refreshToken: newRefreshToken,
  };
}

export async function logout(refreshToken: string) {
  const hashedRefreshToken = crypto
    .createHash("sha256")
    .update(refreshToken)
    .digest("hex");

  await RefreshTokenModel.findOneAndUpdate(
    {
      tokenHash: hashedRefreshToken,
      revokedAt: null,
    },
    {
      $set: {
        revokedAt: new Date(),
      },
    },
  );

  return {
    success: true,
  };
}
