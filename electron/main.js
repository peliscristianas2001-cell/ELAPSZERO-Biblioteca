const { app, BrowserWindow, Menu, ipcMain, safeStorage, shell } = require("electron");
const path = require("path");
const fs = require("fs");
const os = require("os");

const PROTOCOLO = "elapszero";
let mainWin = null;
let pendingDeepLink = null;
let appClosing = false;

function compararSemver(a, b) {
  const pa = String(a || "0").replace(/^v/i, "").split(".").map((n) => parseInt(n, 10) || 0);
  const pb = String(b || "0").replace(/^v/i, "").split(".").map((n) => parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const va = pa[i] || 0;
    const vb = pb[i] || 0;
    if (va > vb) return 1;
    if (va < vb) return -1;
  }
  return 0;
}

function dirOtaWeb() {
  return path.join(app.getPath("userData"), "ota_web");
}

function leerMetaOtaWeb() {
  try {
    const metaPath = path.join(dirOtaWeb(), "ota_meta.json");
    if (!fs.existsSync(metaPath)) return null;
    return JSON.parse(fs.readFileSync(metaPath, "utf8"));
  } catch {
    return null;
  }
}

function resolverIndexHtmlInicial() {
  const defaultHtml = path.join(__dirname, "..", "www", "index.html");
  try {
    const meta = leerMetaOtaWeb();
    const otaHtml = path.join(dirOtaWeb(), "index.html");
    const appVer = String(app.getVersion() || "1.0.0");
    if (meta && meta.version && fs.existsSync(otaHtml) && compararSemver(meta.version, appVer) > 0) {
      return otaHtml;
    }
  } catch {}
  return defaultHtml;
}

function dirSeguro() {
  return path.join(app.getPath("userData"), "secure_store");
}

function archivoSeguro(clave) {
  const dir = dirSeguro();
  fs.mkdirSync(dir, { recursive: true });
  const safe = String(clave || "default").replace(/[^a-zA-Z0-9_-]/g, "_");
  return path.join(dir, `elapszero_${safe}.bin`);
}

function dirLibrosBase() {
  const base = path.join(app.getPath("userData"), "libros");
  fs.mkdirSync(base, { recursive: true });
  return base;
}

function dirLibro(bookId, kind) {
  const safeId = String(bookId || "").replace(/[^a-zA-Z0-9_-]/g, "");
  const safeKind = kind === "full" ? "full" : kind === "audio" ? "audio" : "demo";
  if (!safeId) throw new Error("bookId inválido");
  return path.join(dirLibrosBase(), safeId, safeKind);
}

function calcularTamanoDir(dirPath) {
  if (!fs.existsSync(dirPath)) return 0;
  let total = 0;
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    const full = path.join(dirPath, entry.name);
    if (entry.isDirectory()) total += calcularTamanoDir(full);
    else if (entry.isFile()) total += fs.statSync(full).size;
  }
  return total;
}

function enviarDeepLink(urlStr) {
  if (!urlStr || !String(urlStr).startsWith(`${PROTOCOLO}://`)) return;
  if (mainWin && !mainWin.isDestroyed()) {
    if (mainWin.isMinimized()) mainWin.restore();
    mainWin.focus();
    mainWin.webContents.send("oauth:deeplink", urlStr);
  } else {
    pendingDeepLink = urlStr;
  }
}

if (process.defaultApp) {
  if (process.argv.length >= 2) {
    app.setAsDefaultProtocolClient(PROTOCOLO, process.execPath, [path.resolve(process.argv[1])]);
  }
} else {
  app.setAsDefaultProtocolClient(PROTOCOLO);
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on("second-instance", (_event, argv) => {
    if (appClosing) return;
    const link = argv.find((a) => String(a).startsWith(`${PROTOCOLO}://`));
    if (link) enviarDeepLink(link);
    else if (mainWin && !mainWin.isDestroyed()) {
      if (mainWin.isMinimized()) mainWin.restore();
      mainWin.focus();
    }
  });
}

app.on("open-url", (event, urlStr) => {
  event.preventDefault();
  enviarDeepLink(urlStr);
});

