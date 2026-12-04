const { spawnSync } = require("node:child_process");
const { existsSync } = require("node:fs");
const path = require("node:path");

const liveDir = path.resolve(__dirname, "..");
const adminDir = process.env.LTIN_ADMIN_DIR || path.resolve(liveDir, "..", "ltin-admin");

const requiredFiles = [
  path.join(liveDir, "firebase.json"),
  path.join(adminDir, "package.json"),
  path.join(adminDir, "firebase.json"),
];

const missingFiles = requiredFiles.filter((file) => !existsSync(file));
if (missingFiles.length) {
  console.error("Cannot deploy hosting; required files are missing:");
  missingFiles.forEach((file) => console.error(`- ${file}`));
  process.exit(1);
}

const run = (label, command, args, cwd) => {
  console.log(`\n[${label}] ${command} ${args.join(" ")}`);
  const result = spawnSync(command, args, {
    cwd,
    stdio: "inherit",
    shell: process.platform === "win32",
  });

  if (result.error) {
    console.error(`[${label}] Failed to start: ${result.error.message}`);
    process.exit(1);
  }
  if (result.status !== 0) {
    console.error(`[${label}] Failed with exit code ${result.status}`);
    process.exit(result.status || 1);
  }
};

run("Live build", "npm", ["run", "build"], liveDir);
run("Admin build", "npm", ["run", "build"], adminDir);
run("Live Hosting deploy", "firebase", ["deploy", "--only", "hosting"], liveDir);
run("Admin Hosting deploy", "firebase", ["deploy", "--only", "hosting"], adminDir);

console.log("\nBoth Firebase Hosting sites were deployed successfully.");
