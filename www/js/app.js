// -*- coding: utf-8 -*-
// Controlador principal de ELAPSZERO Biblioteca v1.0.2
// Adaptado 100% a las rutas y campos del backend v3.0 desplegado en Render.

(() => {
  const EZ = (window.ELAPSZERO = window.ELAPSZERO || {});

  const TEMA_POR_ACENTO = {
    "#c59f63": "obsidian-amber",
    "#56988b": "ocean-brass",
    "#b84a58": "crimson-noir",
    "#3d9b72": "forest-emerald",
    "#8e65d6": "violet-arcane",
  };
  const ACENTO_POR_TEMA = {
    "obsidian-amber": "#c59f63",
    "ocean-brass": "#56988b",
    "crimson-noir": "#b84a58",
    "forest-emerald": "#3d9b72",
    "violet-arcane": "#8e65d6",
  };

  function normalizarLibro(raw) {
    if (!raw) return null;
    const priceRaw = String(raw.priceText || raw.precioUsd || "2.99");
    const priceNum = priceRaw.replace(/[^0-9.,]/g, "").trim() || "2.99";
    const owner = String(raw.repoOwner || "").trim();
    const repo = String(raw.repoName || "").trim();
    const githubRepo = raw.githubRepo || (owner && repo ? `${owner}/${repo}` : "");
    const coverAccent = String(raw.coverAccent || "").toLowerCase();
    const portadaTema = raw.portadaTema || TEMA_POR_ACENTO[coverAccent] || "obsidian-amber";

    return {
      bookId: String(raw.bookId || ""),
      titulo: String(raw.title || raw.titulo || ""),
      subtitulo: String(raw.subtitle || raw.subtitulo || ""),
      autor: String(raw.author || raw.autor || "ELAPSZERO"),
      genero: String(raw.genre || raw.genero || "Ficción Interactiva"),
      tags: Array.isArray(raw.tags) ? raw.tags.map((t) => String(t).trim()).filter(Boolean).slice(0, 10) : [],
      precioUsd: priceNum,
      priceText: raw.priceText || `$${priceNum} USD`,
      itchGameId: String(raw.itchGameId || ""),
      itchUrl: String(raw.itchUrl || "https://elapszero.itch.io/"),
      portadaUrl: String(raw.coverUrl || raw.portadaUrl || ""),
      portadaTema,
      descripcionCorta: String(raw.shortDesc || raw.descripcionCorta || ""),
      sinopsis: String(raw.synopsis || raw.sinopsis || ""),
      version: String(raw.version || "1.0"),
      updatedAt: String(raw.updatedAt || ""),
      driveSaveName: String(raw.driveFileName || raw.driveSaveName || raw.title || raw.titulo || raw.bookId || "Libro"),
      repoOwner: owner,
      repoName: repo,
      githubRepo,
      releaseTag: String(raw.releaseTag || "latest"),
      demoAssetName: String(raw.demoAssetName || "demo.zip"),
      fullAssetName: String(raw.fullAssetName || "libro_completo.zip"),
      tieneDemo: raw.hasDemo !== undefined ? raw.hasDemo !== false : raw.tieneDemo !== false,
      hasAudio: Boolean(raw.hasAudio),
      audioSizeBytes: Number(raw.audioSizeBytes || 0),
      audioUpdatedAt: String(raw.audioUpdatedAt || ""),
      audioAssetName: String(raw.audioAssetName || "audio.zip"),
      destacado: raw.featured !== undefined ? Boolean(raw.featured) : Boolean(raw.destacado),
      activo: raw.published !== undefined ? raw.published !== false : raw.activo !== false,
      createdAt: String(raw.createdAt || ""),
      readsCount: Number(raw.readsCount || 0),
      purchasesCount: Number(raw.purchasesCount || 0),
      demoDownloadsCount: Number(raw.demoDownloadsCount || 0),
      fullDownloadsCount: Number(raw.fullDownloadsCount || 0),
      popularityScore: Number(raw.popularityScore || 0),
    };
  }

  function aFormatoBackend(formObj) {
    const cleanRepo = String(formObj.githubRepo || "")
      .trim()
      .replace(/^https?:\/\/github\.com\//i, "")
      .replace(/\.git$/i, "")
      .replace(/^\/+|\/+$/g, "");
    const partes = cleanRepo.split("/").filter(Boolean);
    const repoOwner = partes[0] || "";
    const repoName = partes[1] || "";
    const precioLimpio = String(formObj.precioUsd || "2.99").replace(/[^0-9.,]/g, "").trim() || "2.99";

    return {
      bookId: formObj.bookId,
      title: formObj.titulo,
      subtitle: formObj.subtitulo,
      author: formObj.autor || "ELAPSZERO",
      genre: formObj.genero || "Ficción Interactiva",
      tags: formObj.tags || "",
      priceText: `$${precioLimpio} USD`,
      version: formObj.version || "1.0",
      coverUrl: formObj.portadaUrl || "",
      coverAccent: ACENTO_POR_TEMA[formObj.portadaTema] || "#c59f63",
      shortDesc: formObj.descripcionCorta || "",
      synopsis: formObj.sinopsis || "",
      itchUrl: formObj.itchUrl || "https://elapszero.itch.io/",
      itchGameId: formObj.itchGameId || "",
      repoOwner,
      repoName,
      demoAssetName: formObj.demoAssetName || "demo.zip",
      fullAssetName: formObj.fullAssetName || "libro_completo.zip",
      audioAssetName: formObj.audioAssetName || "audio.zip",
      driveFileName: formObj.driveSaveName || formObj.titulo || formObj.bookId,
      featured: Boolean(formObj.destacado),
      published: Boolean(formObj.activo),
      hasDemo: Boolean(formObj.tieneDemo),
    };
  }

  const CATALOGO_RESPALDO = [
    normalizarLibro({
      bookId: "la-ultima-entrega",
      title: "La Última Entrega",
      subtitle: "Crónica de la Línea 0",
      author: "ELAPSZERO",
      genre: "Terror Cósmico · Misterio",
      priceText: "$2.99 USD",
      itchUrl: "https://elapszero.itch.io/",
      coverAccent: "#c59f63",
      shortDesc: "Un último envío nocturno hacia una línea ferroviaria que no figura en ningún mapa oficial.",
      synopsis: "Tras recibir una llamada a medianoche, aceptas transportar un paquete sellado hasta una estación fantasma. Cada decisión altera el paso del tiempo, los encuentros en los vagones y los finales que desbloqueas en tus Cuadernos de Viaje.",
      version: "1.0",
      driveFileName: "La Última Entrega",
      hasDemo: true,
      featured: true,
      published: true,
    }),
    normalizarLibro({
      bookId: "la-isla-misteriosa",
      title: "La Isla Misteriosa",
      subtitle: "Edición Interactiva de Julio Verne",
      author: "Julio Verne · Adaptación ELAPSZERO",
      genre: "Aventura Clásica · Supervivencia",
      priceText: "$2.99 USD",
      itchUrl: "https://elapszero.itch.io/",
      coverAccent: "#56988b",
      shortDesc: "Cinco náufragos del aire caen en una isla volcánica inexplorada donde la ciencia es la única salvación.",
      synopsis: "Adaptación fiel en tres partes: Los Náufragos del Aire, El Abandonado y El Secreto de la Isla. Explora la Isla Lincoln, fabrica herramientas, dialoga con tus compañeros y descubre quién vigila desde las sombras.",
      version: "1.0",
      driveFileName: "La Isla Misteriosa",
      hasDemo: true,
      featured: false,
      published: true,
    }),
  ];

  const LS_CATALOG_CACHE = "ez_bib_catalog_cache_v1";
  const OFFLINE_IDB_NAME = "elapszero_biblioteca_offline_v1";
  const OFFLINE_IDB_STORE = "kv";
  let offlineIdbPromise = null;
  let coversCache = {};

  function abrirOfflineIDB() {
    if (offlineIdbPromise) return offlineIdbPromise;
    offlineIdbPromise = new Promise((resolve, reject) => {
      if (typeof indexedDB === "undefined") return resolve(null);
      const req = indexedDB.open(OFFLINE_IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(OFFLINE_IDB_STORE)) {
          db.createObjectStore(OFFLINE_IDB_STORE, { keyPath: "k" });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    });
    return offlineIdbPromise;
  }

  async function offlineIdbPut(k, v) {
    try {
      const db = await abrirOfflineIDB();
      if (!db) return;
      await new Promise((resolve) => {
        const tx = db.transaction(OFFLINE_IDB_STORE, "readwrite");
        tx.objectStore(OFFLINE_IDB_STORE).put({ k, v });
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    } catch {}
  }

  async function offlineIdbGet(k) {
    try {
      const db = await abrirOfflineIDB();
      if (!db) return null;
      return await new Promise((resolve) => {
        const tx = db.transaction(OFFLINE_IDB_STORE, "readonly");
        const req = tx.objectStore(OFFLINE_IDB_STORE).get(k);
        req.onsuccess = () => resolve(req.result ? req.result.v : null);
        req.onerror = () => resolve(null);
      });
    } catch {
      return null;
    }
  }

  async function cachearPortadasEnSegundoPlano(listaLibros) {
    if (navigator.onLine === false || !Array.isArray(listaLibros)) return;
    let huboCambios = false;
    for (const b of listaLibros) {
      if (!b || !b.bookId || !b.portadaUrl || !/^https?:\/\//i.test(b.portadaUrl)) continue;
      const prev = coversCache[b.bookId];
      if (prev && prev.url === b.portadaUrl && prev.dataUrl) continue;
      try {
        const resp = await fetch(b.portadaUrl, { mode: "cors" });
        if (!resp.ok) continue;
        const blob = await resp.blob();
        if (blob.size > 1500 * 1024) continue;
        const dataUrl = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(String(reader.result || ""));
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        });
        if (dataUrl.startsWith("data:image/")) {
          coversCache[b.bookId] = { url: b.portadaUrl, dataUrl };
          huboCambios = true;
        }
      } catch {}
    }
    if (huboCambios) {
      await offlineIdbPut("covers_map", coversCache);
    }
  }

  async function cargarCatalogoCacheLocal() {
    // 1) Lectura rápida desde localStorage
    let loadedFromLs = false;
    try {
      const raw = localStorage.getItem(LS_CATALOG_CACHE);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.catalog) && parsed.catalog.length) {
          const norm = parsed.catalog.map(normalizarLibro).filter((b) => b && b.activo !== false);
          if (norm.length) {
            catalogo = norm;
            loadedFromLs = true;
          }
        }
        if (parsed && parsed.config && typeof parsed.config === "object") {
          configCatalogo = { ...configCatalogo, ...parsed.config };
        }
      }
    } catch {}

    // 2) Respaldo en IndexedDB (portadas + catálogo completo, sin límite de 5MB)
    try {
      const idbCovers = await offlineIdbGet("covers_map");
      if (idbCovers && typeof idbCovers === "object") {
        coversCache = idbCovers;
      }
      if (!loadedFromLs) {
        const idbCat = await offlineIdbGet("catalog_snapshot");
        if (idbCat && Array.isArray(idbCat.catalog) && idbCat.catalog.length) {
          const norm = idbCat.catalog.map(normalizarLibro).filter((b) => b && b.activo !== false);
          if (norm.length) catalogo = norm;
        }
        if (idbCat && idbCat.config && typeof idbCat.config === "object") {
          configCatalogo = { ...configCatalogo, ...idbCat.config };
        }
      }
    } catch {}
  }

  function guardarCatalogoCacheLocal() {
    const snap = {
      savedAt: new Date().toISOString(),
      config: configCatalogo,
      catalog: catalogo,
    };
    try {
      localStorage.setItem(LS_CATALOG_CACHE, JSON.stringify(snap));
    } catch {}
    offlineIdbPut("catalog_snapshot", snap).catch(() => {});
  }

  let catalogo = [...CATALOGO_RESPALDO];
  let configCatalogo = { rankingsEnabled: false };
  let vistaActual = "explorar";
  let filtroActual = "todos";
  let ordenActual = "destacados";
  let busquedaActual = "";
  let categoriaActiva = "";
  let autorActivo = "";
  let busquedaCategorias = "";
  let busquedaAutores = "";
  let busquedaNubeGuardados = "";
  let busquedaAlmacenamiento = "";
  let libroModalActual = null;
  let libroModalEsPreviewAdmin = false;
  let actualizacionObligatoriaActiva = false;
  let updateBannerOmitido = false;
  let toastTimer = null;

  function $(id) {
    return document.getElementById(id);
  }

  function esc(s) {
    return String(s || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  function mostrarToast(msg, ms = 3800) {
    const el = $("libToast");
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add("hidden"), ms);
  }

  function abrirExterno(url) {
    if (!url) return;
    if (window.ELAPSZERO_SECURE && window.ELAPSZERO_SECURE.openExternal) {
      window.ELAPSZERO_SECURE.openExternal(url);
    } else {
      window.open(url, "_blank", "noopener");
    }
  }


  const librosActualizandoSet = new Set();

  function libroTieneActualizacionLocal(book, instSlot) {
    if (!book || !instSlot) return false;
    const localVer = String(instSlot.bookVersion || "").trim();
    const localUpd = String(instSlot.bookUpdatedAt || "").trim();
    const remoteVer = String(book.version || "").trim();
    const remoteUpd = String(book.updatedAt || "").trim();

    if (localVer && remoteVer && localVer !== remoteVer) return true;
    if (localUpd && remoteUpd && new Date(remoteUpd).getTime() > new Date(localUpd).getTime() + 5000) return true;
    return false;
  }

  async function sincronizarActualizacionesLibrosSilencioso() {
    const cuenta = EZ.Cuenta.obtenerEstado();
    if (navigator.onLine === false) return;

    let actualizados = 0;
    for (const book of catalogo) {
      if (!book || !book.repoConfigured) continue;
      const owned = cuenta.autenticado && EZ.Cuenta.poseeLibro(book.bookId);
      const inst = EZ.Descargas.obtenerEstadoInstalacion(book.bookId);
      const kind = owned && inst.full ? "full" : (!owned && inst.demo ? "demo" : "");
      if (!kind) continue;

      const slot = inst[kind];
      // Si el paquete instalado no tiene sello de versión todavía, sellarlo o actualizarlo si hay versión nueva
      if (!slot.bookVersion && !slot.bookUpdatedAt) continue;
      if (!libroTieneActualizacionLocal(book, slot)) continue;
      if (librosActualizandoSet.has(book.bookId)) continue;

      librosActualizandoSet.add(book.bookId);
      try {
        await EZ.Descargas.descargarPaquete(book.bookId, kind, null, {
          isUpdate: true,
          bookVersion: book.version || "1.0",
          bookUpdatedAt: book.updatedAt || new Date().toISOString(),
        });
        if (inst.audio && book.hasAudio && book.audioUpdatedAt && inst.audio.bookUpdatedAt && new Date(book.audioUpdatedAt).getTime() > new Date(inst.audio.bookUpdatedAt).getTime() + 5000) {
          await EZ.Descargas.descargarPaquete(book.bookId, "audio", null, {
            isUpdate: true,
            bookVersion: book.version || "1.0",
            bookUpdatedAt: book.audioUpdatedAt,
          });
        }
        actualizados++;
      } catch {
        // Si falla por red, conserva intacta la versión local ya instalada
      } finally {
        librosActualizandoSet.delete(book.bookId);
      }
    }

    if (actualizados > 0) {
      mostrarToast(
        actualizados === 1
          ? "1 libro instalado se actualizó automáticamente sin afectar tus partidas."
          : `${actualizados} libros instalados se actualizaron automáticamente sin afectar tus partidas.`
      );
      renderizarCatalogo();
    }
  }

  function actualizarCatalogoDesdeRespuesta(listaRaw) {
    if (!Array.isArray(listaRaw) || !listaRaw.length) return;
    const norm = listaRaw.map(normalizarLibro).filter((b) => b && b.activo !== false);
    if (norm.length) {
      catalogo = norm;
      guardarCatalogoCacheLocal();
      cachearPortadasEnSegundoPlano(catalogo).catch(() => {});
    }
  }

  // ==================== CATÁLOGO ====================
  async function cargarCatalogoRemoto() {
    const base = String((EZ.CONFIG && EZ.CONFIG.BACKEND_URL) || "").replace(/\/$/, "");
    if (!base || navigator.onLine === false) return;
    const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), 6500) : null;
    try {
      const resp = await fetch(`${base}/api/library/catalog`, {
        signal: ctrl ? ctrl.signal : undefined,
      });
      if (timer) clearTimeout(timer);
      const data = await resp.json().catch(() => ({}));
      const arr = Array.isArray(data.catalog) ? data.catalog : (Array.isArray(data.books) ? data.books : null);
      if (data && data.config && typeof data.config === "object") {
        configCatalogo = { ...configCatalogo, ...data.config };
      }
      if (resp.ok && data.ok && arr && arr.length) {
        actualizarCatalogoDesdeRespuesta(arr);
      }
    } catch {
      if (timer) clearTimeout(timer);
    }
  }

  function obtenerCatalogoActual() {
    return catalogo;
  }

  // ==================== NAVEGACIÓN DE VISTAS ====================
  function cambiarVista(vista) {
    const cuenta = EZ.Cuenta.obtenerEstado();
    if (vista === "admin" && !cuenta.isAdmin) vista = "explorar";
    vistaActual = vista;

    for (const v of ["explorar", "mi-biblioteca", "nube", "ajustes", "admin"]) {
      const sec = $(`view-${v}`);
      if (sec) sec.classList.toggle("hidden", v !== vista);
    }
    document.querySelectorAll("[data-nav]").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-nav") === vista);
    });

    if (vista === "explorar" || vista === "mi-biblioteca") renderizarCatalogo();
    if (vista === "nube") renderizarVistaNube();
    if (vista === "ajustes") renderizarVistaAjustes();
    if (vista === "admin") renderizarVistaAdmin();
  }

  // ==================== PORTADAS Y GRILLAS ====================
  function esLibroReciente(book) {
    if (!book || !book.createdAt) return false;
    const ts = new Date(book.createdAt).getTime();
    return ts > 0 && (Date.now() - ts) <= 7 * 24 * 60 * 60 * 1000;
  }

  function htmlPortada(book, extraClass = "", rankBadgeText = "") {
    const owned = EZ.Cuenta.poseeLibro(book.bookId);
    const inst = EZ.Descargas.obtenerEstadoInstalacion(book.bookId);
    let badges = "";
    if (configCatalogo.rankingsEnabled && rankBadgeText) {
      badges += `<span class="tag-badge rank-top">${esc(rankBadgeText)}</span>`;
    } else if (configCatalogo.rankingsEnabled && esLibroReciente(book)) {
      badges += `<span class="tag-badge new-book">🆕 Nuevo</span>`;
    }
    if (owned) badges += `<span class="tag-badge owned">En propiedad</span>`;
    if (inst.full) badges += `<span class="tag-badge installed">Descargado</span>`;
    else if (!owned && inst.demo) badges += `<span class="tag-badge demo">Demo lista</span>`;
    if (inst.audio) {
      badges += `<span class="tag-badge audio-ready">♪ Con audio</span>`;
    } else if (book.hasAudio) {
      badges += `<span class="tag-badge audio-avail">♪ Audio disponible</span>`;
    }

    const cachedCover = coversCache[book.bookId] && coversCache[book.bookId].dataUrl;
    const imgSrc = (navigator.onLine === false && cachedCover) ? cachedCover : (book.portadaUrl || cachedCover || "");
    const imgHtml = imgSrc ? `<img src="${esc(imgSrc)}" alt="${esc(book.titulo)}" onerror="this.style.display='none'">` : "";
    return `
      <div class="book-cover ${extraClass}" data-theme="${esc(book.portadaTema || "obsidian-amber")}">
        ${imgHtml}
        <div class="book-cover-spine"></div>
        <div class="book-badges-top">${badges}</div>
        <div class="book-cover-overlay">
          <div class="book-cover-tag">${esc(book.genero || "Ficción Interactiva")}</div>
          <div class="book-cover-title">${esc(book.titulo)}</div>
          <div class="book-cover-author">${esc(book.autor || "ELAPSZERO")}</div>
        </div>
      </div>
    `;
  }

  function renderizarHero() {
    const hero = $("libHero");
    const feat = catalogo.find((b) => b.destacado) || catalogo[0];
    if (!feat) {
      hero.classList.add("hidden");
      return;
    }
    hero.classList.remove("hidden");
    const owned = EZ.Cuenta.poseeLibro(feat.bookId);
    const inst = EZ.Descargas.obtenerEstadoInstalacion(feat.bookId);

    $("heroCoverWrap").innerHTML = htmlPortada(feat, "mini");
    $("heroTitle").textContent = feat.titulo;
    $("heroSub").textContent = feat.descripcionCorta || feat.sinopsis || "";
    $("heroEyebrow").textContent = owned ? "En tu biblioteca · Destacado" : `Destacado · USD $${feat.precioUsd || "2.99"} en itch.io`;

    const act = $("heroActions");
    act.innerHTML = "";
    const btnVer = document.createElement("button");
    btnVer.type = "button";
    btnVer.className = "lbtn primary";
    btnVer.textContent = inst.full ? "Leer edición completa" : (inst.demo && !owned ? "Continuar Demo" : "Ver ficha del libro");
    btnVer.onclick = () => {
      if (inst.full) abrirLectorSeguro(feat, "full");
      else if (inst.demo && !owned) abrirLectorSeguro(feat, "demo");
      else abrirModalLibro(feat);
    };
    act.appendChild(btnVer);

    if ((inst.full || inst.demo) && !inst.audio && feat.hasAudio) {
      const btnAudHero = document.createElement("button");
      btnAudHero.type = "button";
      btnAudHero.className = "lbtn soft";
      btnAudHero.textContent = `♪ Descargar audio${feat.audioSizeBytes ? ` (${EZ.Descargas.formatearBytes(feat.audioSizeBytes)})` : ""}`;
      btnAudHero.onclick = () => abrirModalLibro(feat);
      act.appendChild(btnAudHero);
    }

    const btnFicha = document.createElement("button");
    btnFicha.type = "button";
    btnFicha.className = "lbtn";
    btnFicha.textContent = "Detalles y descargas";
    btnFicha.onclick = () => abrirModalLibro(feat);
    act.appendChild(btnFicha);
  }

  function ordenarListaLibros(lista) {
    const arr = [...lista];
    if (!configCatalogo.rankingsEnabled || ordenActual === "destacados") {
      return arr;
    }
    if (ordenActual === "recientes") {
      return arr.sort((a, b) => (new Date(b.createdAt || 0).getTime() || 0) - (new Date(a.createdAt || 0).getTime() || 0));
    }
    if (ordenActual === "leidos") {
      return arr.sort((a, b) => (b.readsCount - a.readsCount) || (b.popularityScore - a.popularityScore));
    }
    if (ordenActual === "populares") {
      return arr.sort((a, b) => (b.popularityScore - a.popularityScore) || (b.readsCount - a.readsCount));
    }
    if (ordenActual === "comprados") {
      return arr.sort((a, b) => (b.purchasesCount - a.purchasesCount) || (b.popularityScore - a.popularityScore));
    }
    return arr;
  }

  function extraerCategoriasLibro(book) {
    const raw = String((book && book.genero) || "").trim();
    const partes = raw
      .split(/[·,|/]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    return partes.length ? partes : ["Ficción Interactiva"];
  }

  function extraerAutorLibro(book) {
    return String((book && book.autor) || "ELAPSZERO").trim() || "ELAPSZERO";
  }

  function obtenerMapaCategorias() {
    const mapa = new Map();
    for (const b of catalogo) {
      for (const cat of extraerCategoriasLibro(b)) {
        if (!mapa.has(cat)) mapa.set(cat, []);
        mapa.get(cat).push(b);
      }
    }
    return mapa;
  }

  function obtenerMapaAutores() {
    const mapa = new Map();
    for (const b of catalogo) {
      const aut = extraerAutorLibro(b);
      if (!mapa.has(aut)) mapa.set(aut, []);
      mapa.get(aut).push(b);
    }
    return mapa;
  }

  function filtrarLibros(soloMios) {
    const q = busquedaActual.trim().toLowerCase();
    const filtrados = catalogo.filter((b) => {
      const owned = EZ.Cuenta.poseeLibro(b.bookId);
      const inst = EZ.Descargas.obtenerEstadoInstalacion(b.bookId);
      if (soloMios && !owned && !inst.demo && !inst.full) return false;
      if (!soloMios) {
        if (filtroActual === "propiedad" && !owned) return false;
        if (filtroActual === "descargados" && !inst.full && !inst.demo) return false;
        if (filtroActual === "demos" && (owned || !b.tieneDemo)) return false;
        if (categoriaActiva) {
          const cats = extraerCategoriasLibro(b).map((c) => c.toLowerCase());
          if (!cats.includes(categoriaActiva.toLowerCase())) return false;
        }
        if (autorActivo) {
          if (extraerAutorLibro(b).toLowerCase() !== autorActivo.toLowerCase()) return false;
        }
      }
      if (q) {
        const hay = `${b.titulo} ${b.subtitulo} ${b.autor} ${b.genero} ${(b.tags || []).join(" ")} ${b.descripcionCorta}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    return soloMios ? filtrados : ordenarListaLibros(filtrados);
  }

  function renderizarSeccionesPorCategoria() {
    const wrap = $("exploreCategoriesWrap");
    if (!wrap) return;
    wrap.innerHTML = "";
    const mapa = obtenerMapaCategorias();
    const categoriasOrdenadas = Array.from(mapa.entries()).sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]));

    if (!categoriasOrdenadas.length) {
      wrap.innerHTML = `<div class="notice-box">Todavía no hay libros publicados en el catálogo.</div>`;
      return;
    }

    for (const [catNombre, librosCat] of categoriasOrdenadas) {
      const ordenados = [...librosCat].sort(
        (a, b) => (b.readsCount - a.readsCount) || (b.popularityScore - a.popularityScore) || (b.destacado ? 1 : 0) - (a.destacado ? 1 : 0)
      );
      const top5 = ordenados.slice(0, 5);
      const sec = document.createElement("div");
      sec.className = "category-section";
      const gridId = `catGrid_${catNombre.toLowerCase().replace(/[^a-z0-9]+/g, "_")}_${Math.random().toString(36).slice(2, 6)}`;
      sec.innerHTML = `
        <div class="category-section-head">
          <div class="category-section-title-group">
            <h3 class="category-section-title">${esc(catNombre)}</h3>
            <span class="category-count-pill">${librosCat.length} ${librosCat.length === 1 ? "libro" : "libros"}</span>
          </div>
          <button type="button" class="lbtn sm soft" data-ver-mas-cat="${esc(catNombre)}">Ver más →</button>
        </div>
        <div id="${gridId}" class="books-grid"></div>
      `;
      sec.querySelector("[data-ver-mas-cat]").onclick = () => {
        categoriaActiva = catNombre;
        autorActivo = "";
        filtroActual = "todos";
        document.querySelectorAll("[data-filter]").forEach((c) => c.classList.toggle("active", c.getAttribute("data-filter") === "todos"));
        renderizarCatalogo();
        window.scrollTo({ top: 0, behavior: "smooth" });
      };
      wrap.appendChild(sec);
      renderizarGrillaEn(gridId, top5, "");
    }
  }

  function renderizarModalCategorias() {
    const grid = $("categoriesModalGrid");
    if (!grid) return;
    grid.innerHTML = "";
    const q = busquedaCategorias.trim().toLowerCase();
    const entries = Array.from(obtenerMapaCategorias().entries())
      .filter(([cat]) => !q || cat.toLowerCase().includes(q))
      .sort((a, b) => a[0].localeCompare(b[0]));

    if (!entries.length) {
      grid.innerHTML = `<div class="notice-box" style="grid-column:1/-1;">No se encontraron categorías que coincidan con «${esc(busquedaCategorias)}».</div>`;
      return;
    }

    for (const [cat, lista] of entries) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "taxonomy-card" + (categoriaActiva.toLowerCase() === cat.toLowerCase() ? " active" : "");
      btn.innerHTML = `<strong>${esc(cat)}</strong><span>${lista.length}</span>`;
      btn.onclick = () => {
        categoriaActiva = cat;
        autorActivo = "";
        filtroActual = "todos";
        document.querySelectorAll("[data-filter]").forEach((c) => c.classList.toggle("active", c.getAttribute("data-filter") === "todos"));
        $("categoriesModal").classList.add("hidden");
        cambiarVista("explorar");
      };
      grid.appendChild(btn);
    }
  }

  function renderizarModalAutores() {
    const grid = $("authorsModalGrid");
    if (!grid) return;
    grid.innerHTML = "";
    const q = busquedaAutores.trim().toLowerCase();
    const entries = Array.from(obtenerMapaAutores().entries())
      .filter(([aut]) => !q || aut.toLowerCase().includes(q))
      .sort((a, b) => a[0].localeCompare(b[0]));

    if (!entries.length) {
      grid.innerHTML = `<div class="notice-box" style="grid-column:1/-1;">No se encontraron autores que coincidan con «${esc(busquedaAutores)}».</div>`;
      return;
    }

    for (const [aut, lista] of entries) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "taxonomy-card" + (autorActivo.toLowerCase() === aut.toLowerCase() ? " active" : "");
      btn.innerHTML = `<strong>${esc(aut)}</strong><span>${lista.length}</span>`;
      btn.onclick = () => {
        autorActivo = aut;
        categoriaActiva = "";
        filtroActual = "todos";
        document.querySelectorAll("[data-filter]").forEach((c) => c.classList.toggle("active", c.getAttribute("data-filter") === "todos"));
        $("authorsModal").classList.add("hidden");
        cambiarVista("explorar");
      };
      grid.appendChild(btn);
    }
  }

  function renderizarGrillaEn(containerId, lista, mensajeVacio, opciones = {}) {
    const grid = $(containerId);
    grid.innerHTML = "";
    if (!lista.length) {
      grid.innerHTML = `<div class="notice-box" style="grid-column:1/-1;">${esc(mensajeVacio)}</div>`;
      return;
    }

    const cuenta = EZ.Cuenta.obtenerEstado();
    lista.forEach((book, idx) => {
      const owned = cuenta.autenticado && EZ.Cuenta.poseeLibro(book.bookId);
      const inst = EZ.Descargas.obtenerEstadoInstalacion(book.bookId);
      const card = document.createElement("article");
      card.className = "book-card";

      const labelPie = owned
        ? (inst.full ? "Listo offline" : "Adquirido · Sin descargar")
        : (inst.demo ? "Demo descargada" : `USD $${book.precioUsd || "2.99"}`);

      const btnLabel = inst.full
        ? "Leer"
        : (owned ? "Descargar" : (inst.demo ? "Leer demo" : "Explorar"));

      const rankBadge = opciones.esTopLeidos
        ? (idx === 0 ? "🔥 #1 Más leído" : `🔥 #${idx + 1} Más leído`)
        : "";

      card.innerHTML = `
        ${htmlPortada(book, "", rankBadge)}
        <div class="book-card-body">
          <div class="book-card-genre">${esc(book.genero || "Interactivo")}</div>
          <h3 class="book-card-title">${esc(book.titulo)}</h3>
          <p class="book-card-desc">${esc(book.descripcionCorta || book.sinopsis || "")}</p>
          <div class="book-card-foot">
            <span class="book-price">${esc(labelPie)}</span>
            <button type="button" class="lbtn sm ${inst.full || inst.demo ? "primary" : "soft"}">${esc(btnLabel)}</button>
          </div>
        </div>
      `;

      card.onclick = () => abrirModalLibro(book);
      grid.appendChild(card);
    });
  }

  function renderizarVitrinaMasLeidos() {
    const showcase = $("mostReadShowcase");
    const sortBar = $("catalogSortBar");
    const activo = Boolean(configCatalogo.rankingsEnabled);

    if (sortBar) sortBar.classList.toggle("hidden", !activo);
    if (!showcase) return;

    const mostrarTop = activo && filtroActual === "todos" && !categoriaActiva && !autorActivo && !busquedaActual.trim() && catalogo.length >= 2;
    showcase.classList.toggle("hidden", !mostrarTop);
    if (!mostrarTop) return;

    const top3 = [...catalogo]
      .sort((a, b) => (b.readsCount - a.readsCount) || (b.popularityScore - a.popularityScore))
      .slice(0, 3);
    renderizarGrillaEn("mostReadGrid", top3, "", { esTopLeidos: true });
  }

  function renderizarCatalogo() {
    actualizarBadgesNavegacion();
    renderizarHero();
    renderizarVitrinaMasLeidos();

    const taxBar = $("activeTaxonomyBar");
    const taxTxt = $("activeTaxonomyText");
    if (taxBar && taxTxt) {
      if (categoriaActiva || autorActivo) {
        taxBar.classList.remove("hidden");
        taxTxt.textContent = categoriaActiva
          ? `Categoría seleccionada: ${categoriaActiva}`
          : `Autor seleccionado: ${autorActivo}`;
      } else {
        taxBar.classList.add("hidden");
      }
    }

    const vistaPorCategorias =
      filtroActual === "todos" &&
      !categoriaActiva &&
      !autorActivo &&
      !busquedaActual.trim() &&
      (!configCatalogo.rankingsEnabled || ordenActual === "destacados");

    const catWrap = $("exploreCategoriesWrap");
    const flatGrid = $("exploreBooksGrid");
    if (vistaPorCategorias && catWrap && flatGrid) {
      catWrap.classList.remove("hidden");
      flatGrid.classList.add("hidden");
      renderizarSeccionesPorCategoria();
    } else {
      if (catWrap) catWrap.classList.add("hidden");
      if (flatGrid) flatGrid.classList.remove("hidden");
      renderizarGrillaEn("exploreBooksGrid", filtrarLibros(false), "No se encontraron libros con ese filtro o búsqueda.");
    }

    renderizarGrillaEn(
      "myBooksGrid",
      filtrarLibros(true),
      "Todavía no tienes libros comprados ni demos instaladas. Explora el catálogo para solicitar una demo o verificar tus compras de itch.io."
    );
    actualizarBadgesNavegacion();
  }

  function actualizarBadgesNavegacion() {
    const cuenta = EZ.Cuenta.obtenerEstado();
    const mios = catalogo.filter((b) => {
      const inst = EZ.Descargas.obtenerEstadoInstalacion(b.bookId);
      return EZ.Cuenta.poseeLibro(b.bookId) || inst.demo || inst.full;
    }).length;
    $("pillExploreCount").textContent = String(catalogo.length);
    $("pillMyCount").textContent = String(mios);

    if (cuenta.autenticado && cuenta.user) {
      const nom = cuenta.user.displayName || cuenta.user.username || "Lector";
      $("sideAvatar").textContent = nom.charAt(0).toUpperCase();
      $("sideAccName").textContent = nom;
      $("sideAccSub").innerHTML = `<span class="status-dot online"></span> ${cuenta.isAdmin ? "Administrador" : "Cuenta itch.io activa"}`;
      $("btnSideAccount").textContent = "Gestionar cuenta";
      $("btnTopAccount").textContent = nom;
    } else {
      $("sideAvatar").textContent = "?";
      $("sideAccName").textContent = "Sin iniciar sesión";
      $("sideAccSub").innerHTML = `<span class="status-dot warn"></span> Conecta itch.io`;
      $("btnSideAccount").textContent = "Iniciar sesión";
      $("btnTopAccount").textContent = "Iniciar sesión";
    }

    $("navAdminBtn").classList.toggle("hidden", !cuenta.isAdmin);
    $("mobileAdminBtn").classList.toggle("hidden", !cuenta.isAdmin);
  }

  // ==================== MODAL FICHA DEL LIBRO ====================
  function abrirModalLibro(book, opts = {}) {
    libroModalActual = book;
    libroModalEsPreviewAdmin = Boolean(opts && opts.esPreviewAdmin);
    renderizarModalLibro();
    $("bookDetailModal").classList.remove("hidden");
  }

  function renderizarModalLibro() {
    const book = libroModalActual;
    if (!book) return;

    const cuenta = EZ.Cuenta.obtenerEstado();
    const owned = EZ.Cuenta.poseeLibro(book.bookId);
    const inst = EZ.Descargas.obtenerEstadoInstalacion(book.bookId);
    const demoCooldown = EZ.Cuenta.obtenerCooldownRestanteMin(book.bookId, "demo");
    const fullCooldown = EZ.Cuenta.obtenerCooldownRestanteMin(book.bookId, "full");
    const audioCooldown = EZ.Cuenta.obtenerCooldownRestanteMin(book.bookId, "audio");
    const demoGrace = EZ.Descargas.puedeReintentarEnGracia(book.bookId, "demo");
    const fullGrace = EZ.Descargas.puedeReintentarEnGracia(book.bookId, "full");
    const audioGrace = EZ.Descargas.puedeReintentarEnGracia(book.bookId, "audio");
    const audioSizeTxt = book.audioSizeBytes ? ` (${EZ.Descargas.formatearBytes(book.audioSizeBytes)})` : "";

    $("detailModalTitle").innerHTML = esc(book.titulo) + (
      (cuenta.isAdmin && (libroModalEsPreviewAdmin || book.activo === false))
        ? `<span class="admin-preview-badge">${book.activo === false ? "Previsualización · Oculto en catálogo" : "Modo Admin"}</span>`
        : ""
    );
    $("detailCoverWrap").innerHTML = htmlPortada(book, "mini");
    $("detailSubtitle").textContent = `${book.subtitulo || ""} · ${book.autor || "ELAPSZERO"} · v${book.version || "1.0"}`;

    const tagsWrap = $("detailTags");
    if (tagsWrap) {
      const listaTags = Array.isArray(book.tags) ? book.tags.filter(Boolean) : [];
      if (listaTags.length) {
        tagsWrap.innerHTML = "";
        for (const tag of listaTags) {
          const pill = document.createElement("button");
          pill.type = "button";
          pill.className = "detail-tag-pill";
          pill.textContent = `# ${tag}`;
          pill.title = `Ver más libros con la etiqueta "${tag}"`;
          pill.onclick = () => {
            $("bookDetailModal").classList.add("hidden");
            busquedaActual = tag;
            if ($("libSearchInput")) $("libSearchInput").value = tag;
            cambiarVista("explorar");
          };
          tagsWrap.appendChild(pill);
        }
        tagsWrap.classList.remove("hidden");
      } else {
        tagsWrap.innerHTML = "";
        tagsWrap.classList.add("hidden");
      }
    }
    $("detailSynopsis").textContent = book.sinopsis || book.descripcionCorta || "";

    const statusBox = $("detailStatusBox");

    // Banner dedicado de estado y notificación de audio modular (.mp3)
    const audioBanner = $("detailAudioBanner");
    if (audioBanner) {
      audioBanner.classList.remove("hidden");
      if (inst.audio) {
        audioBanner.className = "notice-box ok";
        audioBanner.textContent = `♪ Paquete de audio instalado (${EZ.Descargas.formatearBytes(inst.audio.sizeBytes)}): música, ambiente y efectos listos sin conexión.`;
      } else if (book.hasAudio && (inst.full || inst.demo)) {
        audioBanner.className = "notice-box warn";
        audioBanner.textContent = `♪ ¡Audio disponible para este libro${audioSizeTxt}! Descargaste esta edición sin sonido, pero ya puedes descargar la música y efectos sin perder tus partidas.`;
      } else if (book.hasAudio) {
        audioBanner.className = "notice-box";
        audioBanner.textContent = `♪ Este libro incluye paquete de audio${audioSizeTxt}: puedes elegir descargarlo con sonido o sin sonido.`;
      } else {
        audioBanner.className = "notice-box";
        audioBanner.textContent = "Edición sin audio aún: las funciones de música y sonido ya están implementadas y listas; cuando se agreguen las pistas .mp3 recibirás el aviso aquí y dentro del libro sin afectar tu lectura.";
      }
    }

    $("detailProgressWrap").classList.add("hidden");
    const actions = $("detailActions");
    actions.innerHTML = "";

    const addBtn = (label, cls, onClick, disabled = false) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = `lbtn ${cls}`;
      b.textContent = label;
      b.disabled = Boolean(disabled);
      b.onclick = onClick;
      actions.appendChild(b);
    };

    // MODO ADMINISTRADOR: todo gratis (Demo + Libro Completo + Audio) Y botones de compra/verificación visibles para probar
    if (cuenta.isAdmin) {
      statusBox.className = "notice-box ok";
      statusBox.textContent = book.activo === false
        ? "Modo Previsualización Admin (libro aún OCULTO en el catálogo público). Puedes probar gratis la descarga/lectura de Demo, Libro Completo y Audio, además de verificar el flujo de compra."
        : "Modo Administrador: acceso gratuito e ilimitado para probar Demo, Libro Completo y Audio, manteniendo visibles los botones de compra y verificación.";

      if (inst.full) {
        addBtn("Leer libro completo (Admin)", "primary", () => {
          $("bookDetailModal").classList.add("hidden");
          abrirLectorSeguro(book, "full");
        });
        addBtn("Borrar libro completo", "danger", async () => {
          await EZ.Descargas.borrarPaquete(book.bookId, "full");
          mostrarToast("Paquete completo local eliminado.");
          renderizarModalLibro();
          renderizarCatalogo();
        });
      } else {
        addBtn("Descargar libro completo (Admin gratis)", "primary", () => ejecutarDescarga(book, "full", false));
        if (book.hasAudio && !inst.audio) {
          addBtn(`Descargar completo + sonido${audioSizeTxt}`, "soft", () => ejecutarDescarga(book, "full", true));
        }
      }

      if (inst.demo) {
        addBtn("Leer demo (Admin)", "ok", () => {
          $("bookDetailModal").classList.add("hidden");
          abrirLectorSeguro(book, "demo");
        });
        addBtn("Borrar demo", "danger", async () => {
          await EZ.Descargas.borrarPaquete(book.bookId, "demo");
          mostrarToast("Demo local eliminada.");
          renderizarModalLibro();
          renderizarCatalogo();
        });
      } else if (book.tieneDemo !== false) {
        addBtn("Descargar demo (Admin prueba)", "soft", () => ejecutarDescarga(book, "demo", false));
      }

      if (book.hasAudio && !inst.audio) {
        addBtn(`♪ Probar descarga audio${audioSizeTxt}`, "soft", () => ejecutarDescargaSoloAudio(book));
      } else if (inst.audio) {
        addBtn("Borrar solo audio", "", async () => {
          await EZ.Descargas.borrarPaquete(book.bookId, "audio");
          mostrarToast("Paquete de audio eliminado.");
          renderizarModalLibro();
          renderizarCatalogo();
        });
      }

      const sepAdmin = document.createElement("div");
      sepAdmin.className = "admin-actions-divider";
      sepAdmin.textContent = "Botones públicos de compra y verificación (vista de usuario)";
      actions.appendChild(sepAdmin);

      addBtn(`Comprar en itch.io ($${book.precioUsd || "2.99"})`, "", () => abrirExterno(book.itchUrl || EZ.CONFIG.ITCH_STORE_URL));
      addBtn("Verificar compra", "ok", async () => {
        try {
          statusBox.className = "notice-box";
          statusBox.textContent = "Probando verificación de compra en itch.io a través de Render…";
          const res = await EZ.Cuenta.verificarCompraLibro(book.bookId);
          if (res.contentKey) await EZ.Descargas.guardarClaveContenido(book.bookId, res.contentKey);
          mostrarToast(res.message || "Verificación completada.");
          renderizarModalLibro();
          renderizarCatalogo();
        } catch (err) {
          statusBox.className = "notice-box danger";
          statusBox.textContent = err.message || "No se pudo verificar la compra.";
        }
      });
      return;
    }

    if (owned) {
      statusBox.className = "notice-box ok";
      statusBox.textContent = inst.full
        ? `Libro adquirido e instalado (${EZ.Descargas.formatearBytes(inst.full.sizeBytes)}). Lectura 100% sin conexión disponible. La demo fue eliminada permanentemente.`
        : cuenta.isAdmin
          ? "Libro verificado en tu cuenta (modo Administrador sin límite de descargas)."
          : "Libro verificado en tu cuenta de forma permanente. Puedes descargarlo y borrarlo cuando quieras (máx. 5 descargas por hora).";
    } else if (inst.demo) {
      statusBox.className = "notice-box warn";
      statusBox.textContent = cuenta.autenticado
        ? `Demo instalada (${EZ.Descargas.formatearBytes(inst.demo.sizeBytes)}). Al comprar el libro y verificar tu compra, la demo se borra y deshabilita permanentemente.`
        : `Demo instalada (${EZ.Descargas.formatearBytes(inst.demo.sizeBytes)}). Puedes leerla ahora mismo sin iniciar sesión. Si luego compras el libro, inicia sesión con itch.io para desbloquear la edición completa.`;
    } else {
      statusBox.className = "notice-box";
      statusBox.textContent = cuenta.autenticado
        ? `Disponible en itch.io por USD $${book.precioUsd || "2.99"}. Solicita la demo gratuita o verifica tu compra si ya lo adquiriste.`
        : book.tieneDemo !== false
          ? `Puedes descargar y leer la demo gratuita sin iniciar sesión. Para comprar o verificar el libro completo (USD $${book.precioUsd || "2.99"}), conecta tu cuenta de itch.io.`
          : `Disponible en itch.io por USD $${book.precioUsd || "2.99"}. Inicia sesión con itch.io para verificar tu compra.`;
    }





    if (owned) {
      if (inst.full) {
        addBtn("Leer libro completo", "primary", () => {
          $("bookDetailModal").classList.add("hidden");
          abrirLectorSeguro(book, "full");
        });
        if (!inst.audio && book.hasAudio) {
          const bloqAud = audioCooldown > 0 && !audioGrace;
          addBtn(
            bloqAud ? `Descargar audio (espera ${audioCooldown} min)` : `♪ Descargar audio ahora${audioSizeTxt}`,
            "soft",
            () => ejecutarDescargaSoloAudio(book),
            bloqAud
          );
        }
        if (inst.audio) {
          addBtn("Borrar solo audio", "", async () => {
            await EZ.Descargas.borrarPaquete(book.bookId, "audio");
            mostrarToast("Paquete de audio eliminado. El libro sigue listo para leer sin sonido.");
            renderizarModalLibro();
            renderizarCatalogo();
          });
        }
        addBtn("Borrar archivos locales", "danger", async () => {
          await EZ.Descargas.borrarPaquete(book.bookId, "full");
          if (inst.audio) await EZ.Descargas.borrarPaquete(book.bookId, "audio");
          mostrarToast("Archivos locales eliminados. Tu compra y tus partidas siguen intactas.");
          renderizarModalLibro();
          renderizarCatalogo();
        });
      } else {
        const bloq = fullCooldown > 0 && !fullGrace;
        if (book.hasAudio && !inst.audio) {
          addBtn(
            bloq ? `Descargar libro (espera ${fullCooldown} min)` : `Descargar con sonido${audioSizeTxt}`,
            "primary",
            () => ejecutarDescarga(book, "full", true),
            bloq
          );
          addBtn(
            bloq ? `Sin sonido (espera ${fullCooldown} min)` : "Descargar sin sonido",
            "soft",
            () => ejecutarDescarga(book, "full", false),
            bloq
          );
        } else {
          addBtn(
            bloq ? `Descargar libro (espera ${fullCooldown} min)` : (fullGrace ? "Reintentar descarga (gracia)" : "Descargar libro completo"),
            "primary",
            () => ejecutarDescarga(book, "full", false),
            bloq
          );
        }
      }
      return;
    }

    if (inst.demo) {
      addBtn("Leer demo", "primary", () => {
        $("bookDetailModal").classList.add("hidden");
        abrirLectorSeguro(book, "demo");
      });
      if (!inst.audio && book.hasAudio) {
        const bloqAud = audioCooldown > 0 && !audioGrace;
        addBtn(
          bloqAud ? `Descargar audio (espera ${audioCooldown} min)` : `♪ Descargar audio ahora${audioSizeTxt}`,
          "soft",
          () => ejecutarDescargaSoloAudio(book),
          bloqAud
        );
      }
      if (inst.audio) {
        addBtn("Borrar solo audio", "", async () => {
          await EZ.Descargas.borrarPaquete(book.bookId, "audio");
          mostrarToast("Paquete de audio eliminado.");
          renderizarModalLibro();
          renderizarCatalogo();
        });
      }
      addBtn("Borrar demo", "danger", async () => {
        await EZ.Descargas.borrarPaquete(book.bookId, "demo");
        mostrarToast("Demo borrada. Podrás volver a descargarla cuando quieras.");
        renderizarModalLibro();
        renderizarCatalogo();
      });
    } else if (book.tieneDemo !== false) {
      const bloq = demoCooldown > 0 && !demoGrace;
      if (book.hasAudio && !inst.audio) {
        addBtn(
          bloq ? `Demo con sonido (espera ${demoCooldown} min)` : `Solicitar demo con sonido${audioSizeTxt}`,
          "soft",
          () => ejecutarDescarga(book, "demo", true),
          bloq
        );
        addBtn(
          bloq ? `Demo sin sonido (espera ${demoCooldown} min)` : "Solicitar demo sin sonido",
          "",
          () => ejecutarDescarga(book, "demo", false),
          bloq
        );
      } else {
        addBtn(
          bloq ? `Solicitar demo (espera ${demoCooldown} min)` : (demoGrace ? "Reintentar demo (gracia)" : "Solicitar demo"),
          "soft",
          () => ejecutarDescarga(book, "demo", false),
          bloq
        );
      }
    }

    addBtn(`Comprar en itch.io ($${book.precioUsd || "2.99"})`, "primary", () => abrirExterno(book.itchUrl || EZ.CONFIG.ITCH_STORE_URL));

    if (cuenta.autenticado) {
      addBtn("Verificar compra", "ok", async () => {
        try {
          statusBox.className = "notice-box";
          statusBox.textContent = "Consultando compra en itch.io a través de Render…";
          const res = await EZ.Cuenta.verificarCompraLibro(book.bookId);
          if (res.contentKey) {
            await EZ.Descargas.guardarClaveContenido(book.bookId, res.contentKey);
          }
          await EZ.Descargas.limpiarDemoTrasCompra(book.bookId);
          mostrarToast(res.message || "¡Compra verificada! La demo fue eliminada y ya puedes descargar el libro completo.");
          renderizarModalLibro();
          renderizarCatalogo();
        } catch (err) {
          statusBox.className = "notice-box danger";
          statusBox.textContent = err.message || "No se pudo verificar la compra.";
        }
      });
    } else {
      addBtn("Iniciar sesión con itch.io (verificar compra)", "", () => {
        $("bookDetailModal").classList.add("hidden");
        abrirModalCuenta();
      });
    }
  }

  async function ejecutarDescarga(book, kind, incluirAudio = false) {
    const wrap = $("detailProgressWrap");
    const fill = $("detailProgressFill");
    const txt = $("detailProgressText");
    const statusBox = $("detailStatusBox");

    wrap.classList.remove("hidden");
    fill.style.width = "8%";
    txt.textContent = "Preparando solicitud de enlace temporal firmado…";

    try {
      await EZ.Descargas.descargarConOpcionAudio(book.bookId, kind, incluirAudio, (pct, msg) => {
        fill.style.width = `${pct}%`;
        txt.textContent = msg;
      }, {
        bookVersion: book.version || "1.0",
        bookUpdatedAt: book.updatedAt || new Date().toISOString(),
      });
      const sufijoAudio = incluirAudio ? " (con sonido)" : "";
      mostrarToast(kind === "demo" ? `Demo de "${book.titulo}"${sufijoAudio} lista para leer.` : `"${book.titulo}"${sufijoAudio} descargado para lectura offline.`);
      renderizarModalLibro();
      renderizarCatalogo();
    } catch (err) {
      wrap.classList.add("hidden");
      if (err && err.sessionExpiredHandled) return;
      statusBox.className = "notice-box danger";
      statusBox.textContent = err.message || "No se pudo completar la descarga.";
    }
  }

  async function ejecutarDescargaSoloAudio(book) {
    const wrap = $("detailProgressWrap");
    const fill = $("detailProgressFill");
    const txt = $("detailProgressText");
    const statusBox = $("detailStatusBox");

    wrap.classList.remove("hidden");
    fill.style.width = "8%";
    txt.textContent = "Solicitando paquete de audio (.mp3)…";

    try {
      await EZ.Descargas.descargarPaquete(book.bookId, "audio", (pct, msg) => {
        fill.style.width = `${pct}%`;
        txt.textContent = msg;
      }, {
        bookVersion: book.version || "1.0",
        bookUpdatedAt: book.audioUpdatedAt || book.updatedAt || new Date().toISOString(),
      });
      mostrarToast(`¡Audio de "${book.titulo}" instalado y listo offline!`);
      renderizarModalLibro();
      renderizarCatalogo();
    } catch (err) {
      wrap.classList.add("hidden");
      statusBox.className = "notice-box danger";
      statusBox.textContent = err.message || "No se pudo descargar el paquete de audio.";
    }
  }

  async function abrirLectorSeguro(book, kind) {
    try {
      await EZ.LectorMotor.abrirLibro(book, kind);
    } catch (err) {
      mostrarToast(err.message || "No se pudo abrir el libro.");
    }
  }

  // ==================== MODAL CUENTA ====================
  function abrirModalCuenta() {
    const cuenta = EZ.Cuenta.obtenerEstado();
    $("accountLoginPane").classList.toggle("hidden", cuenta.autenticado);
    $("accountInfoPane").classList.toggle("hidden", !cuenta.autenticado);
    $("accountStatusMsg").classList.add("hidden");

    if (cuenta.autenticado && cuenta.user) {
      $("accUserDisplay").textContent = cuenta.user.displayName || cuenta.user.username;
      $("accUserId").textContent = cuenta.user.itchUserId || "-";
      $("accRole").textContent = cuenta.isAdmin ? "Administrador de Catálogo" : "Lector verificado";
      $("accDevice").textContent = cuenta.deviceId || "-";
      if ($("accDeviceLimit")) {
        $("accDeviceLimit").textContent = cuenta.isAdmin ? "Ilimitadas (Admin)" : "Hasta 2 dispositivos";
      }
      $("accOwnedCount").textContent = String(Object.keys(cuenta.ownedBooks || {}).length);
      $("accLastSync").textContent = cuenta.lastSyncAt ? new Date(cuenta.lastSyncAt).toLocaleString() : "Sin conexión";
    }
    $("accountModal").classList.remove("hidden");
  }

  function mostrarAvisoCuenta(msg, tipo = "warn") {
    const el = $("accountStatusMsg");
    el.className = `notice-box ${tipo}`;
    el.textContent = msg;
    el.classList.remove("hidden");
  }

  // ==================== VISTA NUBE Y ALMACENAMIENTO ====================
  function guardarRespaldoImportadoLibro(bookId, obj) {
    if (!obj || !obj.cuadernos) throw new Error("El respaldo no contiene cuadernos válidos.");
    if (bookId === "la-ultima-entrega") {
      for (let i = 1; i <= 4; i++) {
        const c = obj.cuadernos[String(i)] || obj.cuadernos[i];
        if (c && c.timeline && c.timeline.length) {
          localStorage.setItem(`lue_3_3_cuaderno_${i}`, JSON.stringify(c));
        }
      }
      if (obj.finalesDescubiertos && typeof obj.finalesDescubiertos === "object") {
        localStorage.setItem("lue_3_2_finales", JSON.stringify(obj.finalesDescubiertos));
      }
      if (obj.slotSeleccionado) {
        localStorage.setItem("lue_3_3_slot_seleccionado", String(obj.slotSeleccionado));
      }
    }
    localStorage.setItem(`elapszero_saves_${bookId}_v1`, JSON.stringify({ ...obj, bookId }));
  }

  async function renderizarVistaNube() {
    const st = EZ.Nube.obtenerEstado();
    $("driveConnState").textContent = st.conectado ? "Conectado" : "Desconectado";
    $("driveConnEmail").textContent = st.email || "Sin cuenta vinculada";
    $("driveConnLast").textContent = st.ultimaSync ? new Date(st.ultimaSync).toLocaleString() : "Nunca";
    $("btnConnectDrive").classList.toggle("hidden", st.conectado);
    $("btnDisconnectDrive").classList.toggle("hidden", !st.conectado);
    $("btnSyncAllDrive").disabled = !st.conectado;
    $("chkCloudAutoSync").checked = Boolean(EZ.TemasBiblioteca.obtener().cloudAutoSync);

    const qCloud = busquedaNubeGuardados.trim().toLowerCase();
    const saveList = $("cloudBooksSaveList");
    saveList.innerHTML = "";
    const librosGuardadosFiltrados = catalogo.filter((b) => {
      if (!qCloud) return true;
      return `${b.titulo} ${b.subtitulo || ""} ${b.driveSaveName || ""}`.toLowerCase().includes(qCloud);
    });

    for (const book of librosGuardadosFiltrados) {
      const localSave = EZ.LectorMotor.cargarGuardadosLibro(book.bookId, "inicio");
      const tieneProgreso = Object.values(localSave.cuadernos || {}).some((c) => c && !c.vacio);
      const row = document.createElement("div");
      row.className = "item-row";
      row.innerHTML = `
        <div class="item-row-info">
          <strong>${esc(book.titulo)}</strong>
          <small>Drive: Save Libros Interactivos/${esc(book.driveSaveName || book.titulo)}.json · ${tieneProgreso ? "Con progreso local" : "Sin partidas locales"}</small>
        </div>
        <div class="item-row-actions" style="display:flex;gap:6px;flex-wrap:wrap;">
          <button type="button" class="lbtn sm" data-exp="${esc(book.bookId)}">Exportar .json</button>
          <button type="button" class="lbtn sm soft" data-sync="${esc(book.bookId)}" ${st.conectado ? "" : "disabled"}>Subir a Drive</button>
          <button type="button" class="lbtn sm" data-dl="${esc(book.bookId)}" ${st.conectado ? "" : "disabled"}>Descargar de Drive</button>
        </div>
      `;
      row.querySelector(`[data-exp="${book.bookId}"]`).onclick = () => {
        EZ.Nube.exportarArchivoJson(book.driveSaveName || book.titulo, localSave);
        mostrarToast(`Respaldo de "${book.titulo}" exportado.`);
      };
      row.querySelector(`[data-sync="${book.bookId}"]`).onclick = async () => {
        try {
          await EZ.Nube.subirGuardadoLibro(book.driveSaveName || book.titulo, localSave);
          mostrarToast(`"${book.titulo}" subido a Google Drive.`);
          renderizarVistaNube();
        } catch (err) {
          mostrarToast(err.message || "Error al subir a Drive.");
        }
      };
      row.querySelector(`[data-dl="${book.bookId}"]`).onclick = async () => {
        try {
          const remoto = await EZ.Nube.descargarGuardadoLibro(book.driveSaveName || book.titulo);
          if (!remoto || !remoto.cuadernos) {
            mostrarToast(`No se encontró un respaldo de "${book.titulo}" en Google Drive.`);
            return;
          }
          guardarRespaldoImportadoLibro(book.bookId, remoto);
          mostrarToast(`Partidas de "${book.titulo}" descargadas desde Google Drive.`);
          renderizarVistaNube();
        } catch (err) {
          mostrarToast(err.message || "Error al descargar desde Drive.");
        }
      };
      saveList.appendChild(row);
    }

    if (!saveList.children.length) {
      saveList.innerHTML = `<div class="notice-box">No se encontraron libros que coincidan con «${esc(busquedaNubeGuardados)}».</div>`;
    }

    await EZ.Descargas.refrescarInstalados();
    const installed = EZ.Descargas.obtenerTodosInstalados();
    const storageList = $("localStorageList");
    storageList.innerHTML = "";
    const qStore = busquedaAlmacenamiento.trim().toLowerCase();
    let totalBytes = 0;
    let totalItems = 0;

    for (const [bid, info] of Object.entries(installed)) {
      const book = catalogo.find((b) => b.bookId === bid) || { bookId: bid, titulo: bid };
      for (const kind of ["full", "demo", "audio"]) {
        if (!info[kind]) continue;
        const sz = Number(info[kind].sizeBytes || 0);
        totalBytes += sz;
        totalItems++;
        const tipoLabel = kind === "full" ? "Libro completo" : kind === "audio" ? "Paquete de audio .mp3" : "Demo";
        if (qStore && !`${book.titulo} ${tipoLabel} ${bid}`.toLowerCase().includes(qStore)) {
          continue;
        }
        const row = document.createElement("div");
        row.className = "item-row";
        row.innerHTML = `
          <div class="item-row-info">
            <strong>${esc(book.titulo)} (${tipoLabel})</strong>
            <small>Espacio: ${EZ.Descargas.formatearBytes(sz)} · Borrar no elimina tus partidas ni tu compra</small>
          </div>
          <div class="item-row-actions">
            <button type="button" class="lbtn sm danger">Borrar</button>
          </div>
        `;
        row.querySelector("button").onclick = async () => {
          await EZ.Descargas.borrarPaquete(bid, kind);
          mostrarToast(`Se liberó ${EZ.Descargas.formatearBytes(sz)} de "${book.titulo}".`);
          renderizarVistaNube();
          renderizarCatalogo();
        };
        storageList.appendChild(row);
      }
    }

    if (!storageList.children.length) {
      storageList.innerHTML = totalItems > 0
        ? `<div class="notice-box">No hay libros descargados que coincidan con «${esc(busquedaAlmacenamiento)}».</div>`
        : `<div class="notice-box">No hay libros ni demos descargados en este dispositivo (0 B).</div>`;
    }
    $("localStorageTotal").textContent = EZ.Descargas.formatearBytes(totalBytes);
  }

  // ==================== VISTA AJUSTES DE LA BIBLIOTECA ====================
  function renderizarVistaAjustes() {
    const prefs = EZ.TemasBiblioteca.obtener();
    const isLight = prefs.theme === "light";

    document.querySelectorAll("[data-set-theme]").forEach((b) => {
      b.classList.toggle("active", b.getAttribute("data-set-theme") === prefs.theme);
    });
    document.querySelectorAll("[data-set-scale]").forEach((b) => {
      b.classList.toggle("active", b.getAttribute("data-set-scale") === prefs.scale);
    });

    const toneGrid = $("libToneSwatchGrid");
    toneGrid.innerHTML = "";
    const listaTonos = EZ.TemasBiblioteca.TONOS[isLight ? "light" : "dark"];
    for (const t of listaTonos) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "swatch-btn" + (prefs.tone === t.id ? " active" : "");
      btn.innerHTML = `<span class="swatch-mini-pair"><i style="background:${t.swatches[0]}"></i><i style="background:${t.swatches[1]}"></i></span><span>${esc(t.nombre)}</span>`;
      btn.onclick = () => {
        EZ.TemasBiblioteca.guardar({ tone: t.id });
        renderizarVistaAjustes();
      };
      toneGrid.appendChild(btn);
    }

    const swGrid = $("paletteSwatchGrid");
    swGrid.innerHTML = "";
    for (const p of EZ.TemasBiblioteca.PALETAS) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "swatch-btn" + (prefs.palette === p.id ? " active" : "");
      btn.innerHTML = `<span class="swatch-dot" style="background:${p.color}"></span><span>${esc(p.nombre)}</span>`;
      btn.onclick = () => {
        EZ.TemasBiblioteca.guardar({ palette: p.id });
        renderizarVistaAjustes();
      };
      swGrid.appendChild(btn);
    }

    const fontSel = $("selLibFont");
    if (!fontSel.options.length) {
      for (const f of EZ.TemasBiblioteca.TIPOGRAFIAS) {
        const opt = document.createElement("option");
        opt.value = f.id;
        opt.textContent = f.nombre;
        fontSel.appendChild(opt);
      }
    }
    fontSel.value = prefs.font;

    $("chkLibAnim").checked = Boolean(prefs.animations);

    $("rngAudioMaster").value = String(Math.round(prefs.audioMaster * 100));
    $("valAudioMaster").textContent = `${Math.round(prefs.audioMaster * 100)}%`;
    $("rngAudioMusic").value = String(Math.round(prefs.audioMusic * 100));
    $("valAudioMusic").textContent = `${Math.round(prefs.audioMusic * 100)}%`;
    $("rngAudioAmb").value = String(Math.round(prefs.audioAmbience * 100));
    $("valAudioAmb").textContent = `${Math.round(prefs.audioAmbience * 100)}%`;
    $("rngAudioSfx").value = String(Math.round(prefs.audioSfx * 100));
    $("valAudioSfx").textContent = `${Math.round(prefs.audioSfx * 100)}%`;

    $("appVersionLabel").textContent = `v${EZ.Actualizador && EZ.Actualizador.versionActualEfectiva ? EZ.Actualizador.versionActualEfectiva() : EZ.CONFIG.APP_VERSION}`;
  }

  // ==================== PANEL ADMINISTRADOR ====================
  async function renderizarVistaAdmin() {
    const listaEl = $("adminBooksList");
    listaEl.innerHTML = `<div class="notice-box">Cargando catálogo de administrador…</div>`;
    try {
      const res = await EZ.Admin.cargarCatalogoAdmin();
      if (res.config && typeof res.config === "object") {
        configCatalogo = { ...configCatalogo, ...res.config };
      }
      if ($("chkAdminRankingsEnabled")) {
        $("chkAdminRankingsEnabled").checked = Boolean(configCatalogo.rankingsEnabled);
      }
      const books = (res.books || []).map(normalizarLibro).filter(Boolean);
      const keysConf = Array.isArray(res.contentKeysConfigured) ? res.contentKeysConfigured : [];
      $("adminServerStatus").textContent =
        `Token GitHub (GITHUB_BOOKS_TOKEN): ${res.githubTokenConfigured ? "Activo" : "Pendiente"} · Claves AES-256: ${keysConf.length ? keysConf.join(", ") : "Ninguna"}`;

      listaEl.innerHTML = "";
      if (!books.length) {
        listaEl.innerHTML = `<div class="notice-box">Todavía no hay libros registrados en Firestore. Crea el primero en el formulario.</div>`;
        return;
      }

      for (const b of books) {
        const row = document.createElement("div");
        row.className = "item-row";
        const estadoVis = b.activo === false
          ? `<span class="admin-preview-badge">Oculto / Borrador</span>`
          : `<span class="category-count-pill" style="margin-left:6px;">Publicado</span>`;
        row.innerHTML = `
          <div class="item-row-info">
            <strong>${esc(b.titulo)} <small style="display:inline;">(${esc(b.bookId)})</small>${estadoVis}</strong>
            <small>Repo: ${esc(b.githubRepo || "Sin asignar")} · Demo: ${esc(b.demoAssetName)} · Completo: ${esc(b.fullAssetName)} · Audio: ${b.hasAudio ? `Disponible (${EZ.Descargas.formatearBytes(b.audioSizeBytes)})` : "Sin publicar"}</small>
            <small>📊 Lecturas: <strong>${b.readsCount}</strong> · Demos: <strong>${b.demoDownloadsCount}</strong> · Compras: <strong>${b.purchasesCount}</strong> · Popularidad: <strong>${b.popularityScore}</strong> · itchGameId: ${esc(b.itchGameId || "-")}</small>
          </div>
          <div class="item-row-actions">
            <button type="button" class="lbtn sm primary" data-preview="${esc(b.bookId)}">👁 Previsualizar</button>
            ${b.repoOwner && b.repoName ? `<button type="button" class="lbtn sm" data-test="${esc(b.bookId)}">Probar repo</button>` : ""}
            <button type="button" class="lbtn sm soft" data-edit="${esc(b.bookId)}">Editar</button>
            <button type="button" class="lbtn sm danger" data-del="${esc(b.bookId)}">Eliminar</button>
          </div>
        `;
        row.querySelector(`[data-preview="${b.bookId}"]`).onclick = () => abrirModalLibro(b, { esPreviewAdmin: true });
        const btnTest = row.querySelector(`[data-test="${b.bookId}"]`);
        if (btnTest) {
          btnTest.onclick = async () => {
            try {
              mostrarToast(`Probando conexión a ${b.githubRepo}…`);
              const r = await EZ.Admin.probarRepoPrivado({ bookId: b.bookId, repoOwner: b.repoOwner, repoName: b.repoName });
              const nombres = (r.assets || []).map((a) => a.name).join(", ") || "sin assets";
              mostrarToast(`OK (${r.releaseTag}): ${nombres}`, 5000);
            } catch (err) {
              mostrarToast(err.message || "Error probando el repositorio.", 5000);
            }
          };
        }
        row.querySelector(`[data-edit="${b.bookId}"]`).onclick = () => llenarFormularioAdmin(b);
        row.querySelector(`[data-del="${b.bookId}"]`).onclick = async () => {
          try {
            const out = await EZ.Admin.eliminarLibro(b.bookId);
            if (out.catalog) actualizarCatalogoDesdeRespuesta(out.catalog);
            mostrarToast(`Libro "${b.titulo}" eliminado del catálogo.`);
            renderizarVistaAdmin();
            renderizarCatalogo();
          } catch (err) {
            mostrarToast(err.message);
          }
        };
        listaEl.appendChild(row);
      }
    } catch (err) {
      listaEl.innerHTML = `<div class="notice-box danger">${esc(err.message || "Error al cargar panel admin.")}</div>`;
    }
  }

  function llenarFormularioAdmin(b) {
    $("admBookId").value = b.bookId || "";
    $("admTitulo").value = b.titulo || "";
    $("admSubtitulo").value = b.subtitulo || "";
    $("admAutor").value = b.autor || "ELAPSZERO";
    $("admGenero").value = b.genero || "";
    if ($("admTags")) $("admTags").value = Array.isArray(b.tags) ? b.tags.join(", ") : (b.tags || "");
    $("admPrecio").value = b.precioUsd || "2.99";
    $("admVersion").value = b.version || "1.0";
    $("admItchGameId").value = b.itchGameId || "";
    $("admItchUrl").value = b.itchUrl || "https://elapszero.itch.io/";
    $("admPortadaUrl").value = b.portadaUrl || "";
    $("admPortadaTema").value = b.portadaTema || "obsidian-amber";
    $("admDriveSaveName").value = b.driveSaveName || b.titulo || "";
    $("admGithubRepo").value = b.githubRepo || "";
    $("admReleaseTag").value = b.releaseTag || "latest";
    $("admDemoAsset").value = b.demoAssetName || "demo.zip";
    $("admFullAsset").value = b.fullAssetName || "libro_completo.zip";
    if ($("admAudioAsset")) $("admAudioAsset").value = b.audioAssetName || "audio.zip";
    $("admDescCorta").value = b.descripcionCorta || "";
    $("admSinopsis").value = b.sinopsis || "";
    $("admTieneDemo").checked = b.tieneDemo !== false;
    $("admDestacado").checked = Boolean(b.destacado);
    $("admActivo").checked = b.activo !== false;
  }

  function limpiarFormularioAdmin() {
    llenarFormularioAdmin({
      autor: "ELAPSZERO", precioUsd: "2.99", version: "1.0",
      itchUrl: "https://elapszero.itch.io/", portadaTema: "obsidian-amber",
      releaseTag: "latest", demoAssetName: "demo.zip", fullAssetName: "libro_completo.zip", audioAssetName: "audio.zip",
      tieneDemo: true, destacado: false, activo: true,
    });
  }

  // ==================== ACTUALIZADOR INTERNO ====================
  async function comprobarActualizacionApp(mostrarSinCambios = false) {
    const info = await EZ.Actualizador.comprobar();
    const hay = Boolean(info && (info.hasUpdate || info.hayActualizacion));
    const obligatoria = Boolean(info && (info.mandatory || info.obligatoria));
    const nueva = (info && (info.latestVersion || info.nueva)) || EZ.CONFIG.APP_VERSION;
    const actual = (info && (info.currentVersion || info.actual)) || EZ.CONFIG.APP_VERSION;
    const notas = (info && (info.notes || info.notas)) || "";

    if (hay && obligatoria) {
      actualizacionObligatoriaActiva = true;
      $("updateBanner").classList.add("hidden");
      if ($("mandatoryUpdateVersion")) {
        $("mandatoryUpdateVersion").textContent = `Versión requerida: v${nueva} (tu versión actual: v${actual})`;
      }
      if ($("mandatoryUpdateNotes")) {
        $("mandatoryUpdateNotes").textContent = notas || "Se incluyen mejoras críticas de seguridad y compatibilidad.";
      }
      if ($("mandatoryUpdateModal")) {
        $("mandatoryUpdateModal").classList.remove("hidden");
      }
      document.body.style.overflow = "hidden";
      return;
    }

    if (hay) {
      if (mostrarSinCambios) updateBannerOmitido = false;
      if (!updateBannerOmitido) {
        $("updateBannerText").textContent = `Nueva versión v${nueva} disponible (tienes v${actual}).${notas ? " " + notas : ""}`;
        $("updateBanner").classList.remove("hidden");
      }
    } else if (mostrarSinCambios) {
      mostrarToast(`Ya tienes la última versión de ELAPSZERO Biblioteca (v${actual}).`);
    }
  }

  // ==================== EVENTOS GLOBALES ====================
  function enlazarEventos() {
    document.querySelectorAll("[data-nav]").forEach((btn) => {
      btn.onclick = () => cambiarVista(btn.getAttribute("data-nav"));
    });

    $("libSearchInput").oninput = (e) => {
      busquedaActual = e.target.value || "";
      renderizarCatalogo();
    };
    document.querySelectorAll("[data-filter]").forEach((chip) => {
      chip.onclick = () => {
        filtroActual = chip.getAttribute("data-filter");
        document.querySelectorAll("[data-filter]").forEach((c) => c.classList.toggle("active", c === chip));
        renderizarCatalogo();
      };
    });

    document.querySelectorAll("[data-sort]").forEach((chip) => {
      chip.onclick = () => {
        ordenActual = chip.getAttribute("data-sort") || "destacados";
        document.querySelectorAll("[data-sort]").forEach((c) => c.classList.toggle("active", c === chip));
        renderizarCatalogo();
      };
    });

    $("btnQuickTheme").onclick = () => {
      const curr = EZ.TemasBiblioteca.obtener().theme;
      EZ.TemasBiblioteca.guardar({ theme: curr === "dark" ? "light" : "dark" });
      if (vistaActual === "ajustes") renderizarVistaAjustes();
    };

    $("btnSideAccount").onclick = abrirModalCuenta;
    $("btnTopAccount").onclick = abrirModalCuenta;
    $("btnCloseAccountModal").onclick = () => $("accountModal").classList.add("hidden");
    $("btnCloseBookDetail").onclick = () => $("bookDetailModal").classList.add("hidden");

    $("btnLoginItchOAuth").onclick = async () => {
      try {
        mostrarAvisoCuenta("Se abrió itch.io en tu navegador. Autoriza el acceso para volver automáticamente…", "warn");
        const token = await EZ.Cuenta.abrirOAuthItch();
        $("inputManualItchToken").value = token;
        const res = await EZ.Cuenta.iniciarSesionConToken(token);
        if (res.catalog) actualizarCatalogoDesdeRespuesta(res.catalog);
        if (!res.state.isAdmin) {
          for (const bid of Object.keys(res.state.ownedBooks || {})) {
            await EZ.Descargas.limpiarDemoTrasCompra(bid);
          }
        }
        actualizarBadgesNavegacion();
        mostrarToast(`¡Bienvenido, ${res.state.user.displayName || res.state.user.username}!`);
        abrirModalCuenta();
        renderizarCatalogo();
      } catch (err) {
        mostrarAvisoCuenta(err.message || "Error durante el inicio de sesión.", "danger");
      }
    };

    $("btnLoginItchManual").onclick = async () => {
      try {
        const res = await EZ.Cuenta.iniciarSesionConToken($("inputManualItchToken").value);
        if (res.catalog) actualizarCatalogoDesdeRespuesta(res.catalog);
        if (!res.state.isAdmin) {
          for (const bid of Object.keys(res.state.ownedBooks || {})) {
            await EZ.Descargas.limpiarDemoTrasCompra(bid);
          }
        }
        actualizarBadgesNavegacion();
        mostrarToast(`Sesión iniciada como ${res.state.user.username}.`);
        abrirModalCuenta();
        renderizarCatalogo();
      } catch (err) {
        mostrarAvisoCuenta(err.message || "Token inválido.", "danger");
      }
    };

    $("btnSyncAccountNow").onclick = async () => {
      try {
        const data = await EZ.Cuenta.sincronizarCuenta();
        if (!data) {
          const cuenta = EZ.Cuenta.obtenerEstado();
          mostrarAvisoCuenta(
            cuenta && !cuenta.autenticado
              ? "No hay sesión activa en este dispositivo."
              : "No se pudo sincronizar con el servidor (revisa tu conexión o inicia sesión de nuevo).",
            "danger"
          );
          return;
        }
        if (data.config) configCatalogo = { ...configCatalogo, ...data.config };
        if (data.catalog) actualizarCatalogoDesdeRespuesta(data.catalog);
        const cuentaActual = EZ.Cuenta.obtenerEstado();
        for (const bid of Object.keys((cuentaActual && cuentaActual.ownedBooks) || {})) {
          await EZ.Descargas.limpiarDemoTrasCompra(bid);
        }
        actualizarBadgesNavegacion();
        mostrarToast("Cuenta y catálogo sincronizados con Render.");
        abrirModalCuenta();
        renderizarCatalogo();
      } catch (err) {
        if (err && err.sessionExpiredHandled) return;
        mostrarAvisoCuenta(err.message || "No se pudo sincronizar.", "danger");
      }
    };

    $("btnLogoutAccount").onclick = async () => {
      await EZ.Cuenta.cerrarSesion();
      mostrarToast("Sesión cerrada en este dispositivo.");
      $("accountModal").classList.add("hidden");
      if (vistaActual === "admin") cambiarVista("explorar");
      renderizarCatalogo();
    };

    $("btnConnectDrive").onclick = async () => {
      try {
        mostrarToast("Abriendo autorización de Google Drive…");
        await EZ.Nube.conectarOAuth();
        mostrarToast("¡Google Drive conectado correctamente!");
        renderizarVistaNube();
      } catch (err) {
        mostrarToast(err.message || "No se pudo conectar Google Drive.");
      }
    };
    $("btnApplyDriveManual").onclick = async () => {
      try {
        await EZ.Nube.aplicarPayloadB64($("inputDriveManualCode").value);
        $("inputDriveManualCode").value = "";
        mostrarToast("Google Drive vinculado con código manual.");
        renderizarVistaNube();
      } catch (err) {
        mostrarToast(err.message || "Código inválido.");
      }
    };
    $("btnDisconnectDrive").onclick = async () => {
      await EZ.Nube.desconectar();
      mostrarToast("Google Drive desconectado.");
      renderizarVistaNube();
    };
    $("btnSyncAllDrive").onclick = async () => {
      let okCount = 0;
      for (const b of catalogo) {
        try {
          const sv = EZ.LectorMotor.cargarGuardadosLibro(b.bookId, "inicio");
          await EZ.Nube.subirGuardadoLibro(b.driveSaveName || b.titulo, sv);
          okCount++;
        } catch {}
      }
      mostrarToast(`Sincronización completa: ${okCount} archivo(s) actualizados en Drive.`);
      renderizarVistaNube();
    };
    $("chkCloudAutoSync").onchange = (e) => EZ.TemasBiblioteca.guardar({ cloudAutoSync: e.target.checked });
    if ($("cloudSaveSearchInput")) {
      $("cloudSaveSearchInput").oninput = (e) => {
        busquedaNubeGuardados = e.target.value || "";
        renderizarVistaNube();
      };
    }
    if ($("storageSearchInput")) {
      $("storageSearchInput").oninput = (e) => {
        busquedaAlmacenamiento = e.target.value || "";
        renderizarVistaNube();
      };
    }
    $("inputImportJsonSave").onchange = async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      try {
        const obj = JSON.parse(await file.text());
        if (!obj || !obj.bookId || !obj.cuadernos) throw new Error("El archivo no es un respaldo válido de ELAPSZERO.");
        guardarRespaldoImportadoLibro(obj.bookId, obj);
        mostrarToast(`Partidas importadas correctamente para "${obj.bookId}".`);
        renderizarVistaNube();
      } catch (err) {
        mostrarToast(err.message || "No se pudo importar el archivo .json.");
      }
      e.target.value = "";
    };

    document.querySelectorAll("[data-set-theme]").forEach((btn) => {
      btn.onclick = () => {
        EZ.TemasBiblioteca.guardar({ theme: btn.getAttribute("data-set-theme") });
        renderizarVistaAjustes();
      };
    });
    document.querySelectorAll("[data-set-scale]").forEach((btn) => {
      btn.onclick = () => {
        EZ.TemasBiblioteca.guardar({ scale: btn.getAttribute("data-set-scale") });
        renderizarVistaAjustes();
      };
    });
    $("selLibFont").onchange = (e) => EZ.TemasBiblioteca.guardar({ font: e.target.value });
    $("chkLibAnim").onchange = (e) => EZ.TemasBiblioteca.guardar({ animations: e.target.checked });
    $("btnResetLibAppearance").onclick = () => {
      EZ.TemasBiblioteca.restaurar();
      renderizarVistaAjustes();
      mostrarToast("Apariencia de la Biblioteca restaurada a los valores predeterminados.");
    };

    const bindRng = (id, valId, key) => {
      $(id).oninput = (e) => {
        const v = Number(e.target.value);
        $(valId).textContent = `${v}%`;
        EZ.TemasBiblioteca.guardar({ [key]: v / 100 });
      };
    };
    bindRng("rngAudioMaster", "valAudioMaster", "audioMaster");
    bindRng("rngAudioMusic", "valAudioMusic", "audioMusic");
    bindRng("rngAudioAmb", "valAudioAmb", "audioAmbience");
    bindRng("rngAudioSfx", "valAudioSfx", "audioSfx");

    $("btnCheckUpdates").onclick = () => comprobarActualizacionApp(true);
    if ($("btnOpenCategories")) {
      $("btnOpenCategories").onclick = () => {
        busquedaCategorias = "";
        if ($("categorySearchInput")) $("categorySearchInput").value = "";
        renderizarModalCategorias();
        $("categoriesModal").classList.remove("hidden");
      };
    }
    if ($("btnCloseCategoriesModal")) {
      $("btnCloseCategoriesModal").onclick = () => $("categoriesModal").classList.add("hidden");
    }
    if ($("categorySearchInput")) {
      $("categorySearchInput").oninput = (e) => {
        busquedaCategorias = e.target.value || "";
        renderizarModalCategorias();
      };
    }
    if ($("btnOpenAuthors")) {
      $("btnOpenAuthors").onclick = () => {
        busquedaAutores = "";
        if ($("authorSearchInput")) $("authorSearchInput").value = "";
        renderizarModalAutores();
        $("authorsModal").classList.remove("hidden");
      };
    }
    if ($("btnCloseAuthorsModal")) {
      $("btnCloseAuthorsModal").onclick = () => $("authorsModal").classList.add("hidden");
    }
    if ($("authorSearchInput")) {
      $("authorSearchInput").oninput = (e) => {
        busquedaAutores = e.target.value || "";
        renderizarModalAutores();
      };
    }
    if ($("btnClearTaxonomyFilter")) {
      $("btnClearTaxonomyFilter").onclick = () => {
        categoriaActiva = "";
        autorActivo = "";
        renderizarCatalogo();
      };
    }

    if ($("btnDismissUpdateBanner")) {
      $("btnDismissUpdateBanner").onclick = () => {
        updateBannerOmitido = true;
        $("updateBanner").classList.add("hidden");
      };
    }

    $("btnInstallUpdateNow").onclick = async () => {
      mostrarToast("Iniciando descarga de actualización…");
      const r = await EZ.Actualizador.instalarActualizacion();
      if (r && !r.ok) mostrarToast(r.error || r.message || "No se pudo iniciar la actualización.");
    };

    if ($("btnInstallMandatoryUpdate")) {
      $("btnInstallMandatoryUpdate").onclick = async () => {
        const btn = $("btnInstallMandatoryUpdate");
        const pWrap = $("mandatoryUpdateProgressWrap");
        const pFill = $("mandatoryUpdateProgressFill");
        const pText = $("mandatoryUpdateProgressText");
        btn.disabled = true;
        btn.textContent = "Actualizando…";
        if (pWrap) pWrap.classList.remove("hidden");
        try {
          const r = await EZ.Actualizador.instalarActualizacion((pct, msg) => {
            if (pFill) pFill.style.width = `${pct}%`;
            if (pText) pText.textContent = msg || "";
          });
          if (r && !r.ok) {
            btn.disabled = false;
            btn.textContent = "Reintentar actualización";
            if (pText) pText.textContent = r.error || r.message || "Error al actualizar.";
          }
        } catch (err) {
          btn.disabled = false;
          btn.textContent = "Reintentar actualización";
          if (pText) pText.textContent = err.message || "Error al actualizar.";
        }
      };
    }

    if ($("btnAdminPreviewBook")) {
      $("btnAdminPreviewBook").onclick = () => {
        const draftForm = {
          bookId: $("admBookId").value.trim() || "preview-borrador",
          titulo: $("admTitulo").value.trim() || "Sin título (Borrador)",
          subtitulo: $("admSubtitulo").value.trim(),
          autor: $("admAutor").value.trim() || "ELAPSZERO",
          genero: $("admGenero").value.trim() || "Ficción Interactiva",
          tags: $("admTags") ? $("admTags").value.split(",").map((t) => t.trim()).filter(Boolean) : [],
          precioUsd: $("admPrecio").value.trim() || "2.99",
          version: $("admVersion").value.trim() || "1.0",
          itchGameId: $("admItchGameId").value.trim(),
          itchUrl: $("admItchUrl").value.trim() || "https://elapszero.itch.io/",
          portadaUrl: $("admPortadaUrl").value.trim(),
          portadaTema: $("admPortadaTema").value,
          driveSaveName: $("admDriveSaveName").value.trim(),
          githubRepo: $("admGithubRepo").value.trim(),
          releaseTag: $("admReleaseTag").value.trim() || "latest",
          demoAssetName: $("admDemoAsset").value.trim() || "demo.zip",
          fullAssetName: $("admFullAsset").value.trim() || "libro_completo.zip",
          audioAssetName: $("admAudioAsset") ? ($("admAudioAsset").value.trim() || "audio.zip") : "audio.zip",
          descripcionCorta: $("admDescCorta").value.trim(),
          sinopsis: $("admSinopsis").value.trim(),
          tieneDemo: $("admTieneDemo").checked,
          destacado: $("admDestacado").checked,
          activo: $("admActivo").checked,
        };
        const previewBook = normalizarLibro(aFormatoBackend(draftForm));
        abrirModalLibro(previewBook, { esPreviewAdmin: true });
      };
    }

    if ($("btnSaveAdminCatalogSettings")) {
      $("btnSaveAdminCatalogSettings").onclick = async () => {
        try {
          const enabled = Boolean($("chkAdminRankingsEnabled") && $("chkAdminRankingsEnabled").checked);
          const out = await EZ.Admin.guardarConfigGlobal({ rankingsEnabled: enabled });
          if (out.config) configCatalogo = { ...configCatalogo, ...out.config };
          mostrarToast(enabled ? "Vitrina «Más leídos» y rankings activados en el catálogo." : "Rankings ocultos en el catálogo público.");
          renderizarCatalogo();
        } catch (err) {
          mostrarToast(err.message || "No se pudo guardar la configuración.");
        }
      };
    }

    if ($("btnAdminFetchItchTags")) {
      $("btnAdminFetchItchTags").onclick = async () => {
        const url = $("admItchUrl").value.trim();
        if (!url) {
          mostrarToast("Primero pega la URL del libro en itch.io.");
          return;
        }
        const btn = $("btnAdminFetchItchTags");
        btn.disabled = true;
        btn.textContent = "Importando…";
        try {
          const res = await EZ.Admin.importarEtiquetasItch(url);
          if (res.tags && res.tags.length && $("admTags")) {
            $("admTags").value = res.tags.join(", ");
          }
          mostrarToast(res.message || "Etiquetas importadas.");
        } catch (err) {
          mostrarToast(err.message || "No se pudieron importar las etiquetas.");
        } finally {
          btn.disabled = false;
          btn.textContent = "Importar de itch.io";
        }
      };
    }

    $("btnAdminNewBook").onclick = limpiarFormularioAdmin;
    $("adminBookForm").onsubmit = async (e) => {
      e.preventDefault();
      const formObj = {
        bookId: $("admBookId").value.trim(),
        titulo: $("admTitulo").value.trim(),
        subtitulo: $("admSubtitulo").value.trim(),
        autor: $("admAutor").value.trim() || "ELAPSZERO",
        genero: $("admGenero").value.trim(),
        tags: $("admTags") ? $("admTags").value.trim() : "",
        precioUsd: $("admPrecio").value.trim() || "2.99",
        version: $("admVersion").value.trim() || "1.0",
        itchGameId: $("admItchGameId").value.trim(),
        itchUrl: $("admItchUrl").value.trim(),
        portadaUrl: $("admPortadaUrl").value.trim(),
        portadaTema: $("admPortadaTema").value,
        driveSaveName: $("admDriveSaveName").value.trim(),
        githubRepo: $("admGithubRepo").value.trim(),
        releaseTag: $("admReleaseTag").value.trim() || "latest",
        demoAssetName: $("admDemoAsset").value.trim() || "demo.zip",
        fullAssetName: $("admFullAsset").value.trim() || "libro_completo.zip",
        audioAssetName: $("admAudioAsset") ? ($("admAudioAsset").value.trim() || "audio.zip") : "audio.zip",
        descripcionCorta: $("admDescCorta").value.trim(),
        sinopsis: $("admSinopsis").value.trim(),
        tieneDemo: $("admTieneDemo").checked,
        destacado: $("admDestacado").checked,
        activo: $("admActivo").checked,
      };
      try {
        const res = await EZ.Admin.guardarLibro(aFormatoBackend(formObj));
        if (res.catalog) actualizarCatalogoDesdeRespuesta(res.catalog);
        mostrarToast(`Libro "${formObj.titulo}" guardado en Firestore.`);
        renderizarVistaAdmin();
        renderizarCatalogo();
      } catch (err) {
        mostrarToast(err.message || "No se pudo guardar el libro.");
      }
    };
  }

  async function iniciar() {
    EZ.TemasBiblioteca.cargar();
    EZ.LectorMotor.inicializarEventosLector();
    enlazarEventos();

    await cargarCatalogoCacheLocal();
    await EZ.Cuenta.inicializar();
    await EZ.Nube.inicializar();
    await EZ.Descargas.inicializar();
    if (window.ELAPSZERO_UPDATER && typeof window.ELAPSZERO_UPDATER.getOtaMeta === "function") {
      try {
        const om = await window.ELAPSZERO_UPDATER.getOtaMeta();
        if (om && om.ok && om.meta && om.meta.version && EZ.OtaWeb) {
          localStorage.setItem(EZ.OtaWeb.OTA_META_KEY, JSON.stringify(om.meta));
        }
      } catch {}
    }
    renderizarCatalogo();
    await cargarCatalogoRemoto();

    if (EZ.Cuenta.obtenerEstado().autenticado && navigator.onLine !== false) {
      try {
        const synced = await EZ.Cuenta.sincronizarCuenta();
        if (synced && synced.config) configCatalogo = { ...configCatalogo, ...synced.config };
        if (synced && synced.catalog) actualizarCatalogoDesdeRespuesta(synced.catalog);
      } catch (err) {
        if (err && err.sessionExpiredHandled) {
          // Ya se cerró la sesión automáticamente y se mostró el modal de aviso
        } else if (err && err.message) {
          mostrarToast(err.message, 5000);
        }
      }
    }
    actualizarBadgesNavegacion();

    if (!EZ.Cuenta.obtenerEstado().isAdmin) {
      for (const bid of Object.keys(EZ.Cuenta.obtenerEstado().ownedBooks || {})) {
        await EZ.Descargas.limpiarDemoTrasCompra(bid);
      }
    }

    renderizarCatalogo();
    comprobarActualizacionApp(false);

    if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
      navigator.serviceWorker.register("sw.js").catch(() => {});
    }
  }

  EZ.App = {
    obtenerCatalogoActual,
    cambiarVista,
    refrescarUI: () => {
      renderizarCatalogo();
      if (libroModalActual && !$("bookDetailModal").classList.contains("hidden")) {
        renderizarModalLibro();
      }
      if (vistaActual === "nube") renderizarVistaNube();
    },
  };

  window.addEventListener("elapszero:session-expired", (ev) => {
    const detail = (ev && ev.detail) || {};
    const msg =
      detail.message ||
      "Tu sesión expiró y se cerró automáticamente porque tienes más de 2 dispositivos activos al mismo tiempo.";

    // Cerrar modales previos y refrescar la app en modo invitado sin recargar ni reabrir nada
    if ($("accountModal")) $("accountModal").classList.add("hidden");
    if ($("bookDetailModal")) $("bookDetailModal").classList.add("hidden");
    if (vistaActual === "admin") cambiarVista("explorar");
    actualizarBadgesNavegacion();
    renderizarCatalogo();

    if ($("sessionExpiredMsg")) $("sessionExpiredMsg").textContent = msg;
    if ($("sessionExpiredModal")) $("sessionExpiredModal").classList.remove("hidden");
  });

  if (typeof document !== "undefined") {
    document.addEventListener("DOMContentLoaded", () => {
      if ($("btnSessionContinueGuest")) {
        $("btnSessionContinueGuest").onclick = () => {
          $("sessionExpiredModal").classList.add("hidden");
          mostrarToast("Continuando sin iniciar sesión.");
        };
      }
      if ($("btnSessionRelogin")) {
        $("btnSessionRelogin").onclick = () => {
          $("sessionExpiredModal").classList.add("hidden");
          abrirModalCuenta();
        };
      }
    });
  }

  window.addEventListener("online", async () => {
    try {
      await cargarCatalogoRemoto();
      if (EZ.Cuenta.obtenerEstado().autenticado) {
        const synced = await EZ.Cuenta.sincronizarCuenta();
        if (synced && synced.config) configCatalogo = { ...configCatalogo, ...synced.config };
        if (synced && synced.catalog) actualizarCatalogoDesdeRespuesta(synced.catalog);
      }
      renderizarCatalogo();
    } catch (err) {
      if (err && err.sessionExpiredHandled) return;
    }
  });

  document.addEventListener("DOMContentLoaded", iniciar);
})();
