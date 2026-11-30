// Prisma config for the isolated Neon *development branch*.
// Loads only .env.neon-dev (gitignored) and refuses the production endpoint,
// so migrations tested here can never run against the live school database.
import dotenv from "dotenv";
import { defineConfig } from "prisma/config";

const PRODUCTION_ENDPOINT = "ep-autumn-glitter-b4k8m8jf";

const env = dotenv.config({ path: ".env.neon-dev", processEnv: {} }).parsed ?? {};
const url = env.DEV_BRANCH_DATABASE_URL;
if (!url) throw new Error("Set DEV_BRANCH_DATABASE_URL in .env.neon-dev (a Neon dev branch, not production).");
const host = new URL(url).hostname;
if (host.includes(PRODUCTION_ENDPOINT)) throw new Error("Refusing to use the production Neon endpoint. Use a dev branch connection string.");

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: { url },
});
