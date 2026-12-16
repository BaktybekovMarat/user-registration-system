import crypto from "crypto";

export function generateVerificationToken() {
  const createToken = crypto.randomBytes(32).toString("hex");

  const hashedToken = crypto
    .createHash("sha256")
    .update(createToken)
    .digest("hex");

  const expiresDate = new Date(Date.now() + 24 * 60 * 60 * 1000);

  return {
    createToken,
    hashedToken,
    expiresDate,
  };
}
