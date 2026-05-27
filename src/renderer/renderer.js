const state = {
  config: null,
  status: {
    php: false,
    phpmyadmin: false,
    mysql: false
  },
  logs: [],
  toastTimer: null
};

const elements = {
  pageTitle: document.querySelector("#pageTitle"),
  views: {
    dashboard: document.querySelector("#dashboardView"),
    settings: document.querySelector("#settingsView"),
    logs: document.querySelector("#logsView")
  },
  navItems: document.querySelectorAll(".nav-item"),
  phpStatus: document.querySelector("#phpStatus"),
  mysqlStatus: document.querySelector("#mysqlStatus"),
  phpMyAdminStatus: document.querySelector("#phpMyAdminStatus"),
  phpUrl: document.querySelector("#phpUrl"),
  mysqlUrl: document.querySelector("#mysqlUrl"),
  phpMyAdminUrl: document.querySelector("#phpMyAdminUrl"),
  phpToggleButton: document.querySelector("#phpToggleButton"),
  mysqlToggleButton: document.querySelector("#mysqlToggleButton"),
  phpMyAdminToggleButton: document.querySelector("#phpMyAdminToggleButton"),
  openPhpButton: document.querySelector("#openPhpButton"),
  openPhpMyAdminButton: document.querySelector("#openPhpMyAdminButton"),
  stopAllButton: document.querySelector("#stopAllButton"),
  settingsForm: document.querySelector("#settingsForm"),
  chooseWebRootButton: document.querySelector("#chooseWebRootButton"),
  applyPasswordButton: document.querySelector("#applyPasswordButton"),
  clearLogsButton: document.querySelector("#clearLogsButton"),
  phpPort: document.querySelector("#phpPort"),
  phpMyAdminPort: document.querySelector("#phpMyAdminPort"),
  mysqlPort: document.querySelector("#mysqlPort"),
  webRoot: document.querySelector("#webRoot"),
  mysqlRootPassword: document.querySelector("#mysqlRootPassword"),
  dashboardLogList: document.querySelector("#dashboardLogList"),
  logList: document.querySelector("#logList"),
  toast: document.querySelector("#toast")
};

const titles = {
  dashboard: "Dashboard",
  settings: "Settings",
  logs: "Logs"
};

function urlFor(port) {
  return `http://127.0.0.1:${port}`;
}

function showToast(message) {
  window.clearTimeout(state.toastTimer);
  elements.toast.textContent = message;
  elements.toast.classList.add("visible");

  state.toastTimer = window.setTimeout(() => {
    elements.toast.classList.remove("visible");
  }, 4200);
}

function addLog(message) {
  state.logs.unshift({
    message,
    time: new Date()
  });

  state.logs = state.logs.slice(0, 100);
  renderLogs();
}

function renderStatusElement(element, running) {
  element.textContent = running ? "Running" : "Stopped";
  element.classList.toggle("running", running);
}

function renderLogs() {
  function renderInto(target, logs) {
    target.replaceChildren();

    if (logs.length === 0) {
      const empty = document.createElement("div");
      empty.className = "empty-log";
      empty.textContent = "No alerts yet.";
      target.append(empty);
      return;
    }

    for (const entry of logs) {
      const time = entry.time.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit"
      });

      const row = document.createElement("div");
      const timestamp = document.createElement("span");
      const message = document.createElement("span");

      row.className = "log-entry";
      timestamp.className = "log-time";
      message.className = "log-message";
      timestamp.textContent = time;
      message.textContent = entry.message;

      row.append(timestamp, message);
      target.append(row);
    }
  }

  renderInto(elements.dashboardLogList, state.logs.slice(0, 5));
  renderInto(elements.logList, state.logs);
}

function render() {
  elements.phpPort.value = state.config.phpPort;
  elements.phpMyAdminPort.value = state.config.phpMyAdminPort;
  elements.mysqlPort.value = state.config.mysqlPort;
  elements.webRoot.value = state.config.webRoot;
  elements.mysqlRootPassword.value = state.config.mysqlRootPassword || "";

  elements.phpUrl.textContent = urlFor(state.config.phpPort);
  elements.phpMyAdminUrl.textContent = urlFor(state.config.phpMyAdminPort);
  elements.mysqlUrl.textContent = `127.0.0.1:${state.config.mysqlPort}`;

  renderStatusElement(elements.phpStatus, state.status.php);
  renderStatusElement(elements.mysqlStatus, state.status.mysql);
  renderStatusElement(elements.phpMyAdminStatus, state.status.phpmyadmin);

  elements.phpToggleButton.textContent = state.status.php ? "Stop" : "Start";
  elements.mysqlToggleButton.textContent = state.status.mysql ? "Stop" : "Start";
  elements.phpMyAdminToggleButton.textContent = state.status.phpmyadmin ? "Stop" : "Start";
  renderLogs();
}

