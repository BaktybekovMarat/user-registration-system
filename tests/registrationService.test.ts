import {
  describe,
  test,
  expect,
  beforeAll,
  beforeEach,
  afterAll,
  vi,
} from "vitest";

import mongoose from "mongoose";
import { register } from "../src/services/registrationService";
import { UserModel } from "../src/models/User";
import { env } from "../src/config/config";

vi.mock("../src/utils/emailService", () => ({
  sendVerificationEmail: vi.fn().mockResolvedValue(undefined),
}));

beforeAll(async () => {
  await mongoose.connect(env.mongodbUri, {
    dbName: "registration_system_test",
  });
});

beforeEach(async () => {
  if (mongoose.connection.name !== "registration_system_test") {
    throw new Error("Unsafe test database");
  }

  await UserModel.deleteMany({});
});

afterAll(async () => {
  await mongoose.disconnect();
});

describe("RegistrationService", () => {
  const userData = {
    email: "test@example.com",
    password: "Password123!",
    username: "testuser",
    profile: {
      firstName: "Test",
      lastName: "User",
      bio: "Test user bio",
    },
  };

  test("should register a new user successfully", async () => {
    const result = await register(userData);

    expect(result.success).toBe(true);
    expect(result.data?.email).toBe("test@example.com");
    expect(result.data?.isEmailVerified).toBe(false);
  });

  test("should reject duplicate email", async () => {
    const firstResult = await register(userData);

    expect(firstResult.success).toBe(true);

    const result = await register({
      ...userData,
      username: "testuser2",
    });

    expect(result.success).toBe(false);
    expect(result.error).toBe("EMAIL_ALREADY_EXISTS");
    expect(result.message).toBe("Email already exists");
  });
});
