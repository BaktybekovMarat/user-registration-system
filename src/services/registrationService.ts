import { UserModel } from "../models/User.js";
import crypto from "node:crypto";
import type { RegisterData } from "../types/userTypes.js";
import { sendVerificationEmail } from "../utils/emailService.js";
import { generateVerificationToken } from "../utils/tokenUtils.js";

export async function register(userData: RegisterData) {
  const { email, password, username, profile } = userData;

  const isExistEmail = await UserModel.findOne({ email });

  if (isExistEmail) {
    return {
      success: false,
      error: "EMAIL_ALREADY_EXISTS",
      message: "Email already exists",
    };
  }

  const isExistUserName = await UserModel.findOne({ username });

  if (isExistUserName) {
    return {
      success: false,
      error: "USERNAME_ALREADY_EXISTS",
      message: "Username already exists",
    };
  }

  const { createToken, hashedToken, expiresDate } = generateVerificationToken();

  const user = await UserModel.create({
    email,
    password,
    username,
    profile,
    emailVerificationToken: hashedToken,
    emailVerificationExpires: expiresDate,
  });

  await sendVerificationEmail(email, createToken);

  return {
    success: true,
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

export async function verifyEmail(token: string) {
  const hashedToken = crypto.createHash("sha256").update(token).digest("hex");

  const user = await UserModel.findOne({
    emailVerificationToken: hashedToken,
  }).select("+emailVerificationExpires +emailVerificationToken");

  if (!user) {
    return {
      success: false,
      error: "INVALID_VERIFICATION_TOKEN",
      message: "Invalid verification token",
    };
  }

  const expiresDate = user.emailVerificationExpires;

  if (!expiresDate || expiresDate.getTime() <= Date.now()) {
    return {
      success: false,
      error: "TOKEN_EXPIRED",
      message: "Token expired",
    };
  }

  user.emailVerificationExpires = undefined;
  user.emailVerificationToken = undefined;
  user.isEmailVerified = true;

  await user.save();

  return {
    success: true,
    data: {
      id: user._id.toString(),
      email: user.email,
      username: user.username,
      profile: user.profile,
      isEmailVerified: user.isEmailVerified,
    },
  };
}

export async function resendVerification(email: string) {
  const user = await UserModel.findOne({ email });

  if (!user) {
    return {
      success: false,
      error: "USER_NOT_FOUND",
      message: "User not found",
    };
  }

  if (user.isEmailVerified) {
    return {
      success: false,
      error: "EMAIL_ALREADY_VERIFIED",
      message: "Email is already verified",
    };
  }

  const { createToken, hashedToken, expiresDate } = generateVerificationToken();

  user.emailVerificationExpires = expiresDate;
  user.emailVerificationToken = hashedToken;

  await user.save();

  await sendVerificationEmail(user.email, createToken);

  return {
    success: true,
    data: {
      id: user._id.toString(),
      email: user.email,
      username: user.username,
      profile: user.profile,
      isEmailVerified: user.isEmailVerified,
    },
  };
}