ipcMain.handle("secure:save", (_e, clave, valor) => {
  try {
    const raw = typeof valor === "string" ? valor : JSON.stringify(valor);
    const fp = archivoSeguro(clave);
    if (safeStorage.isEncryptionAvailable()) {
      fs.writeFileSync(fp, safeStorage.encryptString(raw));
    } else {
      fs.writeFileSync(fp, Buffer.from(raw, "utf8"));
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

ipcMain.handle("secure:load", (_e, clave) => {
  try {
    const fp = archivoSeguro(clave);
    if (!fs.existsSync(fp)) return { ok: true, value: null };
    const buf = fs.readFileSync(fp);
    const txt = safeStorage.isEncryptionAvailable() ? safeStorage.decryptString(buf) : buf.toString("utf8");
    return { ok: true, value: txt };
  } catch (err) {
    return { ok: false, value: null, error: err.message };
  }
});

ipcMain.handle("secure:delete", (_e, clave) => {
  try {
    const fp = archivoSeguro(clave);
    if (fs.existsSync(fp)) fs.unlinkSync(fp);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

ipcMain.handle("oauth:openExternal", async (_e, urlStr) => {
  const s = String(urlStr || "");
  if (!/^https?:\/\//i.test(s)) return { ok: false, error: "URL no permitida" };
  await shell.openExternal(s);
  return { ok: true };
});

ipcMain.handle("books:writeFiles", (_e, { bookId, kind, files }) => {
  try {
    const target = dirLibro(bookId, kind);
    if (fs.existsSync(target)) fs.rmSync(target, { recursive: true, force: true });
    fs.mkdirSync(target, { recursive: true });

    let totalBytes = 0;
    for (const item of files || []) {
      const rel = String(item.path || "").replace(/\\/g, "/").replace(/^\/+/, "");
      if (!rel || rel.includes("..")) continue;
      const dest = path.join(target, rel);
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      const buf = Buffer.from(item.dataBase64 || "", "base64");
      fs.writeFileSync(dest, buf);
      totalBytes += buf.length;
    }
    return { ok: true, sizeBytes: totalBytes };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

ipcMain.handle("books:readFile", (_e, { bookId, kind, relPath, asBase64 }) => {
  try {
    const base = dirLibro(bookId, kind);
    const rel = String(relPath || "").replace(/\\/g, "/").replace(/^\/+/, "");
    if (!rel || rel.includes("..")) return { ok: false, error: "Ruta inválida" };
    const full = path.join(base, rel);
    if (!fs.existsSync(full)) return { ok: false, notFound: true };
    const buf = fs.readFileSync(full);
    return { ok: true, data: asBase64 ? buf.toString("base64") : buf.toString("utf8") };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

ipcMain.handle("books:deletePackage", (_e, { bookId, kind }) => {
  try {
    const target = dirLibro(bookId, kind);
    if (fs.existsSync(target)) fs.rmSync(target, { recursive: true, force: true });
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

ipcMain.handle("books:listInstalled", () => {
  try {
    const base = dirLibrosBase();
    const out = {};
    for (const entry of fs.readdirSync(base, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const bid = entry.name;
      const demoDir = path.join(base, bid, "demo");
      const fullDir = path.join(base, bid, "full");
      const audioDir = path.join(base, bid, "audio");
      const hasDemo = fs.existsSync(demoDir);
      const hasFull = fs.existsSync(fullDir);
      const hasAudio = fs.existsSync(audioDir);
      if (hasDemo || hasFull || hasAudio) {
        out[bid] = {
          demo: hasDemo ? { sizeBytes: calcularTamanoDir(demoDir) } : null,
          full: hasFull ? { sizeBytes: calcularTamanoDir(fullDir) } : null,
          audio: hasAudio ? { sizeBytes: calcularTamanoDir(audioDir) } : null,
        };
      }
    }
    return { ok: true, installed: out };
  } catch (err) {
    return { ok: false, installed: {}, error: err.message };
  }
});

ipcMain.handle("updater:getOtaMeta", () => {
  return { ok: true, meta: leerMetaOtaWeb(), appVersion: String(app.getVersion() || "1.0.0") };
});

// Actualización OTA silenciosa en PC: guarda los archivos en userData/ota_web sin abrir ventanas ni mostrar ZIPs
ipcMain.handle("updater:applyWebOta", (_e, { version, files }) => {
  try {
    if (!version || !Array.isArray(files) || !files.length) {
      return { ok: false, error: "Paquete de actualización vacío o inválido." };
    }
    const targetDir = dirOtaWeb();
    const tempDir = `${targetDir}_tmp_${Date.now()}`;
    fs.mkdirSync(tempDir, { recursive: true });

    let hasIndex = false;
    for (const item of files) {
      const rel = String(item.path || "").replace(/\\/g, "/").replace(/^\/+/, "");
      if (!rel || rel.includes("..")) continue;
      if (rel.toLowerCase() === "index.html") hasIndex = true;
      const dest = path.join(tempDir, rel);
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.writeFileSync(dest, Buffer.from(item.dataBase64 || "", "base64"));
    }

    if (!hasIndex) {
      fs.rmSync(tempDir, { recursive: true, force: true });
      return { ok: false, error: "El paquete OTA no contiene index.html." };
    }

    fs.writeFileSync(
      path.join(tempDir, "ota_meta.json"),
      JSON.stringify({ version: String(version), updatedAt: new Date().toISOString(), filesCount: files.length }, null, 2),
      "utf8"
    );

    if (fs.existsSync(targetDir)) fs.rmSync(targetDir, { recursive: true, force: true });
    fs.renameSync(tempDir, targetDir);

    if (mainWin && !mainWin.isDestroyed()) {
      setTimeout(() => {
        if (mainWin && !mainWin.isDestroyed()) {
          mainWin.loadFile(path.join(targetDir, "index.html"));
        }
      }, 350);
    }
    return { ok: true, mode: "electron_ota_web" };
  } catch (err) {
    return { ok: false, error: err.message || "No se pudo aplicar la actualización OTA." };
  }
});

ipcMain.handle("updater:downloadAndLaunch", async (_e, { url, fileName }) => {
  try {
    const s = String(url || "");
    if (!/^https:\/\//i.test(s)) return { ok: false, error: "URL de actualización inválida." };
    const safeName = String(fileName || "ELAPSZERO_Biblioteca_Update.exe").replace(/[^a-zA-Z0-9._-]/g, "_");
    if (!/\.(exe|msi)$/i.test(safeName)) {
      return { ok: false, error: "Solo se permiten instaladores oficiales (.exe / .msi)." };
    }
    const resp = await fetch(s);
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const arrBuf = await resp.arrayBuffer();
    const dest = path.join(os.tmpdir(), safeName);
    fs.writeFileSync(dest, Buffer.from(arrBuf));
    await shell.openPath(dest);
    return { ok: true, path: dest };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

function createWindow() {
  mainWin = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 920,
    minHeight: 620,
    backgroundColor: "#0d1016",
    title: "ELAPSZERO Biblioteca",
    icon: path.join(__dirname, "icon.png"),
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      devTools: false,
    },
  });

  Menu.setApplicationMenu(null);
  mainWin.webContents.on("devtools-opened", () => mainWin.webContents.closeDevTools());
  // Bloquear ventanas emergentes accidentales en blanco dentro de Electron
  mainWin.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(String(url || ""))) {
      shell.openExternal(url);
    }
    return { action: "deny" };
  });

  mainWin.loadFile(resolverIndexHtmlInicial());

  mainWin.on("closed", () => {
    mainWin = null;
  });

  mainWin.webContents.on("did-finish-load", () => {
    if (pendingDeepLink) {
      const link = pendingDeepLink;
      pendingDeepLink = null;
      enviarDeepLink(link);
    }
  });
}

app.on("before-quit", () => {
  appClosing = true;
});

app.whenReady().then(() => {
  const initialLink = process.argv.find((a) => String(a).startsWith(`${PROTOCOLO}://`));
  if (initialLink) pendingDeepLink = initialLink;
  createWindow();
  app.on("activate", () => {
    if (!appClosing && BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  appClosing = true;
  if (process.platform !== "darwin") {
    app.quit();
    setTimeout(() => app.exit(0), 250);
  }
});
