// -*- coding: utf-8 -*-
// Gestor de descargas locales (demo, libro completo y paquete modular de audio .mp3)
// Compatible con POST /api/library/requestDownload y /api/library/downloadStream/:ticket.

(() => {
  const EZ = (window.ELAPSZERO = window.ELAPSZERO || {});
  const IDB_NAME = "elapszero_biblioteca_pkgs_v1";
  const IDB_STORE = "packages";
  const KEYS_VAULT = "ez_bib_content_keys_v1";

  let idbPromise = null;
  let installedCache = {};
  let contentKeysCache = {};
  const failedRetryMap = new Map();

  function baseBackend() {
    return String((EZ.CONFIG && EZ.CONFIG.BACKEND_URL) || "").replace(/\/$/, "");
  }

  function abrirIDB() {
    if (idbPromise) return idbPromise;
    idbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE, { keyPath: "pkgKey" });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return idbPromise;
  }

  async function idbPut(record) {
    const db = await abrirIDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, "readwrite");
      tx.objectStore(IDB_STORE).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  async function idbGet(pkgKey) {
    const db = await abrirIDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, "readonly");
      const req = tx.objectStore(IDB_STORE).get(pkgKey);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  }

  async function idbDelete(pkgKey) {
    const db = await abrirIDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, "readwrite");
      tx.objectStore(IDB_STORE).delete(pkgKey);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  async function idbListAll() {
    const db = await abrirIDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, "readonly");
      const req = tx.objectStore(IDB_STORE).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  }

  async function inicializar() {
    const savedKeys = await EZ.Cuenta.secureLoad(KEYS_VAULT);
    contentKeysCache = (savedKeys && typeof savedKeys === "object") ? savedKeys : {};
    await refrescarInstalados();
    return installedCache;
  }

  async function guardarClaveContenido(bookId, keyB64) {
    if (!bookId || !keyB64) return;
    contentKeysCache[bookId] = String(keyB64).trim();
    await EZ.Cuenta.secureSave(KEYS_VAULT, contentKeysCache);
  }

  function obtenerClaveContenido(bookId) {
    return contentKeysCache[bookId] || "";
  }

  async function refrescarInstalados() {
    if (window.ELAPSZERO_BOOKS_FS && window.ELAPSZERO_BOOKS_FS.listInstalled) {
      const res = await window.ELAPSZERO_BOOKS_FS.listInstalled();
      installedCache = (res && res.ok && res.installed) ? res.installed : {};
      return installedCache;
    }

    const rows = await idbListAll();
    const out = {};
    for (const r of rows) {
      if (!r || !r.bookId || !r.kind) continue;
      out[r.bookId] = out[r.bookId] || { demo: null, full: null, audio: null };
      out[r.bookId][r.kind] = { sizeBytes: Number(r.sizeBytes || 0), installedAt: r.installedAt || "", bookVersion: r.bookVersion || "", bookUpdatedAt: r.bookUpdatedAt || "" };
    }
    installedCache = out;
    return installedCache;
  }

  function obtenerEstadoInstalacion(bookId) {
    const cur = installedCache[bookId];
    if (!cur) return { demo: null, full: null, audio: null };
    return { demo: cur.demo || null, full: cur.full || null, audio: cur.audio || null };
  }

  function obtenerTodosInstalados() {
    return { ...installedCache };
  }

  async function guardarPaqueteLocal(bookId, kind, filesArray, metaInfo = {}) {
    let totalBytes = 0;
    const filesForStorage = [];
    for (const f of filesArray) {
      totalBytes += f.bytes.byteLength;
      filesForStorage.push({
        path: f.path,
        dataBase64: EZ.MiniUnzip.bytesToBase64(f.bytes),
      });
    }

    if (window.ELAPSZERO_BOOKS_FS && window.ELAPSZERO_BOOKS_FS.writeFiles) {
      const res = await window.ELAPSZERO_BOOKS_FS.writeFiles({ bookId, kind, files: filesForStorage });
      if (!res || !res.ok) throw new Error(res?.error || "No se pudo guardar el paquete en disco.");
    } else {
      const map = {};
      for (const f of filesForStorage) map[f.path] = f.dataBase64;
      await idbPut({
        pkgKey: `${bookId}::${kind}`,
        bookId,
        kind,
        sizeBytes: totalBytes,
        installedAt: new Date().toISOString(),
        bookVersion: String(metaInfo.bookVersion || ""),
        bookUpdatedAt: String(metaInfo.bookUpdatedAt || ""),
        files: map,
      });
    }

    await refrescarInstalados();
    return { sizeBytes: totalBytes };
  }

  async function leerArchivoDirecto(bookId, kind, cleanRelPath, asBase64) {
    if (window.ELAPSZERO_BOOKS_FS && window.ELAPSZERO_BOOKS_FS.readFile) {
      const res = await window.ELAPSZERO_BOOKS_FS.readFile({ bookId, kind, relPath: cleanRelPath, asBase64 });
      if (!res || !res.ok) return null;
      return res.data;
    }

    const rec = await idbGet(`${bookId}::${kind}`);
    if (!rec || !rec.files || !rec.files[cleanRelPath]) return null;
    const b64 = rec.files[cleanRelPath];
    if (asBase64) return b64;
    return new TextDecoder("utf-8").decode(EZ.MiniUnzip.base64ToBytes(b64));
  }

  async function leerArchivoPaquete(bookId, kind, relPath, asBase64 = false) {
    const clean = String(relPath || "").replace(/\\/g, "/").replace(/^\/+/, "");
    const encontrado = await leerArchivoDirecto(bookId, kind, clean, asBase64);
    if (encontrado !== null && encontrado !== undefined) return encontrado;

    // Si es un archivo dentro de audio/ y no venía embebido en demo/full, leer del paquete modular "audio"
    if (kind !== "audio" && clean.toLowerCase().startsWith("audio/")) {
      return await leerArchivoDirecto(bookId, "audio", clean, asBase64);
    }
    return null;
  }

  async function borrarPaquete(bookId, kind) {
    if (window.ELAPSZERO_BOOKS_FS && window.ELAPSZERO_BOOKS_FS.deletePackage) {
      await window.ELAPSZERO_BOOKS_FS.deletePackage({ bookId, kind });
    } else {
      await idbDelete(`${bookId}::${kind}`);
    }
    await refrescarInstalados();
  }

  // Al verificar compra se elimina solo la demo; el paquete modular de audio se conserva intacto
  async function limpiarDemoTrasCompra(bookId) {
    const st = obtenerEstadoInstalacion(bookId);
    if (st && st.demo) {
      await borrarPaquete(bookId, "demo");
    }
  }

  function puedeReintentarEnGracia(bookId, kind) {
    const ts = failedRetryMap.get(`${bookId}::${kind}`) || 0;
    return ts > 0 && (Date.now() - ts) <= 5 * 60 * 1000;
  }

  async function reportarErrorRedAlServidor(bookId, kind) {
    try {
      const cuenta = EZ.Cuenta.obtenerEstado();
      const idToken = cuenta.autenticado ? await EZ.Cuenta.obtenerIdTokenVigente().catch(() => "") : "";
      if (!idToken && kind === "full") return;
      await fetch(`${baseBackend()}/api/library/reportDownloadError`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idToken,
          deviceId: await EZ.Cuenta.obtenerDeviceId(),
          sessionVersion: (cuenta.auth && cuenta.auth.sessionVersion) || "",
          bookId,
          kind,
        }),
      });
    } catch {}
  }

  async function descargarPaquete(bookId, kind, onProgress, opts = {}) {
    const cuenta = EZ.Cuenta.obtenerEstado();
    if (kind === "full" && !cuenta.autenticado) {
      throw new Error("Inicia sesión con tu cuenta de itch.io para descargar el libro completo.");
    }

    if (kind === "demo" && cuenta.autenticado && !cuenta.isAdmin && EZ.Cuenta.poseeLibro(bookId)) {
      await limpiarDemoTrasCompra(bookId);
      throw new Error("Ya adquiriste este libro. La demo se eliminó y deshabilitó permanentemente.");
    }

    const etiqueta = kind === "demo" ? "la demo" : kind === "audio" ? "el paquete de audio" : "el libro";
    const retryKey = `${bookId}::${kind}`;
    if (onProgress) onProgress(12, `Solicitando enlace temporal para ${etiqueta}…`);

    const idToken = cuenta.autenticado ? await EZ.Cuenta.obtenerIdTokenVigente().catch(() => "") : "";
    const resp = await fetch(`${baseBackend()}/api/library/requestDownload`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        idToken,
        deviceId: await EZ.Cuenta.obtenerDeviceId(),
        sessionVersion: (cuenta.auth && cuenta.auth.sessionVersion) || "",
        bookId,
        kind,
        isUpdate: Boolean(opts && opts.isUpdate),
      }),
    });
    const data = await resp.json().catch(() => ({}));
    if (resp.status === 401 && (data.revoked || data.sessionExpired)) {
      await EZ.Cuenta.notificarSesionExpirada(data);
      const err = new Error(data.message || "Tu sesión expiró porque tienes más de 2 dispositivos activos.");
      err.sessionExpiredHandled = true;
      throw err;
    }
    if (!resp.ok || !data.ok) {
      if (data.purgeDemo && !cuenta.isAdmin) await limpiarDemoTrasCompra(bookId);
      throw new Error(data.message || `El servidor rechazó la descarga de ${etiqueta}.`);
    }

    if (data.contentKey) {
      await guardarClaveContenido(bookId, data.contentKey);
    }
    if (cuenta.autenticado && data.downloads) {
      await EZ.Cuenta.actualizarDownloadsLocal(data.downloads, bookId, kind, data.nextAllowedAt);
    }

    let buffer;
    try {
      if (onProgress) onProgress(30, `Descargando ${etiqueta} desde enlace temporal…`);
      const dlResp = await fetch(data.downloadUrl);
      if (!dlResp.ok) {
        throw new Error(`Error al descargar ${etiqueta} (HTTP ${dlResp.status}).`);
      }

      const total = Number(dlResp.headers.get("content-length") || data.sizeBytes || 0);
      if (dlResp.body && dlResp.body.getReader && total > 0) {
        const reader = dlResp.body.getReader();
        const chunks = [];
        let received = 0;
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          chunks.push(value);
          received += value.byteLength;
          const pct = Math.min(84, 30 + Math.round((received / total) * 54));
          if (onProgress) onProgress(pct, `Descargando ${etiqueta} (${formatearBytes(received)} / ${formatearBytes(total)})…`);
        }
        const merged = new Uint8Array(received);
        let off = 0;
        for (const c of chunks) { merged.set(c, off); off += c.byteLength; }
        buffer = merged.buffer;
      } else {
        buffer = await dlResp.arrayBuffer();
      }
    } catch (netErr) {
      failedRetryMap.set(retryKey, Date.now());
      await reportarErrorRedAlServidor(bookId, kind);
      throw new Error(`${netErr.message || "Error de red durante la descarga."} Puedes reintentar durante los próximos 5 minutos.`);
    }

    failedRetryMap.delete(retryKey);
    if (onProgress) onProgress(88, kind === "audio" ? "Instalando pistas de música y sonido (.mp3)…" : "Descomprimiendo paquete del libro…");
    const files = await EZ.MiniUnzip.descomprimirZip(buffer);
    await guardarPaqueteLocal(bookId, kind, files, { bookVersion: (opts && opts.bookVersion) || "", bookUpdatedAt: (opts && opts.bookUpdatedAt) || "" });

    if (kind === "full" && !cuenta.isAdmin) {
      await limpiarDemoTrasCompra(bookId);
    }

    if (onProgress) onProgress(100, kind === "audio" ? "¡Audio instalado y listo offline!" : "¡Instalado y listo para lectura 100% offline!");
    return { ok: true, filesCount: files.length };
  }

  async function descargarConOpcionAudio(bookId, baseKind, incluirAudio, onProgress, opts = {}) {
    if (!incluirAudio) {
      return await descargarPaquete(bookId, baseKind, onProgress, opts);
    }
    await descargarPaquete(bookId, baseKind, (pct, msg) => {
      if (onProgress) onProgress(Math.round(pct * 0.52), msg);
    }, opts);
    await descargarPaquete(bookId, "audio", (pct, msg) => {
      if (onProgress) onProgress(52 + Math.round(pct * 0.48), msg);
    }, opts);
    if (onProgress) onProgress(100, "¡Libro y paquete de audio instalados!");
    return { ok: true, withAudio: true };
  }

  function formatearBytes(n) {
    const v = Number(n || 0);
    if (v < 1024) return `${v} B`;
    if (v < 1024 * 1024) return `${(v / 1024).toFixed(1)} KB`;
    return `${(v / (1024 * 1024)).toFixed(2)} MB`;
  }

  EZ.Descargas = {
    inicializar,
    refrescarInstalados,
    obtenerEstadoInstalacion,
    obtenerTodosInstalados,
    descargarPaquete,
    descargarConOpcionAudio,
    leerArchivoPaquete,
    borrarPaquete,
    limpiarDemoTrasCompra,
    guardarClaveContenido,
    obtenerClaveContenido,
    puedeReintentarEnGracia,
    formatearBytes,
  };
})();
