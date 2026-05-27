const fs = require("node:fs");
const path = require("node:path");
const { app } = require("electron");
const { bundledPath } = require("./paths");

const defaults = {
  phpPort: 8080,
  phpMyAdminPort: 8081,
  mysqlPort: 3306,
  webRoot: bundledPath("www"),
  mysqlRootPassword: ""
};

function configPath() {
  return path.join(app.getPath("userData"), "locally-config.json");
}

function readConfigFile() {
  try {
    return JSON.parse(fs.readFileSync(configPath(), "utf8"));
  } catch {
    return {};
  }
}

function writeConfigFile(config) {
  fs.mkdirSync(path.dirname(configPath()), { recursive: true });
  fs.writeFileSync(configPath(), JSON.stringify(config, null, 2));
}

function getConfig() {
  return {
    ...defaults,
    ...readConfigFile()
  };
}

function setConfig(nextConfig) {
  const config = getConfig();
  const allowedKeys = Object.keys(defaults);

  for (const key of allowedKeys) {
    if (Object.prototype.hasOwnProperty.call(nextConfig, key)) {
      config[key] = nextConfig[key];
    }
  }

  writeConfigFile(config);
  return config;
}

module.exports = {
  getConfig,
  setConfig
};
