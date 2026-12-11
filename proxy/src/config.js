import dotenv from "dotenv";

dotenv.config();

const normalizeUrl = (value) => (value ? value.trim().replace(/\/+$/, "") : "");

export const config = {
  port: Number(process.env.PORT) || 10000,
  backendUrl: normalizeUrl(process.env.APP_URL || process.env.BACKEND_URL),
  frontendUrl: normalizeUrl(process.env.FRONTEND_URL),
};

if (!config.backendUrl || !config.frontendUrl) {
  throw new Error("Missing APP_URL (or BACKEND_URL) or FRONTEND_URL environment variable");
}
