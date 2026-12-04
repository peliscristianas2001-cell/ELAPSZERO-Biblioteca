// -*- coding: utf-8 -*-
// Motor Lector de Libros ELAPSZERO v2.1
// - Soporta libros completos nativos (format: "elapszero-book-app-v2", ej. La Última Entrega)
//   en un contenedor <iframe srcdoc> con CSS y JS inyectados directamente (sin bloqueos blob:
//   en file://, http://127.0.0.1, Electron ni Android WebView).
// - Preserva el diseño clásico manuscrito, fuentes, audios .mp3 offline, descifrado AES-256-GCM
//   en RAM y puente con Google Drive de la Biblioteca.
// - Mantiene compatibilidad con libros simples (format: "elapszero-book-pkg-v1").

(() => {
  const EZ = (window.ELAPSZERO = window.ELAPSZERO || {});

  let activeBook = null;
  let activeKind = "demo";
  let storyData = null;
  let saveState = null;
  let readerTabActual = "tema";
  let readerAnimCancel = null;
  let previewAnimCancel = null;
  const audioCanales = { musica: null, ambiente: null, efectos: null, ui: null };
  const audioBlobUrls = new Map();
  let iframeBlobUrls = [];
  let activeIframe = null;

  function $(id) {
    return document.getElementById(id);
  }

  function escapar(s) {
    return String(s || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  function escaparCierreTag(texto, tagName) {
    const re = new RegExp(`</(${tagName})`, "gi");
    return String(texto || "").replace(re, "<\\/$1");
  }

  function limpiarIframeActivo() {
    if (activeIframe) {
      try { activeIframe.remove(); } catch {}
      activeIframe = null;
    }
    for (const url of iframeBlobUrls) {
      try { URL.revokeObjectURL(url); } catch {}
    }
    iframeBlobUrls = [];
    try { delete window.ELAPSZERO_BOOK_HOST; } catch { window.ELAPSZERO_BOOK_HOST = null; }
    const shell = document.querySelector("#lectorOverlay .reader-shell");
    if (shell) shell.classList.remove("hidden");
  }

  function detenerAudios() {
    for (const k of Object.keys(audioCanales)) {
      if (audioCanales[k]) {
        try {
          audioCanales[k].pause();
          audioCanales[k].src = "";
        } catch {}
        audioCanales[k] = null;
      }
    }
    for (const url of audioBlobUrls.values()) {
      try { URL.revokeObjectURL(url); } catch {}
    }
    audioBlobUrls.clear();
  }

  async function reproducirMp3(canal, archivoMp3, loop = false) {
    if (!archivoMp3 || !activeBook) return;
    const clean = String(archivoMp3).replace(/^\/+/, "");
    const rel = clean.startsWith("audio/") ? clean : `audio/${clean}`;
    if (!rel.toLowerCase().endsWith(".mp3")) return;

    const gPrefs = EZ.TemasBiblioteca.obtener();
    const volMaster = Number(gPrefs.audioMaster ?? 0.85);
    const volCanal =
      canal === "musica"
        ? Number(gPrefs.audioMusic ?? 0.65)
        : canal === "ambiente"
        ? Number(gPrefs.audioAmbience ?? 0.70)
        : Number(gPrefs.audioSfx ?? 0.85);
    const volFinal = Math.max(0, Math.min(1, volMaster * volCanal));

    let blobUrl = audioBlobUrls.get(rel);
    if (!blobUrl) {
      const b64 = await EZ.Descargas.leerArchivoPaquete(activeBook.bookId, activeKind, rel, true);
      if (!b64) return;
      if (location.protocol === "file:") {
        blobUrl = `data:audio/mpeg;base64,${b64}`;
      } else {
        const bytes = EZ.MiniUnzip.base64ToBytes(b64);
        blobUrl = URL.createObjectURL(new Blob([bytes], { type: "audio/mpeg" }));
      }
      audioBlobUrls.set(rel, blobUrl);
    }

    if (audioCanales[canal]) {
      try { audioCanales[canal].pause(); } catch {}
    }
    const el = new Audio(blobUrl);
    el.loop = Boolean(loop);
    el.volume = volFinal;
    audioCanales[canal] = el;
    el.play().catch(() => {});
  }

  // ==================== APERTURA DE LIBROS COMPLETOS (elapszero-book-app-v2) ====================
  async function abrirLibroAppV2(bookMeta, kind, manifest) {
    limpiarIframeActivo();
    detenerAudios();

    const htmlRaw = await EZ.Descargas.leerArchivoPaquete(bookMeta.bookId, kind, manifest.html || "index.html", false);
    if (!htmlRaw) {
      throw new Error("El paquete del libro está incompleto (falta index.html). Vuelve a descargarlo.");
    }

    // Quitar etiquetas <link rel="stylesheet"> y <script src="..."> locales para inyectar CSS y JS en línea
    let htmlDoc = htmlRaw
      .replace(/<link[^>]+rel=["']stylesheet["'][^>]*>/gi, "")
      .replace(/<link[^>]+rel=["']icon["'][^>]*>/gi, "")
      .replace(/<script\b[^>]*\bsrc=["'][^"']+["'][^>]*><\/script>/gi, "");

    const styleBlocks = [];
    for (const cssRel of manifest.css || ["styles.css"]) {
      const cssTxt = await EZ.Descargas.leerArchivoPaquete(bookMeta.bookId, kind, cssRel, false);
      if (!cssTxt) continue;
      styleBlocks.push(`<style data-src="${escapar(cssRel)}">\n${escaparCierreTag(cssTxt, "style")}\n</style>`);
    }

    const scriptBlocks = [];
    for (const jsRel of manifest.scripts || []) {
      const jsTxt = await EZ.Descargas.leerArchivoPaquete(bookMeta.bookId, kind, jsRel, false);
      if (!jsTxt) continue;
      scriptBlocks.push(`<script data-src="${escapar(jsRel)}">\n${escaparCierreTag(jsTxt, "script")}\n</script>`);
    }

    const cssInyectado = styleBlocks.join("\n");
    const jsInyectado = scriptBlocks.join("\n");

    // Usar callback en .replace para que caracteres como $$, $& o $' en los scripts nunca se corrompan
    if (/<\/head>/i.test(htmlDoc)) {
      htmlDoc = htmlDoc.replace(/<\/head>/i, () => `${cssInyectado}\n</head>`);
    } else {
      htmlDoc = `${cssInyectado}\n${htmlDoc}`;
    }

    if (/<\/body>/i.test(htmlDoc)) {
      htmlDoc = htmlDoc.replace(/<\/body>/i, () => `${jsInyectado}\n</body>`);
    } else {
      htmlDoc = `${htmlDoc}\n${jsInyectado}`;
    }

    const assetCache = new Map();

    // Puente oficial que consume www/engine/biblioteca_bridge.js dentro del libro
    window.ELAPSZERO_BOOK_HOST = {
      bookId: bookMeta.bookId,
      kind,
      driveSaveName: bookMeta.driveSaveName || manifest.driveSaveName || bookMeta.titulo,
      getContentKey: () => EZ.Descargas.obtenerClaveContenido(bookMeta.bookId) || "",
      resolveAssetUrl: async (relPath) => {
        const clean = String(relPath || "").replace(/\\/g, "/").replace(/^\/+/, "");
        if (!clean) return "";
        if (assetCache.has(clean)) return assetCache.get(clean);
        const b64 = await EZ.Descargas.leerArchivoPaquete(bookMeta.bookId, kind, clean, true);
        if (!b64) {
          assetCache.set(clean, "");
          return "";
        }
        const mime = clean.toLowerCase().endsWith(".mp3") ? "audio/mpeg" : "application/octet-stream";
        if (location.protocol === "file:") {
          const dataUrl = `data:${mime};base64,${b64}`;
          assetCache.set(clean, dataUrl);
          return dataUrl;
        }
        const url = URL.createObjectURL(new Blob([EZ.MiniUnzip.base64ToBytes(b64)], { type: mime }));
        iframeBlobUrls.push(url);
        assetCache.set(clean, url);
        return url;
      },
      audio: {
        getStatus: () => {
          const inst = EZ.Descargas.obtenerEstadoInstalacion(bookMeta.bookId);
          return {
            hasAudioAvailable: Boolean(bookMeta.hasAudio),
            audioSizeBytes: Number(bookMeta.audioSizeBytes || 0),
            isAudioInstalled: Boolean(inst && inst.audio),
            installedSizeBytes: Number((inst && inst.audio && inst.audio.sizeBytes) || 0),
          };
        },
        downloadAudio: async (onProgress) => {
          await EZ.Descargas.descargarPaquete(bookMeta.bookId, "audio", onProgress);
          assetCache.clear();
          if (EZ.App && typeof EZ.App.refrescarUI === "function") EZ.App.refrescarUI();
          const inst = EZ.Descargas.obtenerEstadoInstalacion(bookMeta.bookId);
          return {
            ok: true,
            isAudioInstalled: Boolean(inst && inst.audio),
            installedSizeBytes: Number((inst && inst.audio && inst.audio.sizeBytes) || 0),
          };
        },
      },
      cloud: {
        isConnected: () => Boolean(EZ.Nube && EZ.Nube.obtenerEstado().conectado),
        getEmail: () => (EZ.Nube && EZ.Nube.obtenerEstado().email) || "",
        getLastSync: () => (EZ.Nube && EZ.Nube.obtenerEstado().ultimaSync) || "",
        isAutoSyncEnabled: () => Boolean(EZ.TemasBiblioteca && EZ.TemasBiblioteca.obtener().cloudAutoSync),
        uploadSave: (saveName, payload) => EZ.Nube.subirGuardadoLibro(saveName, payload),
        downloadSave: (saveName) => EZ.Nube.descargarGuardadoLibro(saveName),
      },
      closeBook: () => {
        cerrarLector();
      },
    };

    const overlay = $("lectorOverlay");
    const shell = overlay.querySelector(".reader-shell");
    if (shell) shell.classList.add("hidden");

    const frame = document.createElement("iframe");
    frame.id = "lectorAppFrame";
    frame.title = bookMeta.titulo || "Lector ELAPSZERO";
    frame.style.cssText = "position:fixed;inset:0;width:100%;height:100%;border:0;background:#0e0c09;z-index:100;";
    frame.setAttribute("allow", "autoplay; clipboard-write");
    frame.srcdoc = htmlDoc;

    overlay.appendChild(frame);
    activeIframe = frame;
    overlay.classList.remove("hidden");
    document.body.style.overflow = "hidden";
  }

  // ==================== 4 CUADERNOS (COMPATIBILIDAD LIBROS PKG v1) ====================
  function claveGuardadoLocal(bookId) {
    return `elapszero_saves_${bookId}_v1`;
  }

  function crearCuadernoVacio(num, inicioSceneId) {
    return {
      slot: num,
      vacio: true,
      escenaId: inicioSceneId || "inicio",
      capitulo: "Prólogo",
      ubicacion: "Inicio",
      inventario: [],
      pistas: [],
      elegidas: [],
      historial: [],
      actualizadoEn: null,
    };
  }

  function cargarGuardadosLibro(bookId, inicioSceneId) {
    if (bookId === "la-ultima-entrega") {
      try {
        const cuadernos = {};
        let alguno = false;
        for (let i = 1; i <= 4; i++) {
          const raw = localStorage.getItem(`lue_3_3_cuaderno_${i}`);
          const parsed = raw ? JSON.parse(raw) : null;
          if (parsed && parsed.timeline && parsed.timeline.length) {
            cuadernos[String(i)] = { ...parsed, vacio: false };
            alguno = true;
          } else {
            cuadernos[String(i)] = { vacio: true };
          }
        }
        if (alguno) {
          const finRaw = localStorage.getItem("lue_3_2_finales");
          const slotSel = Number(localStorage.getItem("lue_3_3_slot_seleccionado") || 1);
          return {
            formato: "elapszero_respaldo_completo_v1",
            bookId,
            slotSeleccionado: slotSel,
            finalesDescubiertos: finRaw ? JSON.parse(finRaw) : {},
            cuadernos,
          };
        }
      } catch {}
    }

    try {
      const raw = localStorage.getItem(claveGuardadoLocal(bookId));
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.cuadernos) return parsed;
      }
    } catch {}
    return {
      formato: "elapszero_respaldo_completo_v1",
      bookId,
      cuadernoActivo: 1,
      finales: [],
      cuadernos: {
        1: crearCuadernoVacio(1, inicioSceneId),
        2: crearCuadernoVacio(2, inicioSceneId),
        3: crearCuadernoVacio(3, inicioSceneId),
        4: crearCuadernoVacio(4, inicioSceneId),
      },
    };
  }

  function guardarProgresoLocal(sincronizarNube = true) {
    if (!activeBook || !saveState) return;
    try {
      localStorage.setItem(claveGuardadoLocal(activeBook.bookId), JSON.stringify(saveState));
    } catch {}
    const gPrefs = EZ.TemasBiblioteca.obtener();
    if (sincronizarNube && gPrefs.cloudAutoSync && EZ.Nube.obtenerEstado().conectado) {
      EZ.Nube.subirGuardadoLibro(activeBook.driveSaveName || activeBook.titulo, saveState).catch(() => {});
    }
  }

  function obtenerCuadernoActual() {
    const idx = saveState.cuadernoActivo || 1;
    if (!saveState.cuadernos[idx]) {
      saveState.cuadernos[idx] = crearCuadernoVacio(idx, storyData.inicio);
    }
    return saveState.cuadernos[idx];
  }

  async function descifrarStoryEnc(encObj, keyB64) {
    const cleanKey = String(keyB64 || "").trim();
    if (!cleanKey) {
      throw new Error("Falta la clave de descifrado de este libro. Verifica tu compra en la Biblioteca para recuperarla.");
    }
    const keyBytes = EZ.MiniUnzip.base64ToBytes(cleanKey);
    const ivBytes = EZ.MiniUnzip.base64ToBytes(encObj.iv);
    const cipherBytes = EZ.MiniUnzip.base64ToBytes(encObj.data);
    const cryptoKey = await crypto.subtle.importKey("raw", keyBytes, { name: "AES-GCM" }, false, ["decrypt"]);
    const plainBuf = await crypto.subtle.decrypt({ name: "AES-GCM", iv: ivBytes }, cryptoKey, cipherBytes);
    return JSON.parse(new TextDecoder("utf-8").decode(plainBuf));
  }

  // ==================== APERTURA PRINCIPAL ====================
  async function abrirLibro(bookMeta, kind) {
    activeBook = bookMeta;
    activeKind = kind === "full" ? "full" : "demo";

    const manifestTxt = await EZ.Descargas.leerArchivoPaquete(bookMeta.bookId, activeKind, "book.manifest.json", false);
    const manifest = manifestTxt ? JSON.parse(manifestTxt) : null;

    if (EZ.Cuenta && typeof EZ.Cuenta.registrarLectura === "function") {
      EZ.Cuenta.registrarLectura(bookMeta.bookId);
    }

    if (manifest && manifest.format === "elapszero-book-app-v2") {
      await abrirLibroAppV2(bookMeta, activeKind, manifest);
      return;
    }

    limpiarIframeActivo();
    EZ.TemasLector.cargar();

    let rawStory = null;
    if (manifest && manifest.encrypted) {
      const encTxt = await EZ.Descargas.leerArchivoPaquete(bookMeta.bookId, activeKind, "story.enc.json", false);
      if (!encTxt) throw new Error("El archivo cifrado del libro está dañado o incompleto.");
      const key = EZ.Descargas.obtenerClaveContenido(bookMeta.bookId);
      rawStory = await descifrarStoryEnc(JSON.parse(encTxt), key);
    } else {
      const plainTxt = await EZ.Descargas.leerArchivoPaquete(bookMeta.bookId, activeKind, "story.json", false);
      if (plainTxt) rawStory = JSON.parse(plainTxt);
    }

    if (!rawStory || !rawStory.escenas) {
      throw new Error("No se encontró el contenido del libro instalado.");
    }

    storyData = rawStory;
    saveState = cargarGuardadosLibro(bookMeta.bookId, storyData.inicio);

    if (EZ.Nube.obtenerEstado().conectado && navigator.onLine !== false) {
      try {
        const remoto = await EZ.Nube.descargarGuardadoLibro(bookMeta.driveSaveName || bookMeta.titulo);
        if (remoto && remoto.cuadernos) {
          saveState = { ...saveState, ...remoto };
          localStorage.setItem(claveGuardadoLocal(bookMeta.bookId), JSON.stringify(saveState));
        }
      } catch {}
    }

    $("lectorBrandTitle").textContent = bookMeta.titulo || storyData.titulo;
    $("lectorModeBadge").textContent = activeKind === "demo" ? "DEMO" : "EDICIÓN COMPLETA";
    $("lectorCoverKicker").textContent = `${bookMeta.autor || "ELAPSZERO"} · ${activeKind === "demo" ? "Edición Demo" : `Edición ${bookMeta.version || "1.0"}`}`;
    $("lectorCoverTitle").textContent = bookMeta.titulo || storyData.titulo;
    $("lectorCoverSub").textContent = bookMeta.subtitulo || storyData.subtitulo || bookMeta.descripcionCorta || "";

    $("lectorOverlay").classList.remove("hidden");
    EZ.TemasLector.aplicar();
    document.body.style.overflow = "hidden";
    mostrarPortadaLibro();
  }

  function mostrarPortadaLibro() {
    $("lectorCoverScreen").classList.remove("hidden");
    $("lectorWorkspace").classList.add("hidden");
    const cuad = obtenerCuadernoActual();
    $("lectorSlotBadge").textContent = `Cuaderno ${saveState.cuadernoActivo}`;
    $("btnLectorContinuar").textContent = cuad.vacio
      ? "Comenzar lectura"
      : `Continuar (Cuaderno ${saveState.cuadernoActivo})`;
  }

  function mostrarLectura() {
    $("lectorCoverScreen").classList.add("hidden");
    $("lectorWorkspace").classList.remove("hidden");
    const cuad = obtenerCuadernoActual();
    renderizarEscena(cuad.escenaId || storyData.inicio);
  }

  const ANIMACIONES_TEXTO_V15 = {
    maquina_escribir: { nombre: "Máquina de escribir", desc: "El texto aparece letra por letra con cursor parpadeante" },
    palabra_a_palabra: { nombre: "Palabra por palabra", desc: "Cada palabra se revela con un fundido continuo y fluido" },
    cascada_parrafos: { nombre: "Párrafo a párrafo", desc: "Cada párrafo y diálogo asciende completo uno detrás del otro" },
    desvanecer: { nombre: "Desvanecido completo", desc: "Toda la página escrita aparece a la vez con fundido sereno" },
    tinta: { nombre: "Tinta sobre papel", desc: "El texto completo se enfoca desde un desenfoque suave" },
    cortina_lectura: { nombre: "Cortina de lectura", desc: "Cada bloque se descubre con un barrido de izquierda a derecha" },
    pasar_pagina: { nombre: "Pasar página 3D", desc: "La hoja completa gira en perspectiva desde el lomo" },
    susurro_flotante: { nombre: "Susurro flotante", desc: "Las palabras ascienden suavemente hasta asentarse en la línea" },
    zoom_suave: { nombre: "Apertura cinematográfica", desc: "La escena completa emerge sutilmente desde el fondo" },
    ninguna: { nombre: "Sin animación", desc: "Aparición instantánea sin efectos" },
  };

  function registrarAnimacionesLector() {
    if (EZ.TemasLector) {
      EZ.TemasLector.ANIMACIONES = { ...ANIMACIONES_TEXTO_V15 };
    }
  }

  function ejecutarAnimacionTextoEnContenedor(stageEl, containerEl, bloques, animTipo, velocidad, onComplete) {
    const timers = [];
    let finished = false;
    const clearAll = () => {
      timers.forEach((t) => clearTimeout(t));
      timers.length = 0;
    };

    const finishNow = () => {
      if (finished) return;
      finished = true;
      clearAll();
      containerEl.innerHTML = "";
      for (const blk of bloques) {
        const el = document.createElement(blk.tag || "p");
        if (blk.className) el.className = blk.className;
        el.textContent = blk.text;
        containerEl.appendChild(el);
      }
      if (onComplete) onComplete();
    };

    const speedFactor = velocidad === "lento" ? 1.55 : velocidad === "rapido" ? 0.55 : 1;
    const anim = ANIMACIONES_TEXTO_V15[animTipo] ? animTipo : "desvanecer";

    if (stageEl) {
      stageEl.className = stageEl.dataset.baseClass || "reader-reading";
      void stageEl.offsetWidth;
    }

    // Animaciones de bloque completo (NO escriben letra por letra por debajo)
    if (anim === "ninguna" || anim === "desvanecer" || anim === "tinta" || anim === "pasar_pagina" || anim === "zoom_suave") {
      finishNow();
      if (stageEl && anim !== "ninguna") {
        stageEl.classList.add(`anim-${anim}`);
      }
      return finishNow;
    }

    containerEl.innerHTML = "";

    // 1. Máquina de escribir (letra por letra)
    if (anim === "maquina_escribir") {
      const charDelay = Math.max(4, Math.round(14 * speedFactor));
      const chunk = velocidad === "rapido" ? 3 : 2;
      let bIdx = 0;
      const stepBlock = () => {
        if (finished) return;
        if (bIdx >= bloques.length) { finished = true; if (onComplete) onComplete(); return; }
        const blk = bloques[bIdx++];
        const el = document.createElement(blk.tag || "p");
        if (blk.className) el.className = blk.className;
        el.classList.add("r-type-cursor");
        containerEl.appendChild(el);
        let cIdx = 0;
        const stepChar = () => {
          if (finished) return;
          cIdx += chunk;
          el.textContent = blk.text.slice(0, cIdx);
          if (cIdx < blk.text.length) {
            timers.push(setTimeout(stepChar, charDelay));
          } else {
            el.classList.remove("r-type-cursor");
            timers.push(setTimeout(stepBlock, Math.round(70 * speedFactor)));
          }
        };
        stepChar();
      };
      stepBlock();
      return finishNow;
    }

    // 2. Palabra por palabra / 8. Susurro flotante
    if (anim === "palabra_a_palabra" || anim === "susurro_flotante") {
      const tokCls = anim === "susurro_flotante" ? "ez-whisper-tok" : "ez-word-tok";
      const allSpans = [];
      for (const blk of bloques) {
        const el = document.createElement(blk.tag || "p");
        if (blk.className) el.className = blk.className;
        const parts = String(blk.text || "").split(/(\s+)/);
        for (const part of parts) {
          if (!part) continue;
          if (/^\s+$/.test(part)) {
            el.appendChild(document.createTextNode(part));
          } else {
            const sp = document.createElement("span");
            sp.className = tokCls;
            sp.textContent = part;
            el.appendChild(sp);
            allSpans.push(sp);
          }
        }
        containerEl.appendChild(el);
      }
      const stepMs = Math.max(14, Math.round((anim === "susurro_flotante" ? 42 : 34) * speedFactor));
      allSpans.forEach((sp, i) => {
        timers.push(setTimeout(() => {
          if (!finished) sp.classList.add("is-vis");
        }, i * stepMs));
      });
      timers.push(setTimeout(() => {
        if (!finished) { finished = true; if (onComplete) onComplete(); }
      }, allSpans.length * stepMs + 120));
      return finishNow;
    }

    // 3. Párrafo a párrafo (cascada) / 6. Cortina de lectura
    if (anim === "cascada_parrafos" || anim === "cortina_lectura") {
      const blkCls = anim === "cortina_lectura" ? "ez-curtain-blk" : "ez-para-cascade";
      const els = bloques.map((blk) => {
        const el = document.createElement(blk.tag || "p");
        el.className = `${blk.className || ""} ${blkCls}`.trim();
        el.textContent = blk.text;
        containerEl.appendChild(el);
        return el;
      });
      const stepMs = Math.max(90, Math.round((anim === "cortina_lectura" ? 280 : 210) * speedFactor));
      els.forEach((el, i) => {
        timers.push(setTimeout(() => {
          if (!finished) el.classList.add("is-vis");
        }, 30 + i * stepMs));
      });
      timers.push(setTimeout(() => {
        if (!finished) { finished = true; if (onComplete) onComplete(); }
      }, 60 + els.length * stepMs));
      return finishNow;
    }

    finishNow();
    return finishNow;
  }

  function renderizarEscena(escenaId) {
    const escena = storyData.escenas[escenaId] || storyData.escenas[storyData.inicio];
    if (!escena) return;
    if (readerAnimCancel) { readerAnimCancel(); readerAnimCancel = null; }

    const cuad = obtenerCuadernoActual();
    cuad.vacio = false;
    cuad.escenaId = escenaId;
    cuad.capitulo = escena.capitulo || cuad.capitulo;
    cuad.ubicacion = escena.ubicacion || cuad.ubicacion;
    cuad.actualizadoEn = new Date().toISOString();

    if (escena.darObjeto && !cuad.inventario.includes(escena.darObjeto)) cuad.inventario.push(escena.darObjeto);
    if (escena.darPista && !cuad.pistas.includes(escena.darPista)) cuad.pistas.push(escena.darPista);
    if (!cuad.historial.length || cuad.historial[cuad.historial.length - 1] !== (escena.titulo || escenaId)) {
      cuad.historial.push(escena.titulo || escenaId);
      if (cuad.historial.length > 20) cuad.historial.shift();
    }

    if (escena.musica) reproducirMp3("musica", escena.musica, true);
    if (escena.ambiente) reproducirMp3("ambiente", escena.ambiente, true);
    if (escena.efecto) reproducirMp3("efectos", escena.efecto, false);

    guardarProgresoLocal(true);

    $("lectorSlotBadge").textContent = `Cuaderno ${saveState.cuadernoActivo}`;
    $("lectorChapKicker").textContent = `${escena.capitulo || ""} · ${escena.ubicacion || ""}`;
    $("lectorChapTitle").textContent = escena.titulo || "";

    const bloques = [];
    for (const p of escena.parrafos || []) bloques.push({ tag: "p", className: "", text: p });
    if (escena.dialogo) bloques.push({ tag: "div", className: "r-dialogue", text: escena.dialogo });
    if (escena.nota) bloques.push({ tag: "div", className: "r-note", text: escena.nota });

    const stage = $("lectorReadingStage");
    stage.dataset.baseClass = "reader-reading";
    const body = $("lectorStoryBody");
    const prefsLector = EZ.TemasLector.obtener();
    readerAnimCancel = ejecutarAnimacionTextoEnContenedor(
      stage,
      body,
      bloques,
      prefsLector.animacion || "desvanecer",
      prefsLector.velocidad || "normal",
      () => { readerAnimCancel = null; }
    );

    const choicesBox = $("lectorChoices");
    choicesBox.innerHTML = "";
    for (const opt of escena.opciones || []) {
      const btn = document.createElement("button");
      btn.type = "button";
      const yaElegida = cuad.elegidas.includes(opt.id);
      btn.className = "r-choice-btn" + (yaElegida ? " opt-chosen" : "");
      btn.innerHTML = `<span>${escapar(opt.texto)}</span>${yaElegida ? '<span class="r-choice-tag">Ya elegido</span>' : ""}`;
      btn.onclick = () => {
        if (!cuad.elegidas.includes(opt.id)) cuad.elegidas.push(opt.id);
        renderizarEscena(opt.destino);
        $("lectorOverlay").scrollTo({ top: 0, behavior: EZ.TemasLector.obtener().animacion === "ninguna" ? "auto" : "smooth" });
      };
      choicesBox.appendChild(btn);
    }

    $("lectorSideUbicacion").textContent = `${cuad.capitulo} — ${cuad.ubicacion}`;
    $("lectorSideInventario").innerHTML = cuad.inventario.length
      ? cuad.inventario.map((i) => `<li>${escapar(i)}</li>`).join("")
      : "<li>Sin objetos todavía</li>";
    $("lectorSidePistas").innerHTML = cuad.pistas.length
      ? cuad.pistas.map((i) => `<li>${escapar(i)}</li>`).join("")
      : "<li>Sin anotaciones todavía</li>";
    $("lectorSideHistorial").innerHTML = cuad.historial.length
      ? cuad.historial.slice(-6).reverse().map((i) => `<li>${escapar(i)}</li>`).join("")
      : "<li>Inicio del manuscrito</li>";
  }

  function abrirModalCuadernos() {
    const grid = $("lectorNotebooksGrid");
    grid.innerHTML = "";
    for (let i = 1; i <= 4; i++) {
      const c = saveState.cuadernos[i] || crearCuadernoVacio(i, storyData.inicio);
      const card = document.createElement("div");
      card.className = "notebook-card" + (saveState.cuadernoActivo === i ? " active" : "");
      card.innerHTML = `
        <strong>Cuaderno ${i} ${saveState.cuadernoActivo === i ? "(Activo)" : ""}</strong>
        <small>${c.vacio ? "Vacío — listo para nueva partida" : `${escapar(c.capitulo)} · ${escapar(c.ubicacion)}`}</small>
        <small>${c.actualizadoEn ? `Guardado: ${new Date(c.actualizadoEn).toLocaleString()}` : ""}</small>
        <div style="display:flex;gap:6px;margin-top:6px;">
          <button type="button" class="rbtn primary" data-use="${i}">Usar</button>
          <button type="button" class="rbtn" data-reset="${i}">Reiniciar</button>
        </div>
      `;
      card.querySelector(`[data-use="${i}"]`).onclick = () => {
        saveState.cuadernoActivo = i;
        guardarProgresoLocal(true);
        $("lectorNotebooksModal").classList.add("hidden");
        mostrarLectura();
      };
      card.querySelector(`[data-reset="${i}"]`).onclick = () => {
        saveState.cuadernos[i] = crearCuadernoVacio(i, storyData.inicio);
        guardarProgresoLocal(true);
        abrirModalCuadernos();
      };
      grid.appendChild(card);
    }
    $("lectorNotebooksModal").classList.remove("hidden");
  }

  function cambiarTabAjustesLibro(tab) {
    readerTabActual = tab;
    for (const t of ["tema", "tipografia", "animaciones", "audio", "nube"]) {
      const pane = $(`rTabPane-${t}`);
      if (pane) pane.classList.toggle("hidden", t !== tab);
    }
    document.querySelectorAll("[data-rtab]").forEach((b) => {
      b.classList.toggle("active", b.getAttribute("data-rtab") === tab);
    });
  }

  function poblarSelectoresFuenteLibro() {
    const fuentes = EZ.TemasLector.FUENTES;
    for (const id of ["rFontTitulos", "rFontLectura", "rFontDialogo", "rFontUi"]) {
      const sel = $(id);
      if (!sel || sel.options.length > 0) continue;
      if (id === "rFontDialogo") {
        const optH = document.createElement("option");
        optH.value = "heredar";
        optH.textContent = "Igual que la lectura";
        sel.appendChild(optH);
      }
      for (const [k, f] of Object.entries(fuentes)) {
        const opt = document.createElement("option");
        opt.value = k;
        opt.textContent = f.nombre;
        sel.appendChild(opt);
      }
    }
  }

  function renderizarAjustesLibro() {
    poblarSelectoresFuenteLibro();
    const c = EZ.TemasLector.obtener();
    const temaObj = EZ.TemasLector.TEMAS[c.modo] || EZ.TemasLector.TEMAS.claro;

    $("btnRModeClaro").classList.toggle("primary", c.modo === "claro");
    $("btnRModeOscuro").classList.toggle("primary", c.modo === "oscuro");

    const toneGrid = $("rToneGrid");
    toneGrid.innerHTML = "";
    for (const [key, t] of Object.entries(temaObj.tonos)) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "r-tone-card" + (c.tono === key ? " active" : "");
      btn.innerHTML = `<div class="r-swatch-strip">${t.swatches.map((col) => `<span class="r-swatch-chip" style="background:${col}"></span>`).join("")}</div><strong style="display:block;font-size:13px;">${escapar(t.nombre)}</strong><small style="display:block;font-size:11.5px;opacity:0.8;">${escapar(t.desc)}</small>`;
      btn.onclick = () => { EZ.TemasLector.guardar({ tono: key }); renderizarAjustesLibro(); };
      toneGrid.appendChild(btn);
    }

    const accGrid = $("rAccentGrid");
    accGrid.innerHTML = "";
    for (const [key, a] of Object.entries(temaObj.acentos)) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "r-accent-btn" + (c.acento === key ? " active" : "");
      btn.innerHTML = `<span class="r-accent-dot" style="background:${a.color}"></span><span>${escapar(a.nombre)}</span>`;
      btn.onclick = () => { EZ.TemasLector.guardar({ acento: key }); renderizarAjustesLibro(); };
      accGrid.appendChild(btn);
    }

    $("rFontTitulos").value = c.fuente_titulos;
    $("rFontLectura").value = c.fuente_lectura;
    $("rFontDialogo").value = c.fuente_dialogo;
    $("rFontUi").value = c.fuente_ui;
    $("rSizeTitulos").value = String(c.tam_titulos); $("rSizeTitulosVal").textContent = `${c.tam_titulos}px`;
    $("rSizeLectura").value = String(c.tam_lectura); $("rSizeLecturaVal").textContent = `${c.tam_lectura}px`;
    $("rSizeDialogo").value = String(c.tam_dialogo); $("rSizeDialogoVal").textContent = `${c.tam_dialogo}px`;
    $("rSizeOpciones").value = String(c.tam_opciones); $("rSizeOpcionesVal").textContent = `${c.tam_opciones}px`;
    $("rSizeUi").value = String(c.tam_ui); $("rSizeUiVal").textContent = `${c.tam_ui}px`;
    $("rLineHeight").value = String(c.interlineado); $("rLineHeightVal").textContent = Number(c.interlineado).toFixed(2);

    if ($("rAnimSpeed")) {
      $("rAnimSpeed").value = c.velocidad || "normal";
    }

    const animGrid = $("rAnimGrid");
    animGrid.innerHTML = "";
    for (const [key, an] of Object.entries(EZ.TemasLector.ANIMACIONES)) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "r-tone-card" + (c.animacion === key ? " active" : "");
      btn.innerHTML = `<strong style="display:block;font-size:13px;">${escapar(an.nombre)}</strong><small style="display:block;font-size:11.5px;opacity:0.8;">${escapar(an.desc)}</small>`;
      btn.onclick = () => { EZ.TemasLector.guardar({ animacion: key }); renderizarAjustesLibro(); reproducirPreviewAnimacion(key); };
      animGrid.appendChild(btn);
    }

    const audBox = $("rAudioPackStatus");
    const btnDlAud = $("btnRDownloadAudioPack");
    const btnDelAud = $("btnRDeleteAudioPack");
    if (audBox && activeBook) {
      const inst = EZ.Descargas.obtenerEstadoInstalacion(activeBook.bookId);
      if (inst && inst.audio) {
        audBox.innerHTML = `<strong>✓ Paquete de audio instalado (${EZ.Descargas.formatearBytes(inst.audio.sizeBytes)})</strong><br>La música, ambientes y efectos .mp3 funcionan 100 % sin conexión.`;
        if (btnDlAud) btnDlAud.classList.add("hidden");
        if (btnDelAud) {
          btnDelAud.classList.remove("hidden");
          btnDelAud.onclick = async () => {
            await EZ.Descargas.borrarPaquete(activeBook.bookId, "audio");
            detenerAudios();
            renderizarAjustesLibro();
            if (EZ.App && typeof EZ.App.refrescarUI === "function") EZ.App.refrescarUI();
          };
        }
      } else if (activeBook.hasAudio) {
        const szTxt = activeBook.audioSizeBytes ? ` (${EZ.Descargas.formatearBytes(activeBook.audioSizeBytes)})` : "";
        audBox.innerHTML = `<strong>♪ ¡Audio disponible para este libro${szTxt}!</strong><br>Descargaste este libro sin sonido, pero ya puedes añadir las pistas .mp3 sin perder tu progreso.`;
        if (btnDelAud) btnDelAud.classList.add("hidden");
        if (btnDlAud) {
          btnDlAud.classList.remove("hidden");
          btnDlAud.disabled = false;
          btnDlAud.textContent = `Descargar audio ahora${szTxt}`;
          btnDlAud.onclick = async () => {
            btnDlAud.disabled = true;
            try {
              await EZ.Descargas.descargarPaquete(activeBook.bookId, "audio", (pct, msg) => {
                btnDlAud.textContent = `${pct}% · ${msg}`;
              });
              renderizarAjustesLibro();
              if (EZ.App && typeof EZ.App.refrescarUI === "function") EZ.App.refrescarUI();
            } catch (err) {
              btnDlAud.disabled = false;
              btnDlAud.textContent = `Reintentar descarga de audio`;
              audBox.innerHTML = `<strong>Error:</strong> ${escapar(err.message || "No se pudo descargar el audio.")}`;
            }
          };
        }
      } else {
        audBox.innerHTML = `<strong>Edición sin audio publicado aún</strong><br>Las funciones de música y sonido ya están listas y no afectan la lectura. En cuanto se agreguen los audios .mp3 recibirás el aviso aquí y en la ficha del libro.`;
        if (btnDlAud) btnDlAud.classList.add("hidden");
        if (btnDelAud) btnDelAud.classList.add("hidden");
      }
    }

    const cloudBox = $("rCloudStatusBox");
    if (cloudBox && activeBook) {
      const st = EZ.Nube ? EZ.Nube.obtenerEstado() : { conectado: false };
      const saveName = activeBook.driveSaveName || activeBook.titulo;
      cloudBox.innerHTML = st.conectado
        ? `<strong>✓ Google Drive conectado</strong> (${escapar(st.email || "Cuenta activa")})<br>Archivo del libro: <code>Save Libros Interactivos/${escapar(saveName)}.json</code>`
        : `<strong>Google Drive desconectado</strong><br>Puedes vincular tu cuenta en la pestaña <em>Nube y Almacenamiento</em> de la Biblioteca o usar los botones de respaldo portátil <code>.json</code> aquí abajo.`;
      if ($("btnRDriveUpload")) $("btnRDriveUpload").disabled = !st.conectado;
      if ($("btnRDriveDownload")) $("btnRDriveDownload").disabled = !st.conectado;
      if ($("btnRDriveSync")) $("btnRDriveSync").disabled = !st.conectado;
    }
  }

  function reproducirPreviewAnimacion(animKey) {
    const st = $("rAnimPreviewStage");
    if (!st) return;
    if (previewAnimCancel) { previewAnimCancel(); previewAnimCancel = null; }
    st.dataset.baseClass = "r-anim-preview";
    const prefs = EZ.TemasLector.obtener();
    const tipo = animKey || prefs.animacion || "desvanecer";
    const vel = prefs.velocidad || "normal";
    const sampleBloques = [
      { tag: "p", className: "", text: "Las páginas del manuscrito cobran vida exactamente con el estilo de aparición que elijas." },
      { tag: "p", className: "", text: "Ninguna animación se superpone con la escritura letra por letra: cada efecto funciona de forma independiente." },
    ];
    previewAnimCancel = ejecutarAnimacionTextoEnContenedor(st, st, sampleBloques, tipo, vel, () => {
      previewAnimCancel = null;
    });
  }

  function abrirModalAjustesLector() {
    renderizarAjustesLibro();
    cambiarTabAjustesLibro(readerTabActual);
    $("lectorSettingsModal").classList.remove("hidden");
  }

  function cerrarLector() {
    limpiarIframeActivo();
    detenerAudios();
    $("lectorNotebooksModal").classList.add("hidden");
    $("lectorSettingsModal").classList.add("hidden");
    $("lectorOverlay").classList.add("hidden");
    document.body.style.overflow = "";
    activeBook = null;
    storyData = null;
  }

  function inicializarEventosLector() {
    registrarAnimacionesLector();
    EZ.TemasLector.cargar();
    if ($("lectorReadingStage")) {
      $("lectorReadingStage").onclick = () => {
        if (readerAnimCancel) { readerAnimCancel(); readerAnimCancel = null; }
      };
    }
    $("btnLectorVolverBib").onclick = cerrarLector;
    $("btnLectorCoverVolver").onclick = cerrarLector;
    $("btnLectorPortada").onclick = mostrarPortadaLibro;
    $("btnLectorContinuar").onclick = mostrarLectura;
    $("btnLectorCuadernos").onclick = abrirModalCuadernos;
    $("btnLectorCoverCuadernos").onclick = abrirModalCuadernos;
    $("btnLectorAjustes").onclick = abrirModalAjustesLector;
    $("btnLectorCoverAjustes").onclick = abrirModalAjustesLector;
    $("btnLectorToggleSidebar").onclick = () => $("lectorWorkspace").classList.toggle("sidebar-closed");
    $("btnCerrarLectorNotebooks").onclick = () => $("lectorNotebooksModal").classList.add("hidden");
    $("btnCerrarLectorSettings").onclick = () => $("lectorSettingsModal").classList.add("hidden");

    document.querySelectorAll("[data-rtab]").forEach((b) => {
      b.onclick = () => {
        const t = b.getAttribute("data-rtab");
        cambiarTabAjustesLibro(t);
        if (t === "animaciones") reproducirPreviewAnimacion();
        if (t === "nube" || t === "audio") renderizarAjustesLibro();
      };
    });

    $("btnRModeClaro").onclick = () => { EZ.TemasLector.guardar({ modo: "claro" }); renderizarAjustesLibro(); };
    $("btnRModeOscuro").onclick = () => { EZ.TemasLector.guardar({ modo: "oscuro" }); renderizarAjustesLibro(); };
    $("rFontTitulos").onchange = (e) => EZ.TemasLector.guardar({ fuente_titulos: e.target.value });
    $("rFontLectura").onchange = (e) => EZ.TemasLector.guardar({ fuente_lectura: e.target.value });
    $("rFontDialogo").onchange = (e) => EZ.TemasLector.guardar({ fuente_dialogo: e.target.value });
    $("rFontUi").onchange = (e) => EZ.TemasLector.guardar({ fuente_ui: e.target.value });

    const bindRSlider = (id, valId, key, suffix = "px") => {
      $(id).oninput = (e) => {
        const val = Number(e.target.value);
        $(valId).textContent = suffix ? `${val}${suffix}` : val.toFixed(2);
        EZ.TemasLector.guardar({ [key]: val });
      };
    };
    bindRSlider("rSizeTitulos", "rSizeTitulosVal", "tam_titulos");
    bindRSlider("rSizeLectura", "rSizeLecturaVal", "tam_lectura");
    bindRSlider("rSizeDialogo", "rSizeDialogoVal", "tam_dialogo");
    bindRSlider("rSizeOpciones", "rSizeOpcionesVal", "tam_opciones");
    bindRSlider("rSizeUi", "rSizeUiVal", "tam_ui");
    bindRSlider("rLineHeight", "rLineHeightVal", "interlineado", "");

    if ($("rAnimSpeed")) {
      $("rAnimSpeed").onchange = (e) => {
        EZ.TemasLector.guardar({ velocidad: e.target.value });
        reproducirPreviewAnimacion();
      };
    }
    $("btnRReplayAnim").onclick = () => reproducirPreviewAnimacion();
    $("btnRResetTheme").onclick = () => { EZ.TemasLector.restaurarPorDefecto(); renderizarAjustesLibro(); };

    if ($("btnRDriveUpload")) {
      $("btnRDriveUpload").onclick = async () => {
        if (!activeBook || !saveState) return;
        try {
          await EZ.Nube.subirGuardadoLibro(activeBook.driveSaveName || activeBook.titulo, saveState);
          $("rCloudStatusBox").innerHTML = `<strong>✓ Partidas subidas correctamente a Google Drive.</strong>`;
        } catch (err) {
          $("rCloudStatusBox").innerHTML = `<strong>Error al subir:</strong> ${escapar(err.message || "Error de conexión.")}`;
        }
      };
    }
    if ($("btnRDriveDownload")) {
      $("btnRDriveDownload").onclick = async () => {
        if (!activeBook) return;
        try {
          const remoto = await EZ.Nube.descargarGuardadoLibro(activeBook.driveSaveName || activeBook.titulo);
          if (!remoto || !remoto.cuadernos) {
            $("rCloudStatusBox").innerHTML = `<strong>No se encontró ningún respaldo en Google Drive para este libro.</strong>`;
            return;
          }
          saveState = { ...saveState, ...remoto };
          localStorage.setItem(claveGuardadoLocal(activeBook.bookId), JSON.stringify(saveState));
          $("rCloudStatusBox").innerHTML = `<strong>✓ Partidas descargadas y restauradas desde Google Drive.</strong>`;
          mostrarPortadaLibro();
        } catch (err) {
          $("rCloudStatusBox").innerHTML = `<strong>Error al descargar:</strong> ${escapar(err.message || "Error de conexión.")}`;
        }
      };
    }
    if ($("btnRDriveSync")) {
      $("btnRDriveSync").onclick = async () => {
        if (!activeBook || !saveState) return;
        try {
          const remoto = await EZ.Nube.descargarGuardadoLibro(activeBook.driveSaveName || activeBook.titulo);
          if (remoto && remoto.cuadernos) {
            for (const [k, rSlot] of Object.entries(remoto.cuadernos)) {
              const lSlot = saveState.cuadernos[k];
              if (!rSlot || rSlot.vacio) continue;
              const rTs = new Date(rSlot.actualizadoEn || 0).getTime() || 0;
              const lTs = lSlot && lSlot.actualizadoEn ? (new Date(lSlot.actualizadoEn).getTime() || 0) : 0;
              if (!lSlot || lSlot.vacio || rTs > lTs) saveState.cuadernos[k] = rSlot;
            }
          }
          localStorage.setItem(claveGuardadoLocal(activeBook.bookId), JSON.stringify(saveState));
          await EZ.Nube.subirGuardadoLibro(activeBook.driveSaveName || activeBook.titulo, saveState);
          $("rCloudStatusBox").innerHTML = `<strong>✓ Sincronización bidireccional completada con Google Drive.</strong>`;
        } catch (err) {
          $("rCloudStatusBox").innerHTML = `<strong>Error al sincronizar:</strong> ${escapar(err.message || "Error de conexión.")}`;
        }
      };
    }
    if ($("btnRExportJson")) {
      $("btnRExportJson").onclick = () => {
        if (!activeBook || !saveState) return;
        EZ.Nube.exportarArchivoJson(activeBook.driveSaveName || activeBook.titulo, saveState);
      };
    }
    if ($("inputRImportJson")) {
      $("inputRImportJson").onchange = async (e) => {
        const f = e.target.files && e.target.files[0];
        if (!f || !activeBook) return;
        try {
          const obj = JSON.parse(await f.text());
          if (!obj || !obj.cuadernos) throw new Error("El archivo .json no es un respaldo válido.");
          saveState = { ...saveState, ...obj, bookId: activeBook.bookId };
          localStorage.setItem(claveGuardadoLocal(activeBook.bookId), JSON.stringify(saveState));
          $("rCloudStatusBox").innerHTML = `<strong>✓ Archivo .json importado correctamente.</strong>`;
          mostrarPortadaLibro();
        } catch (err) {
          $("rCloudStatusBox").innerHTML = `<strong>Error al importar:</strong> ${escapar(err.message || "Archivo inválido.")}`;
        }
        e.target.value = "";
      };
    }
  }

  EZ.LectorMotor = {
    inicializarEventosLector,
    abrirLibro,
    cerrarLector,
    cargarGuardadosLibro,
  };
})();
