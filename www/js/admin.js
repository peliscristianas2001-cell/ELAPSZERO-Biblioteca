// -*- coding: utf-8 -*-
// Panel de Administrador de Catálogo integrado en ELAPSZERO Biblioteca.
// Compatible con POST /api/library/me, /api/admin/catalog/save, /api/admin/catalog/delete y /api/admin/github/testRepo.

(() => {
  const EZ = (window.ELAPSZERO = window.ELAPSZERO || {});

  function baseBackend() {
    return String((EZ.CONFIG && EZ.CONFIG.BACKEND_URL) || "").replace(/\/$/, "");
  }

  async function cargarCatalogoAdmin() {
    const cuenta = EZ.Cuenta.obtenerEstado();
    if (!cuenta.autenticado || !cuenta.isAdmin) return { books: [] };

    const idToken = await EZ.Cuenta.obtenerIdTokenVigente();
    const [meResp, healthResp] = await Promise.all([
      fetch(`${baseBackend()}/api/library/me`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idToken,
          deviceId: await EZ.Cuenta.obtenerDeviceId(),
          sessionVersion: cuenta.auth.sessionVersion || "",
        }),
      }),
      fetch(`${baseBackend()}/api/health`).catch(() => null),
    ]);

    const meData = await meResp.json().catch(() => ({}));
    if (!meResp.ok || !meData.ok) {
      throw new Error(meData.message || "No se pudo cargar el panel de administrador.");
    }

    const health = healthResp && healthResp.ok ? await healthResp.json().catch(() => ({})) : {};

    return {
      books: Array.isArray(meData.catalog) ? meData.catalog : [],
      config: meData.config || { rankingsEnabled: false },
      contentKeysConfigured: Array.isArray(health.contentKeysConfigured) ? health.contentKeysConfigured : [],
      githubTokenConfigured: Boolean(health.githubBooksTokenConfigured || health.githubReleasesActivo),
    };
  }

  async function guardarLibro(bookObj) {
    const cuenta = EZ.Cuenta.obtenerEstado();
    if (!cuenta.autenticado || !cuenta.isAdmin) {
      throw new Error("Sin permisos de administrador.");
    }

    const idToken = await EZ.Cuenta.obtenerIdTokenVigente();
    const resp = await fetch(`${baseBackend()}/api/admin/catalog/save`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        idToken,
        deviceId: await EZ.Cuenta.obtenerDeviceId(),
        sessionVersion: cuenta.auth.sessionVersion || "",
        book: bookObj,
      }),
    });
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok || !data.ok) {
      throw new Error(data.message || "No se pudo guardar el libro en Firestore.");
    }
    return data;
  }

  async function eliminarLibro(bookId) {
    const cuenta = EZ.Cuenta.obtenerEstado();
    if (!cuenta.autenticado || !cuenta.isAdmin) {
      throw new Error("Sin permisos de administrador.");
    }

    const idToken = await EZ.Cuenta.obtenerIdTokenVigente();
    const resp = await fetch(`${baseBackend()}/api/admin/catalog/delete`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        idToken,
        deviceId: await EZ.Cuenta.obtenerDeviceId(),
        sessionVersion: cuenta.auth.sessionVersion || "",
        bookId,
      }),
    });
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok || !data.ok) {
      throw new Error(data.message || "No se pudo eliminar el libro del catálogo.");
    }
    return data;
  }

  async function probarRepoPrivado({ bookId, repoOwner, repoName }) {
    const cuenta = EZ.Cuenta.obtenerEstado();
    if (!cuenta.autenticado || !cuenta.isAdmin) {
      throw new Error("Sin permisos de administrador.");
    }
    const idToken = await EZ.Cuenta.obtenerIdTokenVigente();
    const resp = await fetch(`${baseBackend()}/api/admin/github/testRepo`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        idToken,
        deviceId: await EZ.Cuenta.obtenerDeviceId(),
        sessionVersion: cuenta.auth.sessionVersion || "",
        bookId,
        repoOwner,
        repoName,
      }),
    });
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok || !data.ok) {
      throw new Error(data.message || "No se pudo conectar al repositorio privado.");
    }
    return data;
  }


  async function guardarConfigGlobal({ rankingsEnabled }) {
    const cuenta = EZ.Cuenta.obtenerEstado();
    if (!cuenta.autenticado || !cuenta.isAdmin) {
      throw new Error("Sin permisos de administrador.");
    }
    const idToken = await EZ.Cuenta.obtenerIdTokenVigente();
    const resp = await fetch(`${baseBackend()}/api/admin/settings/save`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        idToken,
        deviceId: await EZ.Cuenta.obtenerDeviceId(),
        sessionVersion: cuenta.auth.sessionVersion || "",
        rankingsEnabled: Boolean(rankingsEnabled),
      }),
    });
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok || !data.ok) {
      throw new Error(data.message || "No se pudo guardar la configuración del catálogo.");
    }
    return data;
  }


  async function importarEtiquetasItch(itchUrl) {
    const cuenta = EZ.Cuenta.obtenerEstado();
    if (!cuenta.autenticado || !cuenta.isAdmin) {
      throw new Error("Sin permisos de administrador.");
    }
    const idToken = await EZ.Cuenta.obtenerIdTokenVigente();
    const resp = await fetch(`${baseBackend()}/api/admin/itch/fetchTags`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        idToken,
        deviceId: await EZ.Cuenta.obtenerDeviceId(),
        sessionVersion: cuenta.auth.sessionVersion || "",
        itchUrl,
      }),
    });
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok || !data.ok) {
      throw new Error(data.message || "No se pudieron importar las etiquetas de itch.io.");
    }
    return data;
  }

  EZ.Admin = {
    importarEtiquetasItch,
    guardarConfigGlobal,
    cargarCatalogoAdmin,
    guardarLibro,
    eliminarLibro,
    probarRepoPrivado,
  };
})();
