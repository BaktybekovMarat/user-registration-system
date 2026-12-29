import type { Role } from "./userTypes.js";

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        role: Role;
        email: string;
        isEmailVerified: boolean;
      };
    }
  }
}
