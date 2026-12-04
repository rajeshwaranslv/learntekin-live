const { spawn } = require("node:child_process");
const { existsSync } = require("node:fs");
const path = require("node:path");

const liveDir = path.resolve(__dirname, "..");
const adminDir = process.env.LTIN_ADMIN_DIR || path.resolve(liveDir, "..", "ltin-admin");
const backendDir = process.env.LTIN_BE_DIR || path.resolve(
  liveDir,
  "..",
  "..",
  "..",
  "..",
  "repos",
  "chatify-master",
  "ltin-BE"
);
const backendPort = process.env.LTIN_BE_PORT || "5000";

const apps = [
  {
    name: "BE",
    cwd: backendDir,
    entry: path.join(backendDir, "node_modules", "nodemon", "bin", "nodemon.js"),
    args: ["src/server.js"],
    env: { PORT: backendPort },
  },
  {
    name: "Live",
    cwd: liveDir,
    entry: path.join(liveDir, "node_modules", "vite", "bin", "vite.js"),
    args: [],
    env: { VITE_API_PROXY_TARGET: `http://localhost:${backendPort}` },
  },
  {
    name: "Admin",
    cwd: adminDir,
    entry: path.join(adminDir, "node_modules", "vite", "bin", "vite.js"),
    args: [],
    env: { VITE_API_PROXY_TARGET: `http://localhost:${backendPort}` },
  },
];

for (const app of apps) {
  if (!existsSync(app.entry)) {
    console.error(`[${app.name}] Missing runtime: ${app.entry}`);
    console.error("Install dependencies in each project and verify LTIN_BE_DIR/LTIN_ADMIN_DIR.");
    process.exit(1);
  }
}

const children = [];
let stopping = false;

const stopStack = (signal = "SIGTERM") => {
  if (stopping) return;
  stopping = true;
  children.forEach(({ child }) => {
    if (child.exitCode === null && child.signalCode === null) child.kill(signal);
  });
};

process.once("SIGINT", () => stopStack("SIGINT"));
process.once("SIGTERM", () => stopStack("SIGTERM"));

apps.forEach((app) => {
  console.log(`[${app.name}] Starting in ${app.cwd}`);
  const child = spawn(process.execPath, [app.entry, ...app.args], {
    cwd: app.cwd,
    env: { ...process.env, ...app.env },
    stdio: "inherit",
  });
  children.push({ child });

  child.once("error", (error) => {
    console.error(`[${app.name}] Failed to start: ${error.message}`);
    process.exitCode = 1;
    stopStack();
  });

  child.once("exit", (code, signal) => {
    if (stopping) return;
    console.error(`[${app.name}] Exited (${signal || code}); stopping the other services.`);
    process.exitCode = code || 1;
    stopStack();
  });
});
