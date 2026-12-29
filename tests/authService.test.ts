import { beforeEach, describe, expect, test, vi } from "vitest";
import crypto from "node:crypto";
import { UserModel } from "../src/models/User.js";
import RefreshTokenModel from "../src/models/RefreshToken.js";
import bcrypt from "bcrypt";
import { login, refresh, logout } from "../src/services/authService.js";

vi.mock("../src/config/config.js", () => ({ env: {
  jwtSecret: "unit-test-access", jwtRefreshSecret: "unit-test-refresh",
} }));
vi.mock("bcrypt", () => ({ default: { compare: vi.fn() } }));

function user(overrides = {}) {
  return {
    _id: "64a000000000000000000001", email: "unit@example.test",
    username: "unituser", password: "mock-hash", role: "user",
    profile: { firstName: "Unit", lastName: "User" },
    isActive: true, isEmailVerified: true, loginAttempts: 0,
    lockUntil: undefined as Date | undefined,
    save: vi.fn().mockResolvedValue(undefined), ...overrides,
  };
}

beforeEach(() => {
  vi.restoreAllMocks();
  vi.mocked(bcrypt.compare).mockResolvedValue(true as never);
  vi.spyOn(RefreshTokenModel, "create").mockResolvedValue({} as never);
  vi.spyOn(RefreshTokenModel, "findOneAndUpdate").mockResolvedValue({} as never);
});

function findUser(value: ReturnType<typeof user> | null) {
  vi.spyOn(UserModel, "findOne").mockReturnValue({ select: vi.fn().mockResolvedValue(value) } as never);
}
function findRefresh(overrides = {}) {
  vi.spyOn(RefreshTokenModel, "findOne").mockReturnValue({ populate: vi.fn().mockResolvedValue({
    user: user(), expiresAt: new Date(Date.now() + 60000), revokedAt: null, ...overrides,
  }) } as never);
}

describe("Auth service", () => {
  test("successful login stores only the refresh hash and resets attempts", async () => {
    const account = user({ loginAttempts: 3 });
    findUser(account);
    const result = await login(" UNIT@EXAMPLE.TEST ", "fixture-password");
    expect(result.success).toBe(true);
    expect(account.loginAttempts).toBe(0);
    expect(account.save).toHaveBeenCalled();
    expect(UserModel.findOne).toHaveBeenCalledWith({ $or: [{ email: account.email }, { username: account.email }] });
    expect(RefreshTokenModel.create).toHaveBeenCalledWith(expect.objectContaining({
      tokenHash: crypto.createHash("sha256").update(result.refreshToken!).digest("hex"),
    }));
    expect(result.data).not.toHaveProperty("password");
  });
  test.each([
    ["absent", null], ["inactive", user({ isActive: false })],
    ["locked", user({ lockUntil: new Date(Date.now() + 60000) })],
    ["unverified", user({ isEmailVerified: false })],
  ])("login refuses %s account without issuing refresh", async (_name, account) => {
    findUser(account);
    const result = await login("unituser", "fixture-password");
    expect(result.success).toBe(false);
    expect(result).not.toHaveProperty("accessToken");
    expect(RefreshTokenModel.create).not.toHaveBeenCalled();
  });
  test("fifth wrong password persists a temporary lock", async () => {
    const account = user({ loginAttempts: 4 });
    findUser(account);
    vi.mocked(bcrypt.compare).mockResolvedValue(false as never);
    expect((await login("unituser", "wrong-fixture")).success).toBe(false);
    expect(account.loginAttempts).toBe(5);
    expect(account.lockUntil!.getTime()).toBeGreaterThan(Date.now());
    expect(account.save).toHaveBeenCalled();
  });
  test("expired lock is cleared after successful login", async () => {
    const account = user({ loginAttempts: 5, lockUntil: new Date(Date.now() - 1000) });
    findUser(account);
    expect((await login("unituser", "fixture-password")).success).toBe(true);
    expect(account.loginAttempts).toBe(0);
    expect(account.lockUntil).toBeUndefined();
  });
  test.each([
    ["expired", { expiresAt: new Date(0) }],
    ["revoked", { revokedAt: new Date() }],
    ["missing owner", { user: null }],
    ["inactive owner", { user: user({ isActive: false }) }],
    ["locked owner", { user: user({ lockUntil: new Date(Date.now() + 60000) }) }],
  ])("refresh refuses %s without rotating", async (_name, state) => {
    findRefresh(state);
    expect((await refresh("fixture-refresh")).success).toBe(false);
    expect(RefreshTokenModel.findOneAndUpdate).not.toHaveBeenCalled();
  });
  test("rotation checks the old hash, revocation and expiry in one write", async () => {
    findRefresh();
    expect((await refresh("fixture-refresh")).success).toBe(true);
    expect(RefreshTokenModel.findOneAndUpdate).toHaveBeenCalledWith({
      tokenHash: crypto.createHash("sha256").update("fixture-refresh").digest("hex"),
      revokedAt: null, expiresAt: { $gt: expect.any(Date) },
    }, expect.objectContaining({ $set: expect.objectContaining({ tokenHash: expect.any(String) }) }),
    expect.objectContaining({ returnDocument: "after" }));
  });
  test("a lost rotation race returns no tokens", async () => {
    findRefresh();
    vi.mocked(RefreshTokenModel.findOneAndUpdate).mockResolvedValue(null);
    const result = await refresh("fixture-refresh");
    expect(result.success).toBe(false);
    expect(result).not.toHaveProperty("accessToken");
  });
  test("logout marks only the provided refresh hash revoked", async () => {
    await logout("fixture-refresh");
    expect(RefreshTokenModel.findOneAndUpdate).toHaveBeenCalledWith({
      tokenHash: crypto.createHash("sha256").update("fixture-refresh").digest("hex"), revokedAt: null,
    }, { $set: { revokedAt: expect.any(Date) } });
  });
  test("errors follow the required short-code response contract", async () => {
    findUser(null);
    const result = await login("missing", "fixture-password");
    expect(result).toMatchObject({ success: false, error: "INVALID_CREDENTIALS", message: "Invalid credentials" });
    expect(result).not.toHaveProperty("code");
  });
});
