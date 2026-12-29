export interface AdminPagination {
  page?: number;
  limit?: number;
}

export interface AdminUsersQuery extends AdminPagination {
  search?: string;
  role?: "user" | "admin";
  status?: "active" | "inactive";
}

export interface UserFilter {
  role?: "user" | "admin";
  isActive?: boolean;
  $or?: {
    email?: { $regex: string; $options: string };
    username?: { $regex: string; $options: string };
  }[];
}