// -*- coding: utf-8 -*-
// Sistema de apariencia expandido y exclusivo del Lector de Libros (100% aparte de la Biblioteca).
// Conserva intactos los predeterminados de La Última Entrega y amplía a:
// 12 tonos claros, 12 tonos oscuros, 12 acentos claros, 12 acentos oscuros, 20 fuentes y 6 animaciones.

(() => {
  const EZ = (window.ELAPSZERO = window.ELAPSZERO || {});
  const LS_READER_THEME = "elapszero_reader_theme_v2";

  function mkTono(nombre, desc, swatches, d1, d2, d3, paper, psoft, phov, ink, inks, muted, line, sb, sbc, sbb, topbg, toptxt, btn, btnh, doc, frame, desktxt) {
    return {
      nombre, desc, swatches,
      vars: {
        "--r-bg-desk-1": d1, "--r-bg-desk-2": d2, "--r-bg-desk-3": d3,
        "--r-paper": paper, "--r-paper-soft": psoft, "--r-paper-hover": phov,
        "--r-ink": ink, "--r-ink-soft": inks, "--r-muted": muted, "--r-line": line,
        "--r-sidebar-bg": sb, "--r-sidebar-card": sbc, "--r-sidebar-border": sbb,
        "--r-topbar-bg": topbg, "--r-topbar-text": toptxt, "--r-btn-bg": btn, "--r-btn-hover": btnh,
        "--r-doc-bg": doc, "--r-book-frame": frame, "--r-text-on-desk": desktxt,
      },
    };
  }

  function mkAcento(nombre, color, gold, bright, acc, hov, txt, border, soft) {
    return {
      nombre, color,
      vars: {
        "--r-gold": gold, "--r-gold-bright": bright, "--r-accent": acc, "--r-accent-hover": hov,
        "--r-accent-text": txt, "--r-accent-border": border, "--r-accent-soft": soft,
      },
    };
  }

  const TEMAS = {
    claro: {
      nombre: "Tema Claro",
      tonoDefault: "pergamino",
      acentoDefault: "oro_clasico",
      tonos: {
        pergamino: mkTono("Pergamino clásico", "Predeterminado original de manuscrito", ["#ece1c6", "#2f251b", "#2b2117"], "#2f251b", "#191410", "#0e0c09", "#ece1c6", "#f4ecd7", "#e2d2b0", "#2b2117", "#5f4e3a", "#826f55", "#bda57c", "#e7dab9", "#f3ead4", "#baa278", "rgba(25,20,16,0.94)", "#eadbc0", "#282017", "#423321", "#f5eedb", "#1f1912", "#efe5d1"),
        marfil: mkTono("Marfil suave", "Claro luminoso y descansado", ["#f7f3e8", "#332e26", "#252019"], "#363028", "#1f1b16", "#12100d", "#f7f3e8", "#fdfaf2", "#ece4d0", "#252019", "#5a5042", "#7e7261", "#cbbca2", "#f1ead9", "#fbf8ef", "#c7b89c", "rgba(31,27,22,0.94)", "#f3ead8", "#2f2922", "#473e33", "#fbf8ef", "#25201a", "#f3ead8"),
        sepia_antiguo: mkTono("Archivo de 1928", "Sepia cálido de gaceta antigua", ["#e0cfa9", "#2a1e13", "#261a0e"], "#2a1e13", "#16100a", "#0b0805", "#e0cfa9", "#eadcbe", "#d4bf92", "#261a0e", "#574029", "#775c40", "#ad9163", "#d8c499", "#e6d6b4", "#a98c5d", "rgba(22,16,10,0.95)", "#ead8b6", "#271b10", "#3f2d1b", "#eadcbe", "#1b130b", "#ead8b6"),
        bruma_costa: mkTono("Niebla de Punta Bruma", "Gris cálido de baja fatiga", ["#e9ece9", "#262d30", "#1f2426"], "#283236", "#171d20", "#0c1012", "#e9ece9", "#f3f5f3", "#dce1dd", "#1f2426", "#4e595e", "#6e7a80", "#b3bec0", "#e0e5e2", "#eef1ef", "#aeb8ba", "rgba(23,29,32,0.95)", "#e5ecee", "#222b2f", "#344147", "#f3f5f3", "#1b2225", "#e5ecee"),
        editorial: mkTono("Papel editorial", "Blanco hueso limpio y nítido", ["#f4f4ef", "#2b2d30", "#1c1e21"], "#2f3237", "#1c1e22", "#101114", "#f4f4ef", "#fcfcf9", "#e7e7df", "#1c1e21", "#4e535a", "#727881", "#c5c7c0", "#ecece6", "#f9f9f6", "#c2c4bc", "rgba(26,28,32,0.95)", "#eceef0", "#282b30", "#3d424a", "#fafaf7", "#202226", "#eceef0"),
        lino_antiguo: mkTono("Lino antiguo", "Textura suave color lino natural", ["#efe8d8", "#352c22", "#292118"], "#352c22", "#1e1812", "#110d09", "#efe8d8", "#f7f2e6", "#e4dac3", "#292118", "#5d4f3d", "#80705b", "#c3b293", "#e8dfc9", "#f4efe0", "#bea988", "rgba(30,24,18,0.95)", "#efe4cf", "#2e241b", "#453729", "#f7f2e6", "#221b14", "#efe4cf"),
        manuscrito_crema: mkTono("Manuscrito crema", "Crema aterciopelado para sesiones largas", ["#f8f0dc", "#382b1e", "#2c2015"], "#382b1e", "#20170f", "#110c08", "#f8f0dc", "#fff9eb", "#ede0c2", "#2c2015", "#634e38", "#886f54", "#cbb58f", "#f1e6cc", "#fcf5e4", "#c4ad85", "rgba(32,23,15,0.95)", "#f5e7cc", "#302317", "#4a3624", "#fff9eb", "#241910", "#f5e7cc"),
        gaceta_sepia: mkTono("Gaceta sepia", "Tono envejecido de prensa histórica", ["#d8c59e", "#271b11", "#22160c"], "#271b11", "#140d08", "#0a0604", "#d8c59e", "#e4d4b2", "#cbb487", "#22160c", "#503923", "#705337", "#9f8255", "#cfb98e", "#dfd0ae", "#997c50", "rgba(20,13,8,0.95)", "#e6d2ad", "#24180e", "#3b2817", "#e4d4b2", "#18100a", "#e6d2ad"),
        algodon: mkTono("Papel algodón", "Blanco cálido de edición de lujo", ["#faf8f3", "#292a2e", "#1e1f22"], "#292a2e", "#18191c", "#0e0f11", "#faf8f3", "#ffffff", "#efebe0", "#1e1f22", "#51545c", "#767a84", "#cfcac0", "#f2efe7", "#fdfcf9", "#cac5ba", "rgba(24,25,28,0.95)", "#f1f0ec", "#26282d", "#3a3d45", "#ffffff", "#1d1e21", "#f1f0ec"),
        caliza_bib: mkTono("Caliza de biblioteca", "Gris piedra sereno y equilibrado", ["#e7e6e0", "#2a2b28", "#20211e"], "#2a2b28", "#181917", "#0d0e0c", "#e7e6e0", "#f2f1ec", "#dad8cf", "#20211e", "#52544d", "#74776e", "#b8b7ad", "#deddd5", "#edede7", "#b0afa5", "rgba(24,25,23,0.95)", "#e9e8e1", "#272824", "#3c3e38", "#f2f1ec", "#1d1e1b", "#e9e8e1"),
        te_verde: mkTono("Té verde pálido", "Hoja botánica suave anti-fatiga", ["#e6eee6", "#1e2e24", "#18241d"], "#1e2e24", "#111b15", "#090f0b", "#e6eee6", "#f1f6f1", "#d6e4d7", "#18241d", "#455c4e", "#657d6e", "#a9bfb0", "#dce7dd", "#ecf3ec", "#a1b8a8", "rgba(17,27,21,0.95)", "#e2efe5", "#1c2b22", "#2d4436", "#f1f6f1", "#142018", "#e2efe5"),
        pergamino_rosa: mkTono("Pergamino rosado", "Tinte cálido suave tipo carta antigua", ["#f3e6e4", "#332225", "#291a1d"], "#332225", "#1e1315", "#100a0b", "#f3e6e4", "#fbf2f0", "#e7d4d1", "#291a1d", "#61474c", "#85676d", "#c7aeb2", "#ebdcd9", "#f8eeec", "#bfa6aa", "rgba(30,19,21,0.95)", "#f2e3e5", "#2e1d20", "#472e32", "#fbf2f0", "#221518", "#f2e3e5"),
      },
      acentos: {
        oro_clasico: mkAcento("Dorado clásico", "#9a743d", "#9a743d", "#c59f63", "#5b4224", "#71522d", "#fff6e5", "#8b6a3b", "rgba(154,116,61,0.14)"),
        marino_abismo: mkAcento("Azul abismal", "#265570", "#265570", "#4c86a8", "#1e4760", "#2a5d7c", "#eef7fc", "#2c6180", "rgba(38,85,112,0.13)"),
        verde_linea0: mkAcento("Verde Línea 0", "#246148", "#246148", "#4a9475", "#1d4f3a", "#27694d", "#edf9f3", "#2b6e52", "rgba(36,97,72,0.13)"),
        lacre_borgona: mkAcento("Rojo lacre", "#7e2f2b", "#7e2f2b", "#b3554f", "#692522", "#82302c", "#fdf1f0", "#88342f", "rgba(126,47,43,0.13)"),
        bronce_tostado: mkAcento("Ámbar nocturno", "#965922", "#965922", "#c98344", "#7a4618", "#945721", "#fff5eb", "#9c5e27", "rgba(150,89,34,0.14)"),
        tinta_pizarra: mkAcento("Grafito sobrio", "#4b5563", "#4b5563", "#7b8696", "#363e49", "#4a5463", "#f3f5f8", "#576273", "rgba(75,85,99,0.13)"),
        cobre_viejo: mkAcento("Cobre viejo", "#9c4f2d", "#9c4f2d", "#c9744d", "#7d3d21", "#984b29", "#fff4ee", "#a15432", "rgba(156,79,45,0.13)"),
        amatista_tinta: mkAcento("Amatista tinta", "#674188", "#674188", "#9367b8", "#53326e", "#68408a", "#f8f2fc", "#724994", "rgba(103,65,136,0.13)"),
        esmeralda_ant: mkAcento("Esmeralda antigua", "#1e6b5c", "#1e6b5c", "#3f9c8a", "#175549", "#206e5f", "#edfaf7", "#247868", "rgba(30,107,92,0.13)"),
        zafiro_pluma: mkAcento("Zafiro pluma", "#2f4b8c", "#2f4b8c", "#5878bf", "#253c73", "#314e91", "#eff3fc", "#37569e", "rgba(47,75,140,0.13)"),
        terracota_sello: mkAcento("Terracota sello", "#a64b37", "#a64b37", "#d1735e", "#873a29", "#a34834", "#fff3f0", "#ab503c", "rgba(166,75,55,0.13)"),
        sepia_carbon: mkAcento("Sepia carbón", "#63523d", "#63523d", "#917c62", "#4c3e2d", "#61503b", "#faf6f0", "#6e5c45", "rgba(99,82,61,0.14)"),
      },
    },
    oscuro: {
      nombre: "Tema Oscuro",
      tonoDefault: "noche_tinta",
      acentoDefault: "oro_antiguo",
      tonos: {
        noche_tinta: mkTono("Noche de tinta", "Predeterminado oscuro de lectura cálida", ["#1b1815", "#0d0b09", "#e8dcc6"], "#181410", "#100d0b", "#080706", "#1b1815", "#24201b", "#2f2922", "#e8dcc6", "#bfb097", "#91836d", "#4a3f31", "#161310", "#211d18", "#3f3529", "rgba(14,12,10,0.96)", "#eadbc0", "#241f19", "#362d23", "#211d18", "#0c0a08", "#e8dcc6"),
        obsidiana: mkTono("Obsidiana OLED", "Negro profundo para leer a medianoche", ["#111214", "#050607", "#e4e7ec"], "#0c0d0f", "#070809", "#020203", "#111214", "#191b1f", "#23262c", "#e4e7ec", "#b1b7c2", "#7e8592", "#32363f", "#0d0e10", "#16181c", "#2b2f38", "rgba(8,9,11,0.96)", "#e4e7ec", "#1a1c20", "#292d34", "#17191d", "#050607", "#e4e7ec"),
        pizarra: mkTono("Fosa oceánica", "Azul abismal oscuro de alta mar", ["#151f28", "#0a1016", "#dce6f0"], "#111b24", "#0c131a", "#060a0e", "#151f28", "#1d2a36", "#273746", "#dce6f0", "#adc0d1", "#7b91a6", "#33485b", "#101820", "#1a2530", "#2c4052", "rgba(10,16,22,0.96)", "#dce6f0", "#1c2834", "#293a4a", "#1a2631", "#080d12", "#dce6f0"),
        caoba: mkTono("Vagón de madera", "Oscuro cálido de compartimento antiguo", ["#211612", "#0f0907", "#eedcc7"], "#1d120e", "#120b08", "#090504", "#211612", "#2c1e18", "#392720", "#eedcc7", "#c8b198", "#967e67", "#523a2f", "#1a110e", "#271a15", "#483228", "rgba(18,11,8,0.96)", "#eedcc7", "#2b1d17", "#3f2b22", "#281b16", "#0d0806", "#eedcc7"),
        verde_abismal: mkTono("Conmutador 1928", "Verde oscuro nocturno de terminal", ["#121c18", "#070c0a", "#dcebe3"], "#0f1915", "#09100d", "#040806", "#121c18", "#1a2822", "#23352d", "#dcebe3", "#acc4b8", "#799487", "#30483d", "#0e1713", "#17241e", "#293e34", "rgba(9,16,13,0.96)", "#dcebe3", "#18251f", "#24372e", "#17241e", "#060b09", "#dcebe3"),
        volcanica: mkTono("Pizarra volcánica", "Gris carbón mate de alto contraste", ["#191a1d", "#0c0d0f", "#eaecef"], "#16171a", "#0e0f11", "#060708", "#191a1d", "#222428", "#2d3036", "#eaecef", "#b8bdc7", "#848b98", "#3c4049", "#141518", "#1e2024", "#343840", "rgba(12,13,15,0.96)", "#eaecef", "#222429", "#32353d", "#1f2126", "#090a0c", "#eaecef"),
        biblioteca_noche: mkTono("Biblioteca nocturna", "Nogal profundo con letras marfil", ["#1c1714", "#0e0b09", "#efe4d1"], "#191411", "#100c0a", "#070504", "#1c1714", "#26201c", "#332a24", "#efe4d1", "#c9b89f", "#99876e", "#4d4035", "#171210", "#221c18", "#42362c", "rgba(14,11,9,0.96)", "#efe4d1", "#251f1b", "#382f28", "#221c18", "#0a0806", "#efe4d1"),
        tinta_indigo: mkTono("Tinta índigo", "Azul violeta nocturno sereno", ["#141524", "#090a14", "#e2e5f5"], "#111221", "#0b0c17", "#05060c", "#141524", "#1d1f33", "#272a45", "#e2e5f5", "#b3b8d6", "#8188ad", "#383d5e", "#10111f", "#191b2e", "#303552", "rgba(9,10,20,0.96)", "#e2e5f5", "#1c1e33", "#292d4a", "#191b2e", "#070811", "#e2e5f5"),
        cuero_oscuro: mkTono("Cuero encuadernado", "Marrón tabaco oscuro de tomo antiguo", ["#221a14", "#100c09", "#f0e1cc"], "#1d1510", "#120d09", "#080604", "#221a14", "#2e231b", "#3c2e23", "#f0e1cc", "#cbb79d", "#9a856b", "#574434", "#1b140f", "#281e17", "#4b3a2c", "rgba(16,12,9,0.96)", "#f0e1cc", "#2c2119", "#403125", "#281e17", "#0d0907", "#f0e1cc"),
        bosque_sombrio: mkTono("Bosque sombrío", "Pino nocturno húmedo y relajante", ["#111915", "#070c0a", "#dfebe4"], "#0e1612", "#080d0b", "#040705", "#111915", "#19241e", "#223129", "#dfebe4", "#afc2b7", "#7d9487", "#2e4438", "#0d1411", "#16201b", "#273a30", "rgba(7,12,10,0.96)", "#dfebe4", "#17221c", "#24352c", "#16201b", "#050907", "#dfebe4"),
        ceniza_fria: mkTono("Ceniza fría", "Gris azulado apagado sin destellos", ["#181c20", "#0b0e11", "#e2e8ee"], "#14181c", "#0d1013", "#06080a", "#181c20", "#21272d", "#2c343c", "#e2e8ee", "#b2bec9", "#808f9d", "#39444f", "#13171b", "#1d2329", "#313b45", "rgba(11,14,17,0.96)", "#e2e8ee", "#20262c", "#303942", "#1d2329", "#090b0e", "#e2e8ee"),
        burdeos_medianoche: mkTono("Burdeos de medianoche", "Terciopelo vino oscuro teatral", ["#1f1216", "#0e0709", "#f2dfe3"], "#1a0e12", "#10080b", "#070405", "#1f1216", "#2b191f", "#382129", "#f2dfe3", "#ccaeb5", "#997981", "#54323d", "#180e11", "#25151a", "#472a34", "rgba(14,7,9,0.96)", "#f2dfe3", "#29171d", "#3d232c", "#25151a", "#0b0507", "#f2dfe3"),
      },
      acentos: {
        oro_antiguo: mkAcento("Oro antiguo", "#d4ae6a", "#d4ae6a", "#e6c585", "#7c5b2b", "#966f36", "#fff8ea", "#c59f63", "rgba(212,174,106,0.16)"),
        verde_senal: mkAcento("Señal fosforescente", "#5ec98b", "#5ec98b", "#84deb0", "#226646", "#2c8058", "#edfff5", "#50b87d", "rgba(94,201,139,0.16)"),
        cian_oceano: mkAcento("Cian oceánico", "#63b3d6", "#63b3d6", "#8bcbe6", "#28617d", "#347899", "#eef9ff", "#58a6c9", "rgba(99,179,214,0.16)"),
        ambar_farol: mkAcento("Ámbar de andén", "#e09a52", "#e09a52", "#f2b677", "#8c4f1e", "#a86127", "#fff6ed", "#cf8b46", "rgba(224,154,82,0.17)"),
        carmesi_suave: mkAcento("Carmesí oscuro", "#d46a6a", "#d46a6a", "#e68e8e", "#7e2f2f", "#993b3b", "#fff1f1", "#c25e5e", "rgba(212,106,106,0.17)"),
        plata_luna: mkAcento("Plata de niebla", "#b4c0cf", "#b4c0cf", "#d3dce8", "#465261", "#59687a", "#f5f8fc", "#9aa8ba", "rgba(180,192,207,0.16)"),
        lavanda_lunar: mkAcento("Lavanda lunar", "#b38df2", "#b38df2", "#cbb0fa", "#593b8f", "#6e4aad", "#f7f2ff", "#a27ce0", "rgba(179,141,242,0.16)"),
        turquesa_faro: mkAcento("Turquesa faro", "#4fd1c5", "#4fd1c5", "#81e6d9", "#1d6b64", "#26857c", "#edfffd", "#42bfb4", "rgba(79,209,197,0.16)"),
        oro_rosa: mkAcento("Oro rosa", "#dfa09c", "#dfa09c", "#f0beb9", "#824542", "#9c5652", "#fff5f4", "#cf908c", "rgba(223,160,156,0.16)"),
        esmeralda_niebla: mkAcento("Esmeralda niebla", "#74c69d", "#74c69d", "#95d5b2", "#2d6a4f", "#3a8564", "#f0fff7", "#63b58c", "rgba(116,198,157,0.16)"),
        cobre_encendido: mkAcento("Cobre encendido", "#d9825b", "#d9825b", "#eba281", "#854325", "#a15330", "#fff5f0", "#c9744e", "rgba(217,130,91,0.17)"),
        cobalto_profundo: mkAcento("Cobalto nocturno", "#7da2f5", "#7da2f5", "#a3befa", "#314d8c", "#3e60ab", "#f2f6ff", "#6e92e6", "rgba(125,162,245,0.16)"),
      },
    },
  };

  const FUENTES = {
    im_fell: { nombre: "IM Fell English (Gótica editorial)", css: "'IM Fell English', 'Palatino Linotype', Georgia, serif" },
    cormorant: { nombre: "Cormorant Garamond (Clásica)", css: "'Cormorant Garamond', 'Book Antiqua', Georgia, serif" },
    georgia: { nombre: "Georgia (Serif tradicional)", css: "Georgia, 'Times New Roman', serif" },
    palatino: { nombre: "Palatino / Book Antiqua (Libro)", css: "'Palatino Linotype', 'Book Antiqua', Palatino, Georgia, serif" },
    sans_clean: { nombre: "Sans-serif limpia (Moderna)", css: "system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif" },
    mono_cronica: { nombre: "JetBrains Mono (Teletipo)", css: "'JetBrains Mono', Consolas, 'Courier New', monospace" },
    eb_garamond: { nombre: "EB Garamond (Imprenta clásica)", css: "'EB Garamond', Georgia, serif" },
    libre_baskerville: { nombre: "Libre Baskerville (Novela inglesa)", css: "'Libre Baskerville', Georgia, serif" },
    crimson_pro: { nombre: "Crimson Pro (Manuscrito nítido)", css: "'Crimson Pro', Georgia, serif" },
    lora: { nombre: "Lora (Caligráfica moderna)", css: "'Lora', Georgia, serif" },
    merriweather: { nombre: "Merriweather (Lectura prolongada)", css: "'Merriweather', Georgia, serif" },
    source_serif: { nombre: "Source Serif 4 (Editorial)", css: "'Source Serif 4', Georgia, serif" },
    spectral: { nombre: "Spectral (Ficción elegante)", css: "'Spectral', Georgia, serif" },
    literata: { nombre: "Literata (Diseñada para e-books)", css: "'Literata', Georgia, serif" },
    bitter: { nombre: "Bitter (Slab serif cómoda)", css: "'Bitter', Georgia, serif" },
    playfair: { nombre: "Playfair Display (Capítulos clásicos)", css: "'Playfair Display', Georgia, serif" },
    cinzel: { nombre: "Cinzel (Inscripción / Títulos)", css: "'Cinzel', Georgia, serif" },
    atkinson: { nombre: "Atkinson Hyperlegible (Baja fatiga)", css: "'Atkinson Hyperlegible', system-ui, sans-serif" },
    lexend: { nombre: "Lexend (Lectura fluida)", css: "'Lexend', system-ui, sans-serif" },
    fira_code: { nombre: "Fira Code (Bitácora técnica)", css: "'Fira Code', monospace" },
  };

  const ANIMACIONES = {
    desvanecer: { nombre: "Desvanecido suave (Predeterminado)", desc: "Aparición gradual y serena de cada página" },
    pasar_pagina: { nombre: "Pasar página de libro", desc: "Efecto lateral suave al voltear la hoja" },
    deslizar_arriba: { nombre: "Deslizamiento vertical", desc: "La nueva escena asciende delicadamente" },
    tinta: { nombre: "Tinta sobre papel", desc: "Enfoque progresivo como tinta húmeda" },
    zoom_suave: { nombre: "Acercamiento sutil", desc: "Ligera apertura desde el centro del libro" },
    ninguna: { nombre: "Sin animación", desc: "Cambio directo e instantáneo" },
  };

  const DEFAULTS = {
    modo: "claro",
    tono: "pergamino",
    acento: "oro_clasico",
    fuente_titulos: "im_fell",
    fuente_lectura: "cormorant",
    fuente_dialogo: "heredar",
    fuente_ui: "georgia",
    tam_titulos: 30,
    tam_lectura: 20,
    tam_dialogo: 20,
    tam_opciones: 19,
    tam_ui: 14,
    interlineado: 1.72,
    animacion: "desvanecer",
  };

  let cfg = { ...DEFAULTS };

  function normalizar(raw) {
    const out = { ...DEFAULTS, ...(raw || {}) };
    const tema = TEMAS[out.modo] ? out.modo : "claro";
    out.modo = tema;
    if (!TEMAS[tema].tonos[out.tono]) out.tono = TEMAS[tema].tonoDefault;
    if (!TEMAS[tema].acentos[out.acento]) out.acento = TEMAS[tema].acentoDefault;
    if (!FUENTES[out.fuente_titulos]) out.fuente_titulos = DEFAULTS.fuente_titulos;
    if (!FUENTES[out.fuente_lectura]) out.fuente_lectura = DEFAULTS.fuente_lectura;
    if (out.fuente_dialogo !== "heredar" && !FUENTES[out.fuente_dialogo]) out.fuente_dialogo = "heredar";
    if (!FUENTES[out.fuente_ui]) out.fuente_ui = DEFAULTS.fuente_ui;
    if (!ANIMACIONES[out.animacion]) out.animacion = DEFAULTS.animacion;
    return out;
  }

  function cargar() {
    try {
      const raw = localStorage.getItem(LS_READER_THEME);
      cfg = normalizar(raw ? JSON.parse(raw) : null);
    } catch {
      cfg = { ...DEFAULTS };
    }
    aplicar();
    return obtener();
  }

  function guardar(patch) {
    const next = { ...cfg, ...(patch || {}) };
    if (patch && patch.modo && patch.modo !== cfg.modo) {
      const t = TEMAS[patch.modo] || TEMAS.claro;
      if (!patch.tono) next.tono = t.tonoDefault;
      if (!patch.acento) next.acento = t.acentoDefault;
    }
    cfg = normalizar(next);
    try {
      localStorage.setItem(LS_READER_THEME, JSON.stringify(cfg));
    } catch {}
    aplicar();
    return obtener();
  }

  function restaurarPorDefecto() {
    return guardar({ ...DEFAULTS });
  }

  function aplicar() {
    const ov = document.getElementById("lectorOverlay");
    if (!ov) return;
    const temaObj = TEMAS[cfg.modo] || TEMAS.claro;
    const tonoObj = temaObj.tonos[cfg.tono] || temaObj.tonos[temaObj.tonoDefault];
    const acentoObj = temaObj.acentos[cfg.acento] || temaObj.acentos[temaObj.acentoDefault];

    ov.classList.toggle("r-theme-dark", cfg.modo === "oscuro");
    for (const [k, v] of Object.entries(tonoObj.vars)) ov.style.setProperty(k, v);
    for (const [k, v] of Object.entries(acentoObj.vars)) ov.style.setProperty(k, v);

    const cssBody = FUENTES[cfg.fuente_lectura].css;
    const cssTitle = FUENTES[cfg.fuente_titulos].css;
    const cssDial = cfg.fuente_dialogo === "heredar" ? cssBody : FUENTES[cfg.fuente_dialogo].css;
    const cssUi = FUENTES[cfg.fuente_ui].css;

    ov.style.setProperty("--r-font-title", cssTitle);
    ov.style.setProperty("--r-font-body", cssBody);
    ov.style.setProperty("--r-font-dialogue", cssDial);
    ov.style.setProperty("--r-font-ui", cssUi);

    ov.style.setProperty("--r-size-title", `${Number(cfg.tam_titulos)}px`);
    ov.style.setProperty("--r-size-body", `${Number(cfg.tam_lectura)}px`);
    ov.style.setProperty("--r-size-dialogue", `${Number(cfg.tam_dialogo)}px`);
    ov.style.setProperty("--r-size-choice", `${Number(cfg.tam_opciones)}px`);
    ov.style.setProperty("--r-size-ui", `${Number(cfg.tam_ui)}px`);
    ov.style.setProperty("--r-line-height-body", String(Number(cfg.interlineado)));
  }

  function obtener() {
    return { ...cfg };
  }

  EZ.TemasLector = {
    TEMAS,
    FUENTES,
    ANIMACIONES,
    DEFAULTS,
    cargar,
    guardar,
    restaurarPorDefecto,
    aplicar,
    obtener,
  };
})();
