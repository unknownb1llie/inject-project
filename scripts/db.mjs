// Starts/stops the project-local Postgres cluster in ./.pgdata (port 5433).
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";

const action = process.argv[2];
if (action !== "start" && action !== "stop" && action !== "status") {
  console.error("usage: node scripts/db.mjs <start|stop|status>");
  process.exit(1);
}

const candidates = [
  process.env.PG_BIN,
  "C:/Program Files/PostgreSQL/16/bin",
  "/usr/lib/postgresql/16/bin",
  "/opt/homebrew/opt/postgresql@16/bin",
].filter(Boolean);
const bin = candidates.find((dir) => existsSync(path.join(dir, process.platform === "win32" ? "pg_ctl.exe" : "pg_ctl")));
if (!bin) {
  console.error("pg_ctl not found. Set PG_BIN to your PostgreSQL bin directory.");
  process.exit(1);
}

const dataDir = path.resolve(".pgdata");
const args = { start: ["start", "-w", "-o", "-p 5433", "-l", path.join(dataDir, "server.log")], stop: ["stop", "-m", "fast"], status: ["status"] }[action];

try {
  execFileSync(path.join(bin, "pg_ctl"), ["-D", dataDir, ...args], { stdio: "inherit" });
} catch (error) {
  process.exit(typeof error.status === "number" ? error.status : 1);
}