function setView(viewName) {
  for (const [name, view] of Object.entries(elements.views)) {
    view.classList.toggle("active", name === viewName);
  }

  for (const item of elements.navItems) {
    item.classList.toggle("active", item.dataset.view === viewName);
  }

  elements.pageTitle.textContent = titles[viewName];
}

function readFormConfig() {
  return {
    phpPort: Number(elements.phpPort.value),
    phpMyAdminPort: Number(elements.phpMyAdminPort.value),
    mysqlPort: Number(elements.mysqlPort.value),
    webRoot: elements.webRoot.value.trim(),
    mysqlRootPassword: elements.mysqlRootPassword.value
  };
}

async function runAction(action, successMessage) {
  try {
    state.status = await action();
    render();

    if (successMessage) {
      addLog(successMessage);
      showToast(successMessage);
    }
  } catch (error) {
    const message = error.message || "Something went wrong.";
    addLog(message);
    showToast(message);
  }
}

async function saveConfig() {
  state.config = await window.locally.setConfig(readFormConfig());
  render();
}

for (const item of elements.navItems) {
  item.addEventListener("click", () => setView(item.dataset.view));
}

elements.settingsForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  await saveConfig();
  addLog("Settings saved.");
  showToast("Settings saved.");
});

elements.chooseWebRootButton.addEventListener("click", async () => {
  const folder = await window.locally.selectWebRoot();

  if (!folder) {
    return;
  }

  elements.webRoot.value = folder;
  await saveConfig();
  addLog("Web root updated.");
  showToast("Web root updated.");
});

elements.phpToggleButton.addEventListener("click", async () => {
  await saveConfig();

  if (state.status.php) {
    await runAction(() => window.locally.stopService("php"), "PHP server stopped.");
    return;
  }

  await runAction(() => window.locally.startPhp(state.config), "PHP server started.");
});

elements.mysqlToggleButton.addEventListener("click", async () => {
  await saveConfig();

  if (state.status.mysql) {
    await runAction(() => window.locally.stopService("mysql"), "Database stopped.");
    return;
  }

  await runAction(() => window.locally.startMysql(state.config), "Database started.");
});

elements.phpMyAdminToggleButton.addEventListener("click", async () => {
  await saveConfig();

  if (state.status.phpmyadmin) {
    await runAction(() => window.locally.stopService("phpmyadmin"), "phpMyAdmin stopped.");
    return;
  }

  await runAction(() => window.locally.startPhpMyAdmin(state.config), "phpMyAdmin started.");
});

elements.stopAllButton.addEventListener("click", async () => {
  await runAction(() => window.locally.stopAll(), "All services stopped.");
});

elements.openPhpButton.addEventListener("click", () => {
  window.locally.openUrl(urlFor(state.config.phpPort));
  addLog("Opened PHP / HTML site.");
});

elements.openPhpMyAdminButton.addEventListener("click", () => {
  window.locally.openUrl(urlFor(state.config.phpMyAdminPort));
  addLog("Opened phpMyAdmin.");
});

elements.applyPasswordButton.addEventListener("click", async () => {
  await saveConfig();

  if (!state.config.mysqlRootPassword) {
    addLog("MySQL root password was not applied because the field is empty.");
    showToast("Enter a MySQL root password first.");
    return;
  }

  await runAction(
    async () => {
      await window.locally.setMysqlRootPassword(state.config, state.config.mysqlRootPassword);
      return window.locally.getStatus();
    },
    "MySQL root password applied."
  );
});

elements.clearLogsButton.addEventListener("click", () => {
  state.logs = [];
  renderLogs();
  showToast("Logs cleared.");
});

async function init() {
  state.config = await window.locally.getConfig();
  state.status = await window.locally.getStatus();
  addLog("Locally is ready.");
  render();
}

init();
