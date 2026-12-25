import type { Document, Types } from "mongoose";

export interface IRefreshToken extends Document {
  tokenHash: string;
  user: Types.ObjectId;
  expiresAt: Date;
  revokedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}
