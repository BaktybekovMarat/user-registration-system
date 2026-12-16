import "dotenv/config";

function getEnv(key: string): string {
  const value = process.env[key];

  if (!value) {
    throw new Error(`${key} is not defined`);
  }

  return value;
}
export const env = {
  port: Number(getEnv("PORT")),
  nodeEnv: getEnv("NODE_ENV"),
  jwtSecret: getEnv("JWT_SECRET"),
  jwtRefreshSecret: getEnv("JWT_REFRESH_SECRET"),
  mongodbUri: getEnv("MONGODB_URI"),
  appUrl: getEnv("APP_URL"),
  //ethereal account
  smtpHost: getEnv("SMTP_HOST"),
  smtpPort: Number(getEnv("SMTP_PORT")),
  smtpSecure: getEnv("SMTP_SECURE") === "true",
  smtpUser: getEnv("SMTP_USER"),
  smtpPass: getEnv("SMTP_PASS"),
};
