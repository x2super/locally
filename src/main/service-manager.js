const fs = require("node:fs");
const path = require("node:path");
const { spawn } = require("node:child_process");
const { shell } = require("electron");
const { resourcePath } = require("./paths");

const services = {
  php: null,
  phpmyadmin: null,
  mysql: null
};

function exists(filePath) {
  return fs.existsSync(filePath);
}

function phpExe() {
  return resourcePath("php", "php.exe");
}

function mysqlDaemonExe() {
  const mysqlPath = resourcePath("mysql", "bin", "mysqld.exe");
  const mariaPath = resourcePath("mysql", "bin", "mariadbd.exe");
  return exists(mysqlPath) ? mysqlPath : mariaPath;
}

function mysqlAdminExe() {
  const mysqlPath = resourcePath("mysql", "bin", "mysqladmin.exe");
  const mariaPath = resourcePath("mysql", "bin", "mariadb-admin.exe");
  return exists(mysqlPath) ? mysqlPath : mariaPath;
}

function mysqlInstallDbExe() {
  const mariaPath = resourcePath("mysql", "bin", "mariadb-install-db.exe");
  const mysqlPath = resourcePath("mysql", "bin", "mysql_install_db.exe");
  return exists(mariaPath) ? mariaPath : mysqlPath;
}

function phpMyAdminRoot() {
  return resourcePath("phpmyadmin");
}

function mysqlDataDir() {
  return resourcePath("mysql", "data");
}

function mysqlBaseDir() {
  return resourcePath("mysql");
}

function mysqlIsInitialized() {
  return exists(path.join(mysqlDataDir(), "mysql"));
}

function status() {
  return {
    php: Boolean(services.php),
    phpmyadmin: Boolean(services.phpmyadmin),
    mysql: Boolean(services.mysql)
  };
}

function missingBinary(message, filePath) {
  const error = new Error(`${message}: ${filePath}`);
  error.code = "MISSING_BINARY";
  return error;
}

function attachExit(serviceName, child) {
  child.once("exit", () => {
    services[serviceName] = null;
  });
}

function spawnHidden(command, args, options = {}) {
  return spawn(command, args, {
    windowsHide: true,
    stdio: "ignore",
    ...options
  });
}

async function startPhp(config) {
  if (services.php) {
    return status();
  }

  if (!exists(phpExe())) {
    throw missingBinary("PHP executable was not found", phpExe());
  }

  if (!exists(config.webRoot)) {
    fs.mkdirSync(config.webRoot, { recursive: true });
  }

  const child = spawnHidden(phpExe(), [
    "-S",
    `127.0.0.1:${config.phpPort}`,
    "-t",
    config.webRoot
  ]);

  services.php = child;
  attachExit("php", child);
  return status();
}

async function startPhpMyAdmin(config) {
  if (services.phpmyadmin) {
    return status();
  }

  if (!exists(phpExe())) {
    throw missingBinary("PHP executable was not found", phpExe());
  }

  if (!exists(path.join(phpMyAdminRoot(), "index.php"))) {
    throw missingBinary("phpMyAdmin was not found", path.join(phpMyAdminRoot(), "index.php"));
  }

  writePhpMyAdminConfig(config);

  const child = spawnHidden(phpExe(), [
    "-S",
    `127.0.0.1:${config.phpMyAdminPort}`,
    "-t",
    phpMyAdminRoot()
  ]);

  services.phpmyadmin = child;
  attachExit("phpmyadmin", child);
  return status();
}

async function startMysql(config) {
  if (services.mysql) {
    return status();
  }

  if (!exists(mysqlDaemonExe())) {
    throw missingBinary("MySQL/MariaDB daemon was not found", mysqlDaemonExe());
  }

  fs.mkdirSync(mysqlDataDir(), { recursive: true });

  if (!mysqlIsInitialized()) {
    await initializeMysql(config);
  }

  const child = spawnHidden(mysqlDaemonExe(), [
    "--no-defaults",
    `--port=${config.mysqlPort}`,
    `--basedir=${mysqlBaseDir()}`,
    `--datadir=${mysqlDataDir()}`,
    "--console"
  ]);

  services.mysql = child;
  attachExit("mysql", child);
  return status();
}

async function initializeMysql(config) {
  if (!exists(mysqlInstallDbExe())) {
    throw missingBinary("MariaDB install-db executable was not found", mysqlInstallDbExe());
  }

  const args = [
    `--datadir=${mysqlDataDir()}`,
    `--port=${config.mysqlPort}`
  ];

  if (config.mysqlRootPassword) {
    args.push(`--password=${config.mysqlRootPassword}`);
  }

  return new Promise((resolve, reject) => {
    const child = spawnHidden(mysqlInstallDbExe(), args, {
      cwd: mysqlBaseDir()
    });

    child.once("exit", (code) => {
      if (code === 0) {
        resolve(true);
        return;
      }

      reject(new Error("Unable to initialize the MariaDB data directory."));
    });
  });
}

function writePhpMyAdminConfig(config) {
  const secret = "locally-phpmyadmin-secret-32chars";
  const content = `<?php
$cfg['blowfish_secret'] = '${secret}';
$i = 0;
$i++;
$cfg['Servers'][$i]['auth_type'] = 'cookie';
$cfg['Servers'][$i]['host'] = '127.0.0.1';
$cfg['Servers'][$i]['port'] = '${config.mysqlPort}';
$cfg['Servers'][$i]['compress'] = false;
$cfg['Servers'][$i]['AllowNoPassword'] = true;
`;

  fs.writeFileSync(path.join(phpMyAdminRoot(), "config.inc.php"), content);
}

async function stopService(serviceName) {
  const child = services[serviceName];

  if (!child) {
    return status();
  }

  child.kill();
  services[serviceName] = null;
  return status();
}

async function stopAll() {
  await Promise.all([
    stopService("php"),
    stopService("phpmyadmin"),
    stopService("mysql")
  ]);

  return status();
}

async function setMysqlRootPassword(config, password) {
  if (!exists(mysqlAdminExe())) {
    throw missingBinary("mysqladmin executable was not found", mysqlAdminExe());
  }

  return new Promise((resolve, reject) => {
    const args = [
      "-u",
      "root",
      "--host=127.0.0.1",
      `--port=${config.mysqlPort}`,
      "password",
      password
    ];

    const child = spawnHidden(mysqlAdminExe(), args);

    child.once("exit", (code) => {
      if (code === 0) {
        resolve(true);
        return;
      }

      reject(new Error("Unable to set the MySQL root password. The database may already have a password."));
    });
  });
}

function openUrl(url) {
  shell.openExternal(url);
}

module.exports = {
  startPhp,
  startPhpMyAdmin,
  startMysql,
  stopService,
  stopAll,
  setMysqlRootPassword,
  openUrl,
  status
};
