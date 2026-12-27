export type Role = "user" | "admin";

export interface UserProfile {
  firstName: string;
  lastName: string;
  bio?: string;
}

// Тело запроса POST /register
export interface RegisterData {
  email: string;
  password: string;
  username: string;
  profile: UserProfile;
}

// Тело PATCH /api/me и PATCH /api/admin/users/:id (поле profile)
export type UpdateProfileData = Partial<UserProfile>;
