import { UserModel } from "../models/User.js";
import type { UpdateProfileData } from "../types/userTypes.js";

export async function getProfile(userId: string) {
  const user = await UserModel.findById(userId);
  if (!user) {
    return {
      success: false,
      error: "USER_NOT_FOUND",
      message: "User not found",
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
  const updateUser = await UserModel.findById(userId);
  if (!updateUser) {
    return {
      success: false,
      error: "USER_NOT_FOUND",
      message: "User not found",
    };
  }
  if (!updateUser.profile) {
    return {
      success: false,
      error: "PROFILE_NOT_FOUND",
      message: "User profile not found",
    };
  }
  if (
    updateData.firstName !== undefined &&
    typeof updateData.firstName === "string"
  ) {
    updateUser.profile.firstName = updateData.firstName;
  }

  if (
    updateData.lastName !== undefined &&
    typeof updateData.lastName === "string"
  ) {
    updateUser.profile.lastName = updateData.lastName;
  }

  if (updateData.bio !== undefined && typeof updateData.bio === "string") {
    updateUser.profile.bio = updateData.bio;
  }

  await updateUser.save();

  return {
    success: true,
    data: {
      id: updateUser._id,
      email: updateUser.email,
      username: updateUser.username,
      profile: updateUser.profile,
      isEmailVerified: updateUser.isEmailVerified,
    },
  };
}
export async function getPublicProfile(id: string) {
  const user = await UserModel.findOne({
    _id: id,
    isActive: true,
  }).select("username profile");

  if (!user) {
    return {
      success: false,
      error: "USER_NOT_FOUND",
      message: "User not found",
    };
  }

  return {
    success: true,
    data: {
      id: user._id,
      username: user.username,
      profile: user.profile,
    },
  };
}
