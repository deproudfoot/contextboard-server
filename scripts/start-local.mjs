import { spawn } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { npmInvocation } from "./windows-npm.mjs";
import { isSupportedWindowsRelease } from "./windows-version.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const apiDir = path.join(root, "api");
const webDir = path.join(root, "web");

const nodeMajor = Number(process.versions.node.split(".")[0]);
if (nodeMajor < 20) {
  console.error("Contextboard needs Node.js 20 or newer.");
  console.error("Install it from https://nodejs.org/ and run this again.");
  process.exit(1);
}

if (process.platform === "win32" && !isSupportedWindowsRelease(os.release())) {
  console.error("Contextboard needs Windows 10 or newer.");
  process.exit(1);
}

function defaultDataDir() {
  if (process.env.CONTEXTBOARD_DATA_DIR) return path.resolve(process.env.CONTEXTBOARD_DATA_DIR);
  if (process.platform === "win32") {
    const base = process.env.LOCALAPPDATA || path.join(os.homedir(), "AppData", "Local");
    return path.join(base, "Contextboard");
  }
  return path.join(os.homedir(), ".local", "share", "contextboard");
}

function sqliteUrl(dir) {
  const file = path.join(dir, "contextboard.db").replace(/\\/g, "/");
  return `file:${encodeURI(file)}`;
}

function run(command, args, options) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: "inherit", ...options });
    child.on("error", reject);
    child.on("exit", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${path.basename(command)} ${args.join(" ")} exited with ${code}`));
    });
  });
}

function runNpm(args, options) {
  const invocation = npmInvocation(args);
  return run(invocation.command, invocation.args, { ...options, shell: invocation.shell });
}

function newestMtime(dir) {
  let max = 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name === "dist") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) max = Math.max(max, newestMtime(full));
    else max = Math.max(max, fs.statSync(full).mtimeMs);
  }
  return max;
}

const dataDir = defaultDataDir();
fs.mkdirSync(path.join(dataDir, "uploads"), { recursive: true });

const configPath = path.join(dataDir, "config.json");
let config = {};
if (fs.existsSync(configPath)) {
  config = JSON.parse(fs.readFileSync(configPath, "utf8"));
}
if (!config.jwtSecret) config.jwtSecret = crypto.randomBytes(32).toString("hex");
if (!config.inviteAllowlist) config.inviteAllowlist = "*";
fs.writeFileSync(configPath, `${JSON.stringify(config, null, 2)}\n`);

const port = String(process.env.PORT || "3000");
const host = process.env.HOST || "127.0.0.1";
const publicBase = `http://${host}:${port}`;
const env = {
  ...process.env,
  DATABASE_URL: sqliteUrl(dataDir),
  JWT_SECRET: config.jwtSecret,
  INVITE_ALLOWLIST: config.inviteAllowlist,
  SERVE_WEB: "1",
  LOCAL_UPLOADS: "1",
  HOST: host,
  PORT: port,
  PUBLIC_BASE_URL: publicBase,
  WEB_DIST: path.join(webDir, "dist"),
  CONTEXTBOARD_DATA_DIR: dataDir
};

const apiModules = path.join(apiDir, "node_modules", "bcryptjs");
const webModules = path.join(webDir, "node_modules", "vite");
if (process.platform === "win32" || !fs.existsSync(apiModules)) {
  await runNpm(["install"], { cwd: apiDir, env });
}
if (process.platform === "win32" || !fs.existsSync(webModules)) {
  await runNpm(["install"], { cwd: webDir, env });
}

const prismaCli = path.join(apiDir, "node_modules", "prisma", "build", "index.js");
await run(process.execPath, [prismaCli, "generate", "--schema", "prisma-sqlite/schema.prisma"], {
  cwd: apiDir,
  env
});
await run(process.execPath, [prismaCli, "migrate", "deploy", "--schema", "prisma-sqlite/schema.prisma"], {
  cwd: apiDir,
  env
});

const distIndex = path.join(webDir, "dist", "index.html");
const stampPath = path.join(dataDir, "web-api-base.txt");
const stamped = fs.existsSync(stampPath) ? fs.readFileSync(stampPath, "utf8").trim() : "";
const sourceChanged = !fs.existsSync(distIndex) || newestMtime(path.join(webDir, "src")) > fs.statSync(distIndex).mtimeMs;
if (sourceChanged || stamped !== publicBase) {
  await runNpm(["run", "build"], {
    cwd: webDir,
    env: { ...env, VITE_API_BASE: publicBase }
  });
  fs.writeFileSync(stampPath, `${publicBase}\n`);
}

console.log(`Contextboard data: ${dataDir}`);
console.log(`Open ${publicBase} in Microsoft Edge or Chrome.`);
console.log("Close this window to stop Contextboard.");

const child = spawn(process.execPath, ["src/index.js"], { cwd: apiDir, env, stdio: "inherit" });
let settled = false;
child.on("error", (error) => {
  console.error(error.message);
  process.exit(1);
});
child.on("exit", (code) => {
  if (!settled) process.exit(code ?? 1);
  process.exit(code ?? 0);
});

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => child.kill(signal));
}

const healthUrl = `${publicBase}/health`;
let healthy = false;
for (let attempt = 0; attempt < 50; attempt += 1) {
  if (child.exitCode !== null) break;
  try {
    const response = await fetch(healthUrl);
    if (response.ok) {
      healthy = true;
      break;
    }
  } catch {
    // server still starting
  }
  await new Promise((resolve) => setTimeout(resolve, 200));
}
settled = true;

if (!healthy) {
  console.error("Contextboard did not start.");
  child.kill("SIGTERM");
  process.exit(1);
}

if (process.env.CONTEXTBOARD_NO_BROWSER !== "1") {
  const url = publicBase;
  const opener =
    process.platform === "win32"
      ? spawn("cmd.exe", ["/d", "/c", "start", "", url], { detached: true, stdio: "ignore" })
      : process.platform === "darwin"
        ? spawn("open", [url], { detached: true, stdio: "ignore" })
        : spawn("xdg-open", [url], { detached: true, stdio: "ignore" });
  opener.on("error", () => {
    console.log(`Open ${url} in Microsoft Edge or Chrome.`);
  });
  opener.unref();
}
