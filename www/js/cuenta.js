// -*- coding: utf-8 -*-
// Cuenta unificada de ELAPSZERO Biblioteca (compatible con el backend v3.0 en Render):
// - POST /api/library/login
// - POST /api/library/me
// - POST /api/library/verifyBookPurchase

(() => {
  const EZ = (window.ELAPSZERO = window.ELAPSZERO || {});
  const STORE_KEY_SESSION = "ez_bib_session_v1";
  const STORE_KEY_DEVICE = "ez_bib_device_id_v1";

  let state = {
    autenticado: false,
    simulado: false,
    isAdmin: false,
    firmaValida: true,
    deviceId: "",
    user: null,
    auth: null,
    ownedBooks: {},
    downloads: {},
    lastSyncAt: null,
  };

  let oauthResolver = null;
  let listenersAttached = false;

  function cfg() {
    return EZ.CONFIG || {};
  }

  function baseBackend() {
    return String(cfg().BACKEND_URL || "").replace(/\/$/, "");
  }

  async function secureSave(key, obj) {
    const raw = JSON.stringify(obj);
    if (window.ELAPSZERO_SECURE && window.ELAPSZERO_SECURE.save) {
      await window.ELAPSZERO_SECURE.save(key, raw);
      return;
    }
    localStorage.setItem(key, raw);
  }

  async function secureLoad(key) {
    if (window.ELAPSZERO_SECURE && window.ELAPSZERO_SECURE.load) {
      const res = await window.ELAPSZERO_SECURE.load(key);
      if (res && res.ok && res.value) {
        try { return JSON.parse(res.value); } catch { return null; }
      }
      return null;
    }
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  async function secureDelete(key) {
    if (window.ELAPSZERO_SECURE && window.ELAPSZERO_SECURE.remove) {
      await window.ELAPSZERO_SECURE.remove(key);
    }
    try { localStorage.removeItem(key); } catch {}
  }

  async function obtenerDeviceId() {
    if (state.deviceId) return state.deviceId;
    const saved = await secureLoad(STORE_KEY_DEVICE);
    if (saved && saved.deviceId) {
      state.deviceId = saved.deviceId;
      return state.deviceId;
    }
    const rand = crypto.getRandomValues(new Uint8Array(12));
    const hex = Array.from(rand).map((b) => b.toString(16).padStart(2, "0")).join("");
    const plat = window.ELAPSZERO_DESKTOP ? "win" : (/android/i.test(navigator.userAgent) ? "and" : "web");
    state.deviceId = `ez_${plat}_${hex}`;
    await secureSave(STORE_KEY_DEVICE, { deviceId: state.deviceId });
    return state.deviceId;
  }

  function esNativo() {
    return Boolean(
      window.ELAPSZERO_DESKTOP ||
      (window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform())
    );
  }

  function extraerTokenDeDeepLink(urlStr) {
    try {
      if (!urlStr || !String(urlStr).startsWith("elapszero://oauth-callback")) return "";
      const hashIdx = urlStr.indexOf("#");
      const queryPart = hashIdx >= 0 ? urlStr.slice(hashIdx + 1) : (urlStr.split("?")[1] || "");
      return new URLSearchParams(queryPart).get("access_token") || "";
    } catch {
      return "";
    }
  }

  function registrarListenersOAuth() {
    if (listenersAttached) return;
    listenersAttached = true;

    window.addEventListener("message", (ev) => {
      if (ev && ev.data && ev.data.type === "ELAPSZERO_ITCH_OAUTH" && ev.data.accessToken) {
        if (oauthResolver) {
          const fn = oauthResolver;
          oauthResolver = null;
          fn(ev.data.accessToken);
        }
      }
    });

    if (window.ELAPSZERO_SECURE && window.ELAPSZERO_SECURE.onDeepLink) {
      window.ELAPSZERO_SECURE.onDeepLink((urlStr) => {
        const tok = extraerTokenDeDeepLink(urlStr);
        if (tok && oauthResolver) {
          const fn = oauthResolver;
          oauthResolver = null;
          fn(tok);
        }
        window.dispatchEvent(new CustomEvent("elapszero:deeplink", { detail: { url: urlStr } }));
      });
    }

    if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App) {
      window.Capacitor.Plugins.App.addListener("appUrlOpen", (ev) => {
        const urlStr = ev && ev.url ? ev.url : "";
        const tok = extraerTokenDeDeepLink(urlStr);
        if (tok && oauthResolver) {
          const fn = oauthResolver;
          oauthResolver = null;
          fn(tok);
        }
        window.dispatchEvent(new CustomEvent("elapszero:deeplink", { detail: { url: urlStr } }));
      });
    }
  }

  async function intercambiarCustomTokenFirebase(customToken, simulado) {
    if (simulado || !cfg().FIREBASE_WEB_API_KEY) {
      return {
        idToken: customToken,
        refreshToken: "",
        expiresAt: Date.now() + 86400 * 1000,
        simulado: true,
      };
    }
    const url = `https://identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=${encodeURIComponent(cfg().FIREBASE_WEB_API_KEY)}`;
    const resp = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: customToken, returnSecureToken: true }),
    });
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok || !data.idToken) {
      throw new Error(data.error?.message || "No se pudo autenticar la sesión en Firebase.");
    }
    return {
      idToken: data.idToken,
      refreshToken: data.refreshToken || "",
      expiresAt: Date.now() + (Number(data.expiresIn || 3600) - 90) * 1000,
      simulado: false,
    };
  }

  async function obtenerIdTokenVigente() {
    if (!state.auth) return "";
    if (state.auth.simulado || !state.auth.refreshToken) return state.auth.idToken || "";
    if (Date.now() < Number(state.auth.expiresAt || 0)) return state.auth.idToken;
    if (!cfg().FIREBASE_WEB_API_KEY) return state.auth.idToken || "";

    const url = `https://securetoken.googleapis.com/v1/token?key=${encodeURIComponent(cfg().FIREBASE_WEB_API_KEY)}`;
    const body = new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: state.auth.refreshToken,
    });
    const resp = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
    });
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok || !data.id_token) {
      await notificarSesionExpirada({
        reason: "token_expired",
        message: "Tu sesión expiró y se cerró automáticamente. Puedes seguir sin iniciar sesión o volver a iniciar sesión.",
      });
      const err = new Error("Tu sesión expiró.");
      err.sessionExpiredHandled = true;
      throw err;
    }
    state.auth.idToken = data.id_token;
    state.auth.refreshToken = data.refresh_token || state.auth.refreshToken;
    state.auth.expiresAt = Date.now() + (Number(data.expires_in || 3600) - 90) * 1000;
    await persistirSesion();
    return state.auth.idToken;
  }

  function serializarPayloadCanonico(payload) {
    return JSON.stringify({
      bookId: String(payload.bookId),
      deviceId: String(payload.deviceId),
      deviceKeyThumbprint: String(payload.deviceKeyThumbprint || ""),
      downloadKeyId: String(payload.downloadKeyId || ""),
      issuedAt: String(payload.issuedAt),
      itchUserId: String(payload.itchUserId),
      itchUsername: String(payload.itchUsername || ""),
      licenseVersion: Number(payload.licenseVersion || 1),
      sessionVersion: String(payload.sessionVersion || ""),
      uid: String(payload.uid),
    });
  }

  async function verificarFirmaOffline(licenseObj, expectedDeviceId) {
    try {
      if (!licenseObj || !licenseObj.payload || !licenseObj.signature) return false;
      if (expectedDeviceId && licenseObj.payload.deviceId !== expectedDeviceId) return false;
      const pem = String(cfg().LICENSE_PUBLIC_KEY_PEM || "");
      const bodyB64 = pem
        .replace(/-----BEGIN PUBLIC KEY-----/g, "")
        .replace(/-----END PUBLIC KEY-----/g, "")
        .replace(/\s+/g, "");
      if (!bodyB64 || !window.crypto || !window.crypto.subtle) return true;
      const spki = EZ.MiniUnzip.base64ToBytes(bodyB64);
      const key = await crypto.subtle.importKey("spki", spki, { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]);
      const sig = EZ.MiniUnzip.base64ToBytes(licenseObj.signature);
      const data = new TextEncoder().encode(serializarPayloadCanonico(licenseObj.payload));
      return await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, key, sig, data);
    } catch {
      return false;
    }
  }

  async function persistirSesion() {
    await secureSave(STORE_KEY_SESSION, {
      user: state.user,
      auth: state.auth,
      isAdmin: state.isAdmin,
      simulado: state.simulado,
      ownedBooks: state.ownedBooks,
      downloads: state.downloads,
      lastSyncAt: state.lastSyncAt,
    });
  }

  async function inicializar() {
    registrarListenersOAuth();
    const deviceId = await obtenerDeviceId();
    const saved = await secureLoad(STORE_KEY_SESSION);
    if (saved && saved.user && saved.auth) {
      state = {
        ...state,
        autenticado: true,
        simulado: Boolean(saved.simulado),
        isAdmin: Boolean(saved.isAdmin),
        firmaValida: true,
        deviceId,
        user: saved.user,
        auth: saved.auth,
        ownedBooks: saved.ownedBooks || {},
        downloads: saved.downloads || saved.downloadLimits || {},
        lastSyncAt: saved.lastSyncAt || null,
      };
    }
    return obtenerEstado();
  }

  async function abrirOAuthItch() {
    registrarListenersOAuth();
    const stateTag = `${esNativo() ? "native" : "web"}_${Date.now()}`;
    const url = `${baseBackend()}/api/oauth/start?state=${encodeURIComponent(stateTag)}`;

    const promesaToken = new Promise((resolve) => {
      oauthResolver = resolve;
    });

    if (window.ELAPSZERO_SECURE && window.ELAPSZERO_SECURE.openExternal) {
      await window.ELAPSZERO_SECURE.openExternal(url);
    } else {
      window.open(url, "elapszero_itch_oauth", "width=560,height=700");
    }

    return promesaToken;
  }

  async function iniciarSesionConToken(itchAccessToken) {
    const tok = String(itchAccessToken || "").trim();
    if (!tok) throw new Error("Pega el código de autorización de itch.io.");

    const deviceId = await obtenerDeviceId();
    const resp = await fetch(`${baseBackend()}/api/library/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ itchAccessToken: tok, deviceId }),
    });
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok || !data.ok) {
      throw new Error(data.message || "No se pudo iniciar sesión con itch.io.");
    }

    const fbAuth = await intercambiarCustomTokenFirebase(data.customToken, data.simulado);

    state = {
      ...state,
      autenticado: true,
      simulado: Boolean(data.simulado),
      isAdmin: Boolean(data.isAdmin),
      firmaValida: true,
      deviceId,
      user: data.user,
      auth: { ...fbAuth, uid: data.uid, sessionVersion: data.sessionVersion },
      ownedBooks: data.ownedBooks || {},
      downloads: data.downloads || {},
      lastSyncAt: new Date().toISOString(),
    };
    await persistirSesion();
    return { state: obtenerEstado(), catalog: data.catalog || null };
  }

  async function sincronizarCuenta() {
    if (!state.autenticado || !state.auth) return null;
    if (navigator.onLine === false) return null;

    const idToken = await obtenerIdTokenVigente();
    const resp = await fetch(`${baseBackend()}/api/library/me`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        idToken,
        deviceId: await obtenerDeviceId(),
        sessionVersion: state.auth.sessionVersion || "",
      }),
    });
    const data = await resp.json().catch(() => ({}));
    if (resp.status === 401 && (data.revoked || data.sessionExpired)) {
      await notificarSesionExpirada(data);
      const err = new Error(data.message || "Tu sesión expiró porque tienes más de 2 dispositivos activos.");
      err.sessionExpiredHandled = true;
      throw err;
    }
    if (!resp.ok || !data.ok) return null;

    state.isAdmin = Boolean(data.isAdmin);
    if (data.user) state.user = { ...state.user, ...data.user };
    state.ownedBooks = data.ownedBooks || state.ownedBooks;
    state.downloads = data.downloads || state.downloads;
    state.lastSyncAt = new Date().toISOString();
    await persistirSesion();
    return data;
  }

  async function verificarCompraLibro(bookId) {
    if (!state.autenticado) throw new Error("Primero inicia sesión con tu cuenta de itch.io.");

    const idToken = await obtenerIdTokenVigente();
    const resp = await fetch(`${baseBackend()}/api/library/verifyBookPurchase`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        idToken,
        deviceId: await obtenerDeviceId(),
        sessionVersion: state.auth.sessionVersion || "",
        bookId,
      }),
    });
    const data = await resp.json().catch(() => ({}));
    if (resp.status === 401 && (data.revoked || data.sessionExpired)) {
      await notificarSesionExpirada(data);
      const err = new Error(data.message || "Tu sesión expiró porque tienes más de 2 dispositivos activos.");
      err.sessionExpiredHandled = true;
      throw err;
    }
    if (!resp.ok || !data.ok) {
      throw new Error(data.message || "No se encontró una compra verificada de este libro en tu cuenta de itch.io.");
    }

    state.ownedBooks = data.ownedBooks || state.ownedBooks;
    await persistirSesion();
    return data;
  }

  async function actualizarDownloadsLocal(downloadsMap, bookId, kind, nextAllowedAt) {
    if (state.isAdmin) return;
    if (downloadsMap && typeof downloadsMap === "object") {
      state.downloads = downloadsMap;
    } else if (bookId && kind) {
      const now = Date.now();
      const histKey = kind === "demo" ? "demoHistory" : kind === "audio" ? "audioHistory" : "fullHistory";
      const lastKey = kind === "demo" ? "demoLastAt" : kind === "audio" ? "audioLastAt" : "fullLastAt";
      state.downloads = state.downloads || {};
      const entry = { ...(state.downloads[bookId] || {}) };
      const prev = Array.isArray(entry[histKey]) ? entry[histKey].filter((t) => now - t < 3600000) : [];
      prev.push(now);
      entry[histKey] = prev;
      entry[lastKey] = now;
      state.downloads[bookId] = entry;
    }
    await persistirSesion();
  }

  function obtenerCooldownRestanteMin(bookId, kind) {
    if (state.isAdmin) return 0;
    const entry = (state.downloads && state.downloads[bookId]) || {};
    const now = Date.now();
    const histKey = kind === "demo" ? "demoHistory" : kind === "audio" ? "audioHistory" : "fullHistory";
    const arr = Array.isArray(entry[histKey])
      ? entry[histKey].map(Number).filter((ts) => ts && now - ts < 3600000).sort((a, b) => a - b)
      : [];
    if (arr.length < 5) return 0;
    const rem = arr[0] + 3600000 - now;
    return rem > 0 ? Math.ceil(rem / 60000) : 0;
  }

  function poseeLibro(bookId) {
    return Boolean(state.ownedBooks && state.ownedBooks[bookId]);
  }

  async function cerrarSesion() {
    await secureDelete(STORE_KEY_SESSION);
    state = {
      ...state,
      autenticado: false,
      simulado: false,
      isAdmin: false,
      firmaValida: false,
      user: null,
      auth: null,
      ownedBooks: {},
      downloads: {},
      lastSyncAt: null,
    };
  }

  let expiracionEnCurso = false;

  async function notificarSesionExpirada(data = {}) {
    if (expiracionEnCurso) return;
    const estabaAutenticado = Boolean(state.autenticado);
    expiracionEnCurso = true;
    try {
      await cerrarSesion();
      if (estabaAutenticado) {
        const maxDev = Number(data && data.maxDevices) || 2;
        const msg =
          (data && data.message) ||
          `Tu sesión expiró y se cerró automáticamente porque superaste el límite de ${maxDev} dispositivos activos al mismo tiempo.`;
        window.dispatchEvent(
          new CustomEvent("elapszero:session-expired", {
            detail: {
              reason: (data && data.reason) || "max_devices",
              maxDevices: maxDev,
              message: msg,
            },
          })
        );
      }
    } finally {
      setTimeout(() => { expiracionEnCurso = false; }, 1200);
    }
  }

  function obtenerEstado() {
    return {
      ...state,
      ownedBooks: { ...(state.ownedBooks || {}) },
      downloads: { ...(state.downloads || {}) },
    };
  }


  async function registrarLectura(bookId) {
    if (!state.autenticado || !state.auth || state.isAdmin || !bookId) return;
    if (navigator.onLine === false) return;
    try {
      const idToken = await obtenerIdTokenVigente();
      const resp = await fetch(`${baseBackend()}/api/library/trackRead`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idToken,
          deviceId: await obtenerDeviceId(),
          sessionVersion: state.auth.sessionVersion || "",
          bookId,
        }),
      });
      if (resp.status === 401) {
        const data = await resp.json().catch(() => ({}));
        if (data.revoked || data.sessionExpired) {
          await notificarSesionExpirada(data);
        }
      }
    } catch {}
  }

  EZ.Cuenta = {
    registrarLectura,
    inicializar,
    abrirOAuthItch,
    iniciarSesionConToken,
    sincronizarCuenta,
    verificarCompraLibro,
    obtenerIdTokenVigente,
    obtenerDeviceId,
    verificarFirmaOffline,
    actualizarDownloadsLocal,
    obtenerCooldownRestanteMin,
    poseeLibro,
    cerrarSesion,
    notificarSesionExpirada,
    obtenerEstado,
    secureSave,
    secureLoad,
    secureDelete,
  };
})();
