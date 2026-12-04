const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("ELAPSZERO_DESKTOP", {
  platform: process.platform,
});

contextBridge.exposeInMainWorld("ELAPSZERO_SECURE", {
  save: (clave, valor) => ipcRenderer.invoke("secure:save", clave, valor),
  load: (clave) => ipcRenderer.invoke("secure:load", clave),
  remove: (clave) => ipcRenderer.invoke("secure:delete", clave),
  openExternal: (url) => ipcRenderer.invoke("oauth:openExternal", url),
  onDeepLink: (cb) => {
    ipcRenderer.removeAllListeners("oauth:deeplink");
    ipcRenderer.on("oauth:deeplink", (_e, url) => cb(url));
  },
});

contextBridge.exposeInMainWorld("ELAPSZERO_BOOKS_FS", {
  writeFiles: (payload) => ipcRenderer.invoke("books:writeFiles", payload),
  readFile: (payload) => ipcRenderer.invoke("books:readFile", payload),
  deletePackage: (payload) => ipcRenderer.invoke("books:deletePackage", payload),
  listInstalled: () => ipcRenderer.invoke("books:listInstalled"),
});

contextBridge.exposeInMainWorld("ELAPSZERO_UPDATER", {
  downloadAndLaunch: (payload) => ipcRenderer.invoke("updater:downloadAndLaunch", payload),
  downloadAndInstall: (payload) => ipcRenderer.invoke("updater:downloadAndLaunch", payload),
  applyWebOta: (payload) => ipcRenderer.invoke("updater:applyWebOta", payload),
  getOtaMeta: () => ipcRenderer.invoke("updater:getOtaMeta"),
});
