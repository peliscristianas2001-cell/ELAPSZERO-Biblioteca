// -*- coding: utf-8 -*-
// Sistema de auto-actualización de ELAPSZERO Biblioteca:
// 1) Actualización OTA web (web_bundle.zip) sin reinstalar APK ni EXE.
// 2) En Android: descarga el APK desde Render, abre el instalador nativo y borra el APK temporal al verificar la instalación.
// 3) En Windows (Electron): instala la actualización nativa automáticamente.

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

  // Limpia cualquier APK descargado previamente una vez verificado que la versión instalada ya es la nueva (o superior)
  async function limpiarApkTemporalSiInstalado() {
    try {
      const raw = localStorage.getItem(PENDING_APK_KEY);
      if (!raw) return;
      const pending = JSON.parse(raw);
      const binVer = String((EZ.CONFIG && EZ.CONFIG.APP_VERSION) || "1.0.0");
      const yaActualizado = pending.targetVersion && compararSemver(binVer, pending.targetVersion) >= 0;

      // Si el puente nativo de Android (Capacitor Filesystem / Plugin nativo) existe, eliminar el APK temporal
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
    try {
      const resp = await fetch(`${baseBackend()}/api/library/appUpdate`, { cache: "no-store" });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok || !data.ok) {
        return {
          ok: false,
          hasUpdate: false,
          hayActualizacion: false,
          mandatory: false,
          obligatoria: false,
          currentVersion: current,
          actual: current,
          latestVersion: current,
          nueva: current,
          notes: "",
          notas: "",
          message: data.message || "Sin conexión.",
        };
      }
      const latest = String(data.version || current).replace(/^v/i, "");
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
      return {
        ok: false,
        hasUpdate: false,
        hayActualizacion: false,
        mandatory: false,
        obligatoria: false,
        currentVersion: current,
        actual: current,
        latestVersion: current,
        nueva: current,
        notes: "",
        notas: "",
        message: "Sin conexión.",
      };
    }
  }

  async function aplicarActualizacionOtaWeb(info, onProgress) {
    if (!info || !info.webBundleStreamUrl) {
      throw new Error("No hay paquete web OTA disponible.");
    }
    if (onProgress) onProgress(15, "Descargando actualización rápida de interfaz…");
    const resp = await fetch(info.webBundleStreamUrl, { cache: "no-store" });
    if (!resp.ok) throw new Error(`Error al descargar paquete OTA (HTTP ${resp.status}).`);
    const buf = await resp.arrayBuffer();

    if (onProgress) onProgress(65, "Aplicando archivos actualizados…");
    const files = await EZ.MiniUnzip.descomprimirZip(buf);
    if (!files || !files.length) throw new Error("El paquete OTA está vacío.");

    if ("caches" in window) {
      const cache = await caches.open(OTA_CACHE);
      const basePath = location.pathname.replace(/[^/]*$/, "");
      for (const f of files) {
        const clean = String(f.path || "").replace(/^www\//i, "").replace(/^\/+/, "");
        if (!clean) continue;
        const mime = clean.endsWith(".js")
          ? "application/javascript; charset=utf-8"
          : clean.endsWith(".css")
          ? "text/css; charset=utf-8"
          : clean.endsWith(".html")
          ? "text/html; charset=utf-8"
          : "application/octet-stream";
        const targetUrl = `${location.origin}${basePath}${clean}`;
        await cache.put(new Request(targetUrl), new Response(f.bytes, { status: 200, headers: { "Content-Type": mime } }));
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
    setTimeout(() => location.reload(), 500);
    return { ok: true, mode: "ota_web" };
  }

  async function descargarEInstalarApkAndroid(info, onProgress) {
    const fileName = info.apkFileName || `ELAPSZERO-Biblioteca-v${info.latestVersion}.apk`;
    if (onProgress) onProgress(10, "Descargando nueva versión de Android (.apk)…");

    // 1) Si existe el plugin nativo de actualización Android, descarga en caché interna, instala y borra al terminar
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

    // 2) Fallback Capacitor Filesystem + FileOpener (descarga vía stream proxy, guarda en caché privada y abre instalador)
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

    // 3) Fallback navegador / WebView estándar: descarga directa del stream APK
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
    const isElectron = Boolean(window.ELAPSZERO_UPDATER || navigator.userAgent.includes("Electron"));

    // Si hay paquete web OTA y no es una actualización nativa obligatoria, actualizar al instante sin reinstalar
    if (info.hasWebBundle && info.webBundleStreamUrl && "caches" in window && location.protocol.startsWith("http")) {
      return await aplicarActualizacionOtaWeb(info, onProgress);
    }

    if (isElectron && window.ELAPSZERO_UPDATER && typeof window.ELAPSZERO_UPDATER.downloadAndInstall === "function") {
      return await window.ELAPSZERO_UPDATER.downloadAndInstall({
        url: info.winStreamUrl || info.releaseUrl,
        version: info.latestVersion,
      });
    }

    if (isAndroid && info.hasApk && info.apkStreamUrl) {
      return await descargarEInstalarApkAndroid(info, onProgress);
    }

    if (info.winStreamUrl) {
      window.open(info.winStreamUrl, "_blank", "noopener");
      return { ok: true, mode: "desktop_download" };
    }

    if (info.releaseUrl) {
      window.open(info.releaseUrl, "_blank", "noopener");
      return { ok: true, mode: "release_page" };
    }

    return { ok: false, message: "No se encontró un paquete descargable en el lanzamiento." };
  }

  // Verificar limpieza al volver a primer plano en Android tras confirmar el instalador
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
