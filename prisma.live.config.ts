// Prisma config for the LIVE production database (Neon "production" branch).
// Reads only .env.neon-prod (gitignored) and refuses any other endpoint.
// Use only for `prisma migrate status` / `prisma migrate deploy` after a verified backup.
import dotenv from "dotenv";
import { defineConfig } from "prisma/config";

const LIVE_ENDPOINT = "ep-twilight-salad-b4ur6tvc";

const env = dotenv.config({ path: ".env.neon-prod", processEnv: {} }).parsed ?? {};
const url = env.LIVE_DATABASE_URL;
if (!url) throw new Error("Set LIVE_DATABASE_URL in .env.neon-prod.");
if (!new URL(url).hostname.startsWith(LIVE_ENDPOINT)) throw new Error("LIVE_DATABASE_URL is not the live production endpoint.");

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: { url },
});
