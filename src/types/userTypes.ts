import { Types } from "mongoose";
import { IUser } from "../models/User";

export interface userTypes {
  email: string;
  password: string;
  username: string;
  profile: { firstName: string; lastName: string; bio?: string };
}
export interface UpdateProfileData {
  firstName?: string;
  lastName?: string;
  bio?: string;
}
export class HttpError extends Error {
  constructor(
    public statusCode: number,
    message: string,
  ) {
    super(message);
    this.name = "HttpError";
  }
}
export type PopulatedUser = IUser & {
  _id: Types.ObjectId;
};