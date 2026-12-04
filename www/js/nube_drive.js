// -*- coding: utf-8 -*-
// Almacenamiento en la nube unificado con Google Drive personal del usuario.
// Carpeta: Save Libros Interactivos/<Nombre del Libro>.json
// 100% compatible con los archivos de guardado de las versiones individuales.

(() => {
  const EZ = (window.ELAPSZERO = window.ELAPSZERO || {});

  const ROOT_FOLDER_NAME = "Save Libros Interactivos";
  const DRIVE_API = "https://www.googleapis.com/drive/v3";
  const DRIVE_UPLOAD_API = "https://www.googleapis.com/upload/drive/v3";
  const FOLDER_MIME = "application/vnd.google-apps.folder";
  const STORE_KEY_GDRIVE = "ez_bib_gdrive_auth_v1";

  let authCache = null;
  let rootFolderId = null;
  let fileIdByName = new Map();
  let oauthResolver = null;
  let listenersAttached = false;
  let estado = {
    conectado: false,
    email: "",
    ultimaSync: null,
    ultimoError: "",
  };

  function baseBackend() {
    return String((EZ.CONFIG && EZ.CONFIG.BACKEND_URL) || "").replace(/\/$/, "");
  }

  function esNativo() {
    return Boolean(
      window.ELAPSZERO_DESKTOP ||
      (window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform())
    );
  }

  function registrarListeners() {
    if (listenersAttached) return;
    listenersAttached = true;

    window.addEventListener("message", (ev) => {
      if (ev && ev.data && ev.data.type === "ELAPSZERO_GDRIVE_OAUTH" && ev.data.payloadB64) {
        if (oauthResolver) {
          const fn = oauthResolver;
          oauthResolver = null;
          fn(ev.data.payloadB64);
        }
      }
    });

    window.addEventListener("elapszero:deeplink", (ev) => {
      const urlStr = ev.detail && ev.detail.url ? ev.detail.url : "";
      if (!urlStr.startsWith("elapszero://gdrive-callback")) return;
      const hashIdx = urlStr.indexOf("#");
      const q = hashIdx >= 0 ? urlStr.slice(hashIdx + 1) : (urlStr.split("?")[1] || "");
      const payload = new URLSearchParams(q).get("payload") || "";
      if (payload && oauthResolver) {
        const fn = oauthResolver;
        oauthResolver = null;
        fn(payload);
      }
    });
  }

  async function inicializar() {
    registrarListeners();
    const saved = await EZ.Cuenta.secureLoad(STORE_KEY_GDRIVE);
    if (saved && (saved.accessToken || saved.refreshToken)) {
      authCache = saved;
      estado.conectado = true;
      estado.email = saved.email || "";
      estado.ultimaSync = saved.ultimaSync || null;
    }
    return obtenerEstado();
  }

  async function conectarOAuth() {
    registrarListeners();
    const stateTag = `${esNativo() ? "native" : "web"}_${Date.now()}`;
    const url = `${baseBackend()}/api/gdrive/start?state=${encodeURIComponent(stateTag)}`;
    const promesa = new Promise((resolve) => {
      oauthResolver = resolve;
    });

    if (window.ELAPSZERO_SECURE && window.ELAPSZERO_SECURE.openExternal) {
      await window.ELAPSZERO_SECURE.openExternal(url);
    } else {
      window.open(url, "elapszero_gdrive_oauth", "width=560,height=700");
    }

    const payloadB64 = await promesa;
    return await aplicarPayloadB64(payloadB64);
  }

  async function aplicarPayloadB64(payloadB64) {
    const clean = String(payloadB64 || "").trim();
    if (!clean) throw new Error("Código de Google Drive vacío.");
    const jsonStr = new TextDecoder("utf-8").decode(EZ.MiniUnzip.base64ToBytes(clean));
    const parsed = JSON.parse(jsonStr);
    if (!parsed.accessToken && !parsed.refreshToken) {
      throw new Error("El código recibido no contiene tokens válidos de Google Drive.");
    }
    authCache = {
      accessToken: parsed.accessToken || "",
      refreshToken: parsed.refreshToken || "",
      expiresAt: parsed.expiresAt || (Date.now() + 3400 * 1000),
      email: parsed.email || "",
      ultimaSync: null,
    };
    estado = { conectado: true, email: authCache.email, ultimaSync: null, ultimoError: "" };
    await EZ.Cuenta.secureSave(STORE_KEY_GDRIVE, authCache);
    return obtenerEstado();
  }

  async function desconectar() {
    authCache = null;
    rootFolderId = null;
    fileIdByName.clear();
    estado = { conectado: false, email: "", ultimaSync: null, ultimoError: "" };
    await EZ.Cuenta.secureDelete(STORE_KEY_GDRIVE);
    return obtenerEstado();
  }

  async function obtenerAccessToken() {
    if (!authCache) throw new Error("Google Drive no está conectado.");
    if (authCache.accessToken && Date.now() < Number(authCache.expiresAt || 0) - 60000) {
      return authCache.accessToken;
    }
    if (!authCache.refreshToken) throw new Error("Vuelve a conectar tu cuenta de Google Drive.");

    const resp = await fetch(`${baseBackend()}/api/gdrive/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken: authCache.refreshToken }),
    });
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok || !data.ok || !data.accessToken) {
      if (data.revoked) await desconectar();
      throw new Error(data.message || "No se pudo renovar el acceso a Google Drive.");
    }
    authCache.accessToken = data.accessToken;
    authCache.expiresAt = data.expiresAt || (Date.now() + 3400 * 1000);
    await EZ.Cuenta.secureSave(STORE_KEY_GDRIVE, authCache);
    return authCache.accessToken;
  }

  async function asegurarCarpetaRaiz(token) {
    if (rootFolderId) return rootFolderId;
    const q = `name='${ROOT_FOLDER_NAME}' and mimeType='${FOLDER_MIME}' and trashed=false`;
    const r = await fetch(`${DRIVE_API}/files?q=${encodeURIComponent(q)}&fields=files(id,name)&spaces=drive`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const d = await r.json();
    if (d.files && d.files.length) {
      rootFolderId = d.files[0].id;
      return rootFolderId;
    }
    const c = await fetch(`${DRIVE_API}/files?fields=id`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ name: ROOT_FOLDER_NAME, mimeType: FOLDER_MIME }),
    });
    const cd = await c.json();
    rootFolderId = cd.id;
    return rootFolderId;
  }

  function nombreArchivoLibro(driveSaveName) {
    const clean = String(driveSaveName || "Libro").replace(/[\\/:*?"<>|]+/g, "").trim() || "Libro";
    return `${clean}.json`;
  }

  async function subirGuardadoLibro(driveSaveName, payloadObj) {
    if (!authCache || navigator.onLine === false) return { ok: false, skipped: true };
    const token = await obtenerAccessToken();
    const folderId = await asegurarCarpetaRaiz(token);
    const fileName = nombreArchivoLibro(driveSaveName);

    let fileId = fileIdByName.get(fileName) || null;
    if (!fileId) {
      const q = `name='${fileName.replace(/'/g, "\\'")}' and '${folderId}' in parents and trashed=false`;
      const r = await fetch(`${DRIVE_API}/files?q=${encodeURIComponent(q)}&fields=files(id,name)&spaces=drive`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const d = await r.json();
      if (d.files && d.files.length) {
        fileId = d.files[0].id;
        fileIdByName.set(fileName, fileId);
      }
    }

    const bodyText = JSON.stringify(payloadObj, null, 2);
    if (fileId) {
      const u = await fetch(`${DRIVE_UPLOAD_API}/files/${encodeURIComponent(fileId)}?uploadType=media`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json; charset=utf-8" },
        body: bodyText,
      });
      if (!u.ok) throw new Error(`Error al actualizar ${fileName} en Drive.`);
    } else {
      const boundary = "ez_drive_boundary_" + Date.now();
      const meta = JSON.stringify({ name: fileName, parents: [folderId], mimeType: "application/json" });
      const multipart =
        `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${meta}\r\n` +
        `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${bodyText}\r\n--${boundary}--`;
      const cr = await fetch(`${DRIVE_UPLOAD_API}/files?uploadType=multipart&fields=id`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": `multipart/related; boundary=${boundary}` },
        body: multipart,
      });
      const cd = await cr.json();
      if (!cr.ok || !cd.id) throw new Error(`No se pudo crear ${fileName} en Drive.`);
      fileIdByName.set(fileName, cd.id);
    }

    estado.ultimaSync = new Date().toISOString();
    estado.ultimoError = "";
    authCache.ultimaSync = estado.ultimaSync;
    await EZ.Cuenta.secureSave(STORE_KEY_GDRIVE, authCache);
    return { ok: true, fileName };
  }

  async function descargarGuardadoLibro(driveSaveName) {
    if (!authCache || navigator.onLine === false) return null;
    const token = await obtenerAccessToken();
    const folderId = await asegurarCarpetaRaiz(token);
    const fileName = nombreArchivoLibro(driveSaveName);

    const q = `name='${fileName.replace(/'/g, "\\'")}' and '${folderId}' in parents and trashed=false`;
    const r = await fetch(`${DRIVE_API}/files?q=${encodeURIComponent(q)}&fields=files(id,name,modifiedTime)&spaces=drive`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const d = await r.json();
    if (!d.files || !d.files.length) return null;

    const fileId = d.files[0].id;
    fileIdByName.set(fileName, fileId);
    const dl = await fetch(`${DRIVE_API}/files/${encodeURIComponent(fileId)}?alt=media`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!dl.ok) return null;
    return await dl.json();
  }

  async function listarArchivosEnDrive() {
    if (!authCache || navigator.onLine === false) return [];
    const token = await obtenerAccessToken();
    const folderId = await asegurarCarpetaRaiz(token);
    const q = `'${folderId}' in parents and trashed=false`;
    const r = await fetch(`${DRIVE_API}/files?q=${encodeURIComponent(q)}&fields=files(id,name,modifiedTime,size)&orderBy=modifiedTime desc`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const d = await r.json();
    return Array.isArray(d.files) ? d.files : [];
  }

  function exportarArchivoJson(nombre, obj) {
    const blob = new Blob([JSON.stringify(obj, null, 2)], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = nombreArchivoLibro(nombre);
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function obtenerEstado() {
    return { ...estado };
  }

  EZ.Nube = {
    ROOT_FOLDER_NAME,
    inicializar,
    conectarOAuth,
    aplicarPayloadB64,
    desconectar,
    subirGuardadoLibro,
    descargarGuardadoLibro,
    listarArchivosEnDrive,
    exportarArchivoJson,
    obtenerEstado,
  };
})();
