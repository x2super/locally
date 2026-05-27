const path = require("node:path");
const { app } = require("electron");

function rootPath() {
  if (app.isPackaged) {
    return process.resourcesPath;
  }

  return path.join(__dirname, "..", "..");
}

function resourcePath(...parts) {
  return path.join(rootPath(), "resources", ...parts);
}

function bundledPath(...parts) {
  return path.join(rootPath(), ...parts);
}

module.exports = {
  rootPath,
  resourcePath,
  bundledPath
};
