const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("locally", {
  getConfig: () => ipcRenderer.invoke("config:get"),
  setConfig: (config) => ipcRenderer.invoke("config:set", config),
  getStatus: () => ipcRenderer.invoke("service:status"),
  startPhp: (config) => ipcRenderer.invoke("service:startPhp", config),
  startPhpMyAdmin: (config) => ipcRenderer.invoke("service:startPhpMyAdmin", config),
  startMysql: (config) => ipcRenderer.invoke("service:startMysql", config),
  stopService: (serviceName) => ipcRenderer.invoke("service:stop", serviceName),
  stopAll: () => ipcRenderer.invoke("service:stopAll"),
  setMysqlRootPassword: (config, password) => ipcRenderer.invoke("mysql:setRootPassword", config, password),
  openUrl: (url) => ipcRenderer.invoke("open:url", url),
  selectWebRoot: () => ipcRenderer.invoke("dialog:selectWebRoot")
});
