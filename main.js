const { app, BrowserWindow, ipcMain } = require("electron");
const path = require("path");
const fs = require("fs");

const DATA_FILE = path.join(app.getPath("userData"), "habits.json");

// Disable hardware acceleration to prevent GPU errors
// (No performance impact for this app)
app.disableHardwareAcceleration();

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
    },
    backgroundColor: "#1a1a2e",
    autoHideMenuBar: true,
  });

  mainWindow.loadFile("index.html");

  // Open DevTools in dev mode
  if (process.argv.includes("--dev")) {
    mainWindow.webContents.openDevTools();
  }

  // DevTools mit F12 oder Ctrl+Shift+I öffnen
  mainWindow.webContents.on("before-input-event", (event, input) => {
    if (input.key === "F12" || (input.control && input.shift && input.key === "I")) {
      mainWindow.webContents.toggleDevTools();
    }
  });
}

app.whenReady().then(createWindow);

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

// IPC Handlers for data persistence
ipcMain.handle("load-habits", async () => {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const data = fs.readFileSync(DATA_FILE, "utf8");
      return JSON.parse(data);
    }
    return [];
  } catch (error) {
    console.error("Error loading habits:", error);
    return [];
  }
});

ipcMain.handle("save-habits", async (event, habits) => {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(habits, null, 2));
    return { success: true };
  } catch (error) {
    console.error("Error saving habits:", error);
    return { success: false, error: error.message };
  }
});
