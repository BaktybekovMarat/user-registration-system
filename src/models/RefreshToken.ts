import { Schema, model } from "mongoose";
import type { IRefreshToken } from "../types/refreshTokenTypes.js";

const refreshTokenSchema = new Schema<IRefreshToken>(
  {
    tokenHash: { type: String, required: true, unique: true },
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    expiresAt: { type: Date, required: true },
    revokedAt: { type: Date, default: null },
  },
  {
    timestamps: true,
  },
);

export default model<IRefreshToken>("RefreshToken", refreshTokenSchema);
