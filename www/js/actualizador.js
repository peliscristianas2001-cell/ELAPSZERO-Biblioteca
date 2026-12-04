// -*- coding: utf-8 -*-
// Sistema de auto-actualización de ELAPSZERO Biblioteca v2.0:
// 1) PC (Electron): actualización OTA silenciosa en userData/ota_web sin abrir ventanas ni mostrar ZIPs.
// 2) Android (Capacitor) y Web: actualización OTA en Service Worker (incluyendo raíz "/" e "index.html").
// 3) Instaladores nativos (.exe / .apk) solo cuando corresponda, nunca exponiendo web_bundle.zip.

(() => {
  const EZ = (window.ELAPSZERO = window.ELAPSZERO || {});
  const OTA_CACHE = "elapszero-ota-web-v1";
  const OTA_META_KEY = "ez_bib_ota_web_meta_v1";
  const PENDING_APK_KEY = "ez_bib_pending_apk_cleanup_v1";

  let ultimaInfo = null;

  function baseBackend() {
    return String((EZ.CONFIG && EZ.CONFIG.BACKEND_URL) || "").replace(/\/$/, "");
  }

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

  function versionActualEfectiva() {
    if (EZ.OtaWeb && typeof EZ.OtaWeb.obtenerVersionEfectiva === "function") {
      return EZ.OtaWeb.obtenerVersionEfectiva();
    }
    return String((EZ.CONFIG && EZ.CONFIG.APP_VERSION) || "1.0.0");
  }

  // Normaliza rutas dentro de web_bundle.zip sin importar si el usuario comprimió www/ o una subcarpeta
  function normalizarArchivosOta(files) {
    if (!Array.isArray(files) || !files.length) return [];
    let prefix = "";
    const idxEntry = files.find((f) => {
      const p = String(f.path || "").replace(/\\/g, "/").replace(/^\/+/, "");
      return p.toLowerCase() === "index.html" || p.toLowerCase().endsWith("/index.html");
    });
    if (idxEntry) {
      const p = String(idxEntry.path || "").replace(/\\/g, "/").replace(/^\/+/, "");
      const cut = p.toLowerCase().lastIndexOf("index.html");
      if (cut > 0) prefix = p.slice(0, cut);
    }

    const out = [];
    for (const f of files) {
      let clean = String(f.path || "").replace(/\\/g, "/").replace(/^\/+/, "");
      if (prefix && clean.startsWith(prefix)) {
        clean = clean.slice(prefix.length);
      } else {
        clean = clean.replace(/^www\//i, "");
      }
      clean = clean.replace(/^\/+/, "");
      if (!clean || clean.includes("..") || clean.endsWith("/")) continue;
      out.push({ path: clean, bytes: f.bytes });
    }
    return out;
  }

  async function limpiarApkTemporalSiInstalado() {
    try {
      const raw = localStorage.getItem(PENDING_APK_KEY);
      if (!raw) return;
      const pending = JSON.parse(raw);
      const binVer = String((EZ.CONFIG && EZ.CONFIG.APP_VERSION) || "1.0.0");
      const yaActualizado = pending.targetVersion && compararSemver(binVer, pending.targetVersion) >= 0;

      if (yaActualizado || (pending.downloadedAt && Date.now() - Number(pending.downloadedAt) > 10 * 60 * 1000)) {
        if (window.ELAPSZERO_ANDROID_UPDATER && typeof window.ELAPSZERO_ANDROID_UPDATER.deleteApk === "function") {
          await window.ELAPSZERO_ANDROID_UPDATER.deleteApk(pending.fileName || "ELAPSZERO-Biblioteca-update.apk").catch(() => {});
        } else if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Filesystem) {
          const FS = window.Capacitor.Plugins.Filesystem;
          for (const dir of ["CACHE", "DATA", "EXTERNAL", "DOCUMENTS"]) {
            await FS.deleteFile({ path: pending.fileName || "ELAPSZERO-Biblioteca-update.apk", directory: dir }).catch(() => {});
          }
        }
        localStorage.removeItem(PENDING_APK_KEY);
      }
    } catch {}
  }

  async function comprobar() {
    await limpiarApkTemporalSiInstalado();
    const current = versionActualEfectiva();
    if (navigator.onLine === false) {
      return {
        ok: false, hasUpdate: false, hayActualizacion: false, mandatory: false, obligatoria: false,
        currentVersion: current, actual: current, latestVersion: current, nueva: current,
        notes: "", notas: "", message: "Sin conexión.",
      };
    }

    const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), 7000) : null;
    try {
      const resp = await fetch(`${baseBackend()}/api/library/appUpdate`, {
        cache: "no-store",
        signal: ctrl ? ctrl.signal : undefined,
      });
      if (timer) clearTimeout(timer);
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok || !data.ok) {
        return {
          ok: false, hasUpdate: false, hayActualizacion: false, mandatory: false, obligatoria: false,
          currentVersion: current, actual: current, latestVersion: current, nueva: current,
          notes: "", notas: "", message: data.message || "Sin conexión.",
        };
      }
      const latest = String(data.version || data.latestVersion || current).replace(/^v/i, "");
      const minVer = String(data.minVersion || data.minSupportedVersion || "").replace(/^v/i, "").trim();
      const belowMin = Boolean(minVer && compararSemver(current, minVer) < 0);
      const hasUpdate = compararSemver(latest, current) > 0 || belowMin;
      const mandatory = Boolean(
        hasUpdate && (
          data.mandatory === true ||
          data.forceUpdate === true ||
          data.required === true ||
          data.obligatoria === true ||
          belowMin
        )
      );
      const notes = String(data.notes || data.releaseNotes || data.notas || "").trim();
      ultimaInfo = {
        ...data,
        currentVersion: current,
        actual: current,
        latestVersion: latest,
        nueva: latest,
        minVersion: minVer,
        hasUpdate,
        hayActualizacion: hasUpdate,
        mandatory,
        obligatoria: mandatory,
        notes,
        notas: notes,
      };
      return ultimaInfo;
    } catch {
      if (timer) clearTimeout(timer);
      return {
        ok: false, hasUpdate: false, hayActualizacion: false, mandatory: false, obligatoria: false,
        currentVersion: current, actual: current, latestVersion: current, nueva: current,
        notes: "", notas: "", message: "Sin conexión.",
      };
    }
  }

  async function aplicarActualizacionOtaElectron(info, onProgress) {
    if (!info || !info.webBundleStreamUrl) {
      throw new Error("No hay paquete de actualización disponible.");
    }
    if (onProgress) onProgress(15, "Descargando actualización interna…");
    const resp = await fetch(info.webBundleStreamUrl, { cache: "no-store" });
    if (!resp.ok) throw new Error(`Error al descargar actualización (HTTP ${resp.status}).`);
    const buf = await resp.arrayBuffer();

    if (onProgress) onProgress(55, "Preparando archivos…");
    const rawFiles = await EZ.MiniUnzip.descomprimirZip(buf);
    const files = normalizarArchivosOta(rawFiles);
    if (!files.length) throw new Error("El paquete de actualización está vacío.");

    const payloadFiles = files.map((f) => ({
      path: f.path,
      dataBase64: EZ.MiniUnzip.bytesToBase64(f.bytes),
    }));

    if (onProgress) onProgress(82, "Aplicando actualización en segundo plano…");
    const res = await window.ELAPSZERO_UPDATER.applyWebOta({
      version: info.latestVersion,
      files: payloadFiles,
    });
    if (!res || !res.ok) {
      throw new Error((res && res.error) || "No se pudo aplicar la actualización interna.");
    }

    localStorage.setItem(
      OTA_META_KEY,
      JSON.stringify({
        version: info.latestVersion,
        updatedAt: new Date().toISOString(),
        filesCount: files.length,
      })
    );
    if (onProgress) onProgress(100, "¡Actualización aplicada! Reiniciando interfaz…");
    return { ok: true, mode: "electron_ota_web" };
  }

  async function aplicarActualizacionOtaWeb(info, onProgress) {
    if (!info || !info.webBundleStreamUrl) {
      throw new Error("No hay paquete web OTA disponible.");
    }
    if (onProgress) onProgress(15, "Descargando actualización rápida de interfaz…");
    const resp = await fetch(info.webBundleStreamUrl, { cache: "no-store" });
    if (!resp.ok) throw new Error(`Error al descargar paquete OTA (HTTP ${resp.status}).`);
    const buf = await resp.arrayBuffer();

    if (onProgress) onProgress(55, "Descomprimiendo archivos actualizados…");
    const rawFiles = await EZ.MiniUnzip.descomprimirZip(buf);
    const files = normalizarArchivosOta(rawFiles);
    if (!files.length) throw new Error("El paquete OTA está vacío.");

    if ("serviceWorker" in navigator) {
      try {
        await navigator.serviceWorker.register("sw.js");
        await navigator.serviceWorker.ready;
      } catch {}
    }

    if ("caches" in window) {
      if (onProgress) onProgress(78, "Guardando nueva versión en caché local…");
      await caches.delete(OTA_CACHE).catch(() => {});
      const cache = await caches.open(OTA_CACHE);
      const basePath = location.pathname.replace(/[^/]*$/, "");

      for (const f of files) {
        const clean = f.path;
        const lower = clean.toLowerCase();
        const mime = lower.endsWith(".js")
          ? "application/javascript; charset=utf-8"
          : lower.endsWith(".css")
          ? "text/css; charset=utf-8"
          : lower.endsWith(".html")
          ? "text/html; charset=utf-8"
          : lower.endsWith(".json")
          ? "application/json; charset=utf-8"
          : lower.endsWith(".svg")
          ? "image/svg+xml"
          : lower.endsWith(".png")
          ? "image/png"
          : "application/octet-stream";

        const targetUrl = `${location.origin}${basePath}${clean}`;
        await cache.put(
          new Request(targetUrl),
          new Response(f.bytes, { status: 200, headers: { "Content-Type": mime } })
        );

        // Guardar también index.html bajo la ruta raíz "/" para Capacitor Android y Web
        if (lower === "index.html") {
          await cache.put(
            new Request(`${location.origin}${basePath}`),
            new Response(f.bytes, { status: 200, headers: { "Content-Type": mime } })
          );
          if (basePath !== "/") {
            await cache.put(
              new Request(`${location.origin}/`),
              new Response(f.bytes, { status: 200, headers: { "Content-Type": mime } })
            );
          }
        }
      }
    }

    localStorage.setItem(
      OTA_META_KEY,
      JSON.stringify({
        version: info.latestVersion,
        updatedAt: new Date().toISOString(),
        filesCount: files.length,
      })
    );

    if (onProgress) onProgress(100, "¡Actualización aplicada! Reiniciando vista…");
    setTimeout(() => {
      location.replace(`${location.origin}${location.pathname}?ota=${encodeURIComponent(info.latestVersion)}&t=${Date.now()}`);
    }, 450);
    return { ok: true, mode: "ota_web" };
  }

  async function descargarEInstalarApkAndroid(info, onProgress) {
    const fileName = info.apkFileName || `ELAPSZERO-Biblioteca-v${info.latestVersion}.apk`;
    if (onProgress) onProgress(10, "Descargando nueva versión de Android (.apk)…");

    if (window.ELAPSZERO_ANDROID_UPDATER && typeof window.ELAPSZERO_ANDROID_UPDATER.downloadAndInstall === "function") {
      localStorage.setItem(
        PENDING_APK_KEY,
        JSON.stringify({ targetVersion: info.latestVersion, fileName, downloadedAt: Date.now() })
      );
      const res = await window.ELAPSZERO_ANDROID_UPDATER.downloadAndInstall({
        url: info.apkStreamUrl,
        fileName,
        targetVersion: info.latestVersion,
      });
      return { ok: true, mode: "android_native", ...res };
    }

    if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Filesystem) {
      const resp = await fetch(info.apkStreamUrl, { cache: "no-store" });
      if (!resp.ok) throw new Error(`No se pudo descargar el APK (HTTP ${resp.status}).`);
      const buf = await resp.arrayBuffer();
      if (onProgress) onProgress(75, "Preparando instalador de Android…");

      const b64 = EZ.MiniUnzip.bytesToBase64(new Uint8Array(buf));
      const FS = window.Capacitor.Plugins.Filesystem;
      const saved = await FS.writeFile({
        path: fileName,
        data: b64,
        directory: "CACHE",
      });

      localStorage.setItem(
        PENDING_APK_KEY,
        JSON.stringify({ targetVersion: info.latestVersion, fileName, uri: saved.uri, downloadedAt: Date.now() })
      );

      const Opener = window.Capacitor.Plugins.FileOpener || window.Capacitor.Plugins.AppLauncher;
      if (Opener && typeof Opener.open === "function") {
        await Opener.open({ filePath: saved.uri, contentType: "application/vnd.android.package-archive" });
        return { ok: true, mode: "capacitor_opener" };
      }
    }

    const a = document.createElement("a");
    a.href = info.apkStreamUrl;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    return { ok: true, mode: "browser_download" };
  }

  async function instalarActualizacion(onProgress) {
    const info = ultimaInfo || (await comprobar());
    if (!info || !info.hasUpdate) {
      return { ok: false, message: "Ya tienes la última versión instalada." };
    }

    const isAndroid = /Android/i.test(navigator.userAgent || "") || Boolean(window.Capacitor && window.Capacitor.getPlatform && window.Capacitor.getPlatform() === "android");
    const isElectron = Boolean(window.ELAPSZERO_DESKTOP || window.ELAPSZERO_UPDATER || navigator.userAgent.includes("Electron"));

    // 1) PC (Electron): OTA silenciosa en userData/ota_web sin abrir ventanas ni descargar ZIP visible
    if (isElectron && info.hasWebBundle && info.webBundleStreamUrl && window.ELAPSZERO_UPDATER && typeof window.ELAPSZERO_UPDATER.applyWebOta === "function") {
      return await aplicarActualizacionOtaElectron(info, onProgress);
    }

    // 2) Android / Web: OTA web vía Service Worker
    if (!isElectron && info.hasWebBundle && info.webBundleStreamUrl && "caches" in window && location.protocol.startsWith("http")) {
      return await aplicarActualizacionOtaWeb(info, onProgress);
    }

    // 3) PC (Electron): instalador nativo .exe / .msi (NUNCA .zip ni window.open)
    if (isElectron && info.hasWinExe && info.winStreamUrl && /\.(exe|msi)$/i.test(info.winFileName || "")) {
      const fn = window.ELAPSZERO_UPDATER && (window.ELAPSZERO_UPDATER.downloadAndLaunch || window.ELAPSZERO_UPDATER.downloadAndInstall);
      if (typeof fn === "function") {
        if (onProgress) onProgress(30, "Descargando instalador oficial para Windows…");
        return await fn({
          url: info.winStreamUrl,
          fileName: info.winFileName || `ELAPSZERO-Biblioteca-v${info.latestVersion}.exe`,
          version: info.latestVersion,
        });
      }
    }

    // 4) Android: APK nativo si no hubo web_bundle.zip
    if (isAndroid && info.hasApk && info.apkStreamUrl) {
      return await descargarEInstalarApkAndroid(info, onProgress);
    }

    return { ok: false, message: "No se encontró un paquete de actualización compatible para este dispositivo." };
  }

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      limpiarApkTemporalSiInstalado();
    }
  });

  EZ.Actualizador = {
    comprobar,
    instalarActualizacion,
    limpiarApkTemporalSiInstalado,
    versionActualEfectiva,
  };
})();
