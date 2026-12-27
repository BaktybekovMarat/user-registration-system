import { UserModel } from "../models/User.js";
import "dotenv/config";
import type { UpdateProfileData } from "../types/userTypes.js";

export async function getUsers() {
  const getUsers = await UserModel.find().select(
    "email username profile roles isEmailVerified",
  );
  const users = getUsers.map((user) => ({
    id: user._id,
    email: user.email,
    username: user.username,
    profile: user.profile,
    roles: user.roles,
    isEmailVerified: user.isEmailVerified,
  }));
  return {
    success: true,
    data: users,
  };
}

export async function getUser(id: string) {
  const getUser = await UserModel.findById(id);
  if (!getUser) {
    return {
      success: false,
      error: "User not found",
    };
  }
  return {
    success: true,
    data: {
      id: getUser._id,
      email: getUser.email,
      username: getUser.username,
      profile: getUser.profile,
      roles: getUser.roles,
      isEmailVerified: getUser.isEmailVerified,
    },
  };
}
export async function updateUser(id: string, updateData: UpdateProfileData) {
  const updateUser = await UserModel.findById(id);

  if (!updateUser) {
    return {
      success: false,
      error: "User not found",
    };
  }
  if (!updateUser.profile) {
    return {
      success: false,
      error: "User profile not found",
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
      roles: updateUser.roles,
      isEmailVerified: updateUser.isEmailVerified,
    },
  };
}
