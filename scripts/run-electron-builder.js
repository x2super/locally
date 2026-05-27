const path = require("node:path");
const { spawnSync } = require("node:child_process");

const root = path.join(__dirname, "..");
const electronExe = path.join(root, "node_modules", "electron", "dist", "electron.exe");
const builderRunner = path.join(root, "scripts", "electron-builder-node.js");
const args = [builderRunner, ...process.argv.slice(2)];

const result = spawnSync(electronExe, args, {
  cwd: root,
  env: {
    ...process.env,
    ELECTRON_RUN_AS_NODE: "1",
    ELECTRON_NO_ASAR: "1"
  },
  stdio: "inherit",
  windowsHide: true
});

process.exit(result.status ?? 1);
