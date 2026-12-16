import { UserModel } from "../models/User";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import "dotenv/config";
import { userTypes, UpdateProfileData } from "../types/userTypes";
import crypto from "node:crypto";
import { sendVerificationEmail } from "../utils/emailService";
import { generateVerificationToken } from "../utils/tokenUtils";
import { env } from "../config/config";

export async function register(userData: userTypes) {
  const { email, password, username, profile } = userData;

  const isExistEmail = await UserModel.findOne({ email });
  if (isExistEmail) {
    return {
      success: false,
      error: "Email already exists",
    };
  }

  const isExistUserName = await UserModel.findOne({ username });
  if (isExistUserName) {
    return {
      success: false,
      error: "Username already exists",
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
      id: user._id,
      email: user.email,
      username: user.username,
      profile: user.profile,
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
      error: "User is not exists",
    };
  }

  const expiresDate = user.emailVerificationExpires;

  if (!expiresDate || expiresDate.getTime() <= Date.now()) {
    return {
      success: false,
      error: "Token expired",
    };
  }

  user.emailVerificationExpires = undefined;
  user.emailVerificationToken = undefined;
  user.isEmailVerified = true;

  await user.save();

  return {
    success: true,
    data: {
      id: user._id,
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
      code: "USER_NOT_FOUND",
      error: "User is not exists",
    };
  }

  if (user.isEmailVerified === true) {
    return {
      success: false,
      code: "EMAIL_ALREADY_VERIFIED",
      error: "Email is already verified",
    };
  }
  const { createToken, hashedToken, expiresDate } = generateVerificationToken();

  user.emailVerificationExpires = expiresDate;
  user.emailVerificationToken = hashedToken;

  await user.save();

  await sendVerificationEmail(email, createToken);

  return {
    success: true,
    data: {
      id: user._id,
      email: user.email,
      username: user.username,
      profile: user.profile,
      isEmailVerified: user.isEmailVerified,
    },
  };
}

export async function login(email: string, password: string) {
  const user = await UserModel.findOne({ email }).select("+password");

  if (!user) {
    return {
      success: false,
      code: "INVALID_CREDENTIALS",
      error: "Invalid credentials",
    };
  }
  const userLockUntil = user.lockUntil;

  if (userLockUntil && userLockUntil.getTime() > Date.now()) {
    return {
      success: false,
      code: "ACCOUNT_LOCKED",
      error: "Account is temporarily locked. Try again later",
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
      code: "INVALID_CREDENTIALS",
      error: "Invalid credentials",
    };
  }

  user.lockUntil = undefined;
  user.loginAttempts = 0;

  await user.save();

  if (!user.isEmailVerified) {
    return {
      success: false,
      code: "EMAIL_NOT_VERIFIED",
      error: "Email is not verified",
    };
  }

  const token = jwt.sign({ userId: user._id.toString() }, env.jwtSecret, {
    expiresIn: "15m",
  });

  return { success: true, token };
}

export async function getProfile(userId: string) {
  const user = await UserModel.findById(userId);
  if (!user) {
    return {
      success: false,
      error: "User not exists",
    };
  }
  return {
    success: true,
    data: {
      id: user._id,
      email: user.email,
      username: user.username,
      profile: user.profile,
      isEmailVerified: user.isEmailVerified,
    },
  };
}
export async function updateProfile(
  userId: string,
  updateData: UpdateProfileData,
) {
  const user = await UserModel.findById(userId);
  if (!user) {
    return {
      success: false,
      error: "User not exists",
    };
  }
  if (!user.profile) {
    return {
      success: false,
      error: "User profile not found",
    };
  }
  if (updateData.firstName !== undefined) {
    user.profile.firstName = updateData.firstName;
  }

  if (updateData.lastName !== undefined) {
    user.profile.lastName = updateData.lastName;
  }

  if (updateData.bio !== undefined) {
    user.profile.bio = updateData.bio;
  }

  await user.save();

  return {
    success: true,
    data: {
      id: user._id,
      email: user.email,
      username: user.username,
      profile: user.profile,
      isEmailVerified: user.isEmailVerified,
    },
  };
}
