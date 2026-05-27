const { app, BrowserWindow, ipcMain, dialog } = require("electron");
const path = require("node:path");
const { getConfig, setConfig } = require("./config");
const services = require("./service-manager");

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1120,
    height: 760,
    minWidth: 920,
    minHeight: 620,
    backgroundColor: "#f6f7f9",
    title: "Locally",
    icon: path.join(__dirname, "..", "renderer", "assets", "logo.png"),
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  mainWindow.loadFile(path.join(__dirname, "..", "renderer", "index.html"));
}

app.whenReady().then(() => {
  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on("before-quit", async (event) => {
  event.preventDefault();
  await services.stopAll();
  app.exit(0);
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});

ipcMain.handle("config:get", () => getConfig());
ipcMain.handle("config:set", (_event, nextConfig) => setConfig(nextConfig));
ipcMain.handle("service:status", () => services.status());
ipcMain.handle("service:startPhp", (_event, config) => services.startPhp(config));
ipcMain.handle("service:startPhpMyAdmin", (_event, config) => services.startPhpMyAdmin(config));
ipcMain.handle("service:startMysql", (_event, config) => services.startMysql(config));
ipcMain.handle("service:stop", (_event, serviceName) => services.stopService(serviceName));
ipcMain.handle("service:stopAll", () => services.stopAll());
ipcMain.handle("mysql:setRootPassword", (_event, config, password) => services.setMysqlRootPassword(config, password));
ipcMain.handle("open:url", (_event, url) => services.openUrl(url));

ipcMain.handle("dialog:selectWebRoot", async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    title: "Choose web root",
    properties: ["openDirectory", "createDirectory"]
  });

  if (result.canceled || result.filePaths.length === 0) {
    return null;
  }

  return result.filePaths[0];
});
