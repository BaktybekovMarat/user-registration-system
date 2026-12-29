import { UserModel } from "../models/User.js";
import { TodoModel } from "../models/Todo.js";
import { AdminPagination, AdminUsersQuery, UserFilter  } from "../types/adminTypes.js";


export async function getUsers(query: AdminUsersQuery) {
  const filter: UserFilter = {};

  if (query.role !== undefined) {
    filter.role = query.role;
  }

  if (query.status !== undefined) {
    filter.isActive = query.status === "active";
  }

  if (query.search) {
    const search = query.search
      .trim()
      .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    filter.$or = [
      { email: { $regex: search, $options: "i" } },
      { username: { $regex: search, $options: "i" } },
    ];
  }

  const page = query.page ?? 1;
  const limit = query.limit ?? 10;
  const skip = (page - 1) * limit;

  const [users, total] = await Promise.all([
    UserModel.find(filter)
      .select("email username profile role isActive")
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit),

    UserModel.countDocuments(filter),
  ]);

  const items = users.map((user) => ({
    id: user._id.toString(),
    email: user.email,
    username: user.username,
    profile: user.profile,
    role: user.role,
    isActive: user.isActive,
  }));

  return {
    success: true,
    data: { items, page, limit, total },
  };
}

export async function updateUserRole(
  id: string,
  role: "user" | "admin",
) {
  const user = await UserModel.findByIdAndUpdate(
    id,
    { $set: { role } },
    {
      returnDocument: "after",
      runValidators: true,
    },
  ).select("role");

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
      id: user._id.toString(),
      role: user.role,
    },
  };
}

export async function updateUserStatus(
  id: string,
  isActive: boolean,
) {
  const user = await UserModel.findByIdAndUpdate(
    id,
    { $set: { isActive } },
    {
      returnDocument: "after",
      runValidators: true,
    },
  ).select("isActive");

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
      id: user._id.toString(),
      isActive: user.isActive,
    },
  };
}

export async function getStatistics() {
  const [
    totalUsers,
    admins,
    users,
    active,
    totalTodos,
    completed,
    overdue,
  ] = await Promise.all([
    UserModel.countDocuments(),
    UserModel.countDocuments({ role: "admin" }),
    UserModel.countDocuments({ role: "user" }),
    UserModel.countDocuments({ isActive: true }),
    TodoModel.countDocuments(),
    TodoModel.countDocuments({ completed: true }),
    TodoModel.countDocuments({
      completed: false,
      dueDate: { $lt: new Date() },
    }),
  ]);

  return {
    success: true,
    data: {
      users: {
        total: totalUsers,
        byRole: {
          admin: admins,
          user: users,
        },
        byStatus: {
          active,
          inactive: totalUsers - active,
        },
      },
      todos: {
        total: totalTodos,
        completed,
        pending: totalTodos - completed,
        overdue,
      },
      generatedAt: new Date(),
    },
  };
}

export async function getUserTodos(
  id: string,
  query: AdminPagination,
) {
  const user = await UserModel.findById(id).select("_id");

  if (!user) {
    return {
      success: false,
      error: "USER_NOT_FOUND",
      message: "User not found",
    };
  }

  const filter = {
    userId: user._id.toString(),
  };

  const page = query.page ?? 1;
  const limit = query.limit ?? 10;
  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    TodoModel.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit),

    TodoModel.countDocuments(filter),
  ]);

  return {
    success: true,
    data: { items, page, limit, total },
  };
}
