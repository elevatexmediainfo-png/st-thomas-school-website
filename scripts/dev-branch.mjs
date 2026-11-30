// Development helpers bound to the isolated Neon *dev branch* (.env.neon-dev).
// Never reads .env.local and refuses the production endpoint, so nothing here can touch live data.
//   node scripts/dev-branch.mjs dev          -> next dev against the dev branch
//   node scripts/dev-branch.mjs test-admins  -> create/refresh QA admin accounts (one per role) on the dev branch
import { spawn } from "node:child_process";
import { randomBytes, randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const PRODUCTION_ENDPOINT = "ep-autumn-glitter-b4k8m8jf";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const envFile = path.join(root, ".env.neon-dev");

function readEnv() {
  if (!fs.existsSync(envFile)) throw new Error(".env.neon-dev is missing.");
  const values = {};
  for (const line of fs.readFileSync(envFile, "utf8").split(/\r?\n/)) {
    const match = /^([A-Z0-9_]+)\s*=\s*"?(.*?)"?\s*$/.exec(line);
    if (match) values[match[1]] = match[2];
  }
  const url = values.DEV_BRANCH_DATABASE_URL;
  if (!url) throw new Error("DEV_BRANCH_DATABASE_URL is not set in .env.neon-dev.");
  if (new URL(url).hostname.includes(PRODUCTION_ENDPOINT)) throw new Error("Refusing to use the production database endpoint.");
  return values;
}

async function testAdmins() {
  const env = readEnv();
  const { default: bcrypt } = await import("bcryptjs");
  const { default: pg } = await import("pg");
  const client = new pg.Client({ connectionString: env.DEV_BRANCH_DATABASE_URL });
  await client.connect();
  const roles = [["SUPER_ADMIN", "qa-super@stthomas.test", "QA Super Admin"], ["CONTENT_ADMIN", "qa-editor@stthomas.test", "QA Content Editor"], ["ADMISSION_MANAGER", "qa-admissions@stthomas.test", "QA Admission Manager"]];
  const lines = fs.readFileSync(envFile, "utf8").split(/\r?\n/).filter((line) => line && !line.startsWith("QA_"));
  for (const [role, email, name] of roles) {
    const password = randomBytes(15).toString("base64url");
    const hash = await bcrypt.hash(password, 12);
    await client.query(`INSERT INTO "AdminUser" ("id","name","email","passwordHash","role","isActive","createdAt","updatedAt") VALUES ($1,$2,$3,$4,$5::"AdminRole",true,NOW(),NOW())
      ON CONFLICT ("email") DO UPDATE SET "passwordHash" = EXCLUDED."passwordHash", "role" = EXCLUDED."role", "isActive" = true, "updatedAt" = NOW()`, [randomUUID(), name, email, hash, role]);
    const key = role === "SUPER_ADMIN" ? "QA_SUPER" : role === "CONTENT_ADMIN" ? "QA_EDITOR" : "QA_ADMISSIONS";
    lines.push(`${key}_EMAIL="${email}"`, `${key}_PASSWORD="${password}"`);
  }
  await client.end();
  fs.writeFileSync(envFile, `${lines.join("\n")}\n`);
  console.log("QA admin accounts refreshed on the dev branch; credentials saved to .env.neon-dev (gitignored).");
}

function dev() {
  const env = readEnv();
  const nextBin = path.join(root, "node_modules", "next", "dist", "bin", "next");
  const child = spawn(process.execPath, [nextBin, "dev", ...process.argv.slice(3)], { cwd: root, stdio: "inherit", env: { ...process.env, DATABASE_URL: env.DEV_BRANCH_DATABASE_URL } });
  child.on("exit", (code) => process.exit(code ?? 0));
}

const command = process.argv[2];
if (command === "dev") dev();
else if (command === "test-admins") await testAdmins();
else { console.error("Usage: node scripts/dev-branch.mjs <dev|test-admins>"); process.exit(1); }
