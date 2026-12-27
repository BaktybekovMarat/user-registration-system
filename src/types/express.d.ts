import type { Role } from "./userTypes.js";

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        roles: Role[];
      };
    }
  }
}
