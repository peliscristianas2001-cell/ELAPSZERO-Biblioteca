// -*- coding: utf-8 -*-
// Motor de apariencia expandido de ELAPSZERO Biblioteca (100% aparte del lector de libros).
// Incluye: 12 tonos oscuros, 12 tonos claros, 16 paletas de color y 20 tipografías.

(() => {
  const EZ = (window.ELAPSZERO = window.ELAPSZERO || {});
  const LS_KEY = "elapszero_biblioteca_prefs_v2";

  const TONOS = {
    dark: [
      { id: "obsidiana", nombre: "Obsidiana", swatches: ["#0d1016", "#171c28"], vars: { "--lib-bg": "#0d1016", "--lib-bg-elevated": "#131722", "--lib-surface": "#171c28", "--lib-surface-2": "#1f2636", "--lib-surface-hover": "#273044", "--lib-glass": "rgba(15, 19, 28, 0.85)" } },
      { id: "grafito", nombre: "Grafito Editorial", swatches: ["#121316", "#1e2127"], vars: { "--lib-bg": "#121316", "--lib-bg-elevated": "#181a1f", "--lib-surface": "#1e2127", "--lib-surface-2": "#262a32", "--lib-surface-hover": "#303540", "--lib-glass": "rgba(20, 22, 26, 0.86)" } },
      { id: "medianoche", nombre: "Azul Medianoche", swatches: ["#080b14", "#131a2b"], vars: { "--lib-bg": "#080b14", "--lib-bg-elevated": "#0e1320", "--lib-surface": "#131a2b", "--lib-surface-2": "#1b243a", "--lib-surface-hover": "#24304c", "--lib-glass": "rgba(10, 14, 24, 0.86)" } },
      { id: "oled_puro", nombre: "Negro OLED Puro", swatches: ["#000000", "#111216"], vars: { "--lib-bg": "#000000", "--lib-bg-elevated": "#090a0d", "--lib-surface": "#111216", "--lib-surface-2": "#191b21", "--lib-surface-hover": "#22252e", "--lib-glass": "rgba(4, 5, 7, 0.88)" } },
      { id: "carbon_calido", nombre: "Carbón Cálido", swatches: ["#14110f", "#221d1a"], vars: { "--lib-bg": "#14110f", "--lib-bg-elevated": "#1b1714", "--lib-surface": "#221d1a", "--lib-surface-2": "#2c2622", "--lib-surface-hover": "#38302b", "--lib-glass": "rgba(22, 18, 15, 0.86)" } },
      { id: "bosque_noche", nombre: "Bosque Nocturno", swatches: ["#0a120f", "#14221c"], vars: { "--lib-bg": "#0a120f", "--lib-bg-elevated": "#0f1a16", "--lib-surface": "#14221c", "--lib-surface-2": "#1c2e26", "--lib-surface-hover": "#253b31", "--lib-glass": "rgba(11, 19, 16, 0.86)" } },
      { id: "petroleo", nombre: "Azul Petróleo", swatches: ["#091318", "#13242d"], vars: { "--lib-bg": "#091318", "--lib-bg-elevated": "#0e1c23", "--lib-surface": "#13242d", "--lib-surface-2": "#1a303c", "--lib-surface-hover": "#223e4d", "--lib-glass": "rgba(10, 21, 27, 0.86)" } },
      { id: "burdeos_noche", nombre: "Burdeos Oscuro", swatches: ["#150b0e", "#241318"], vars: { "--lib-bg": "#150b0e", "--lib-bg-elevated": "#1c0f13", "--lib-surface": "#241318", "--lib-surface-2": "#301a20", "--lib-surface-hover": "#3d222a", "--lib-glass": "rgba(23, 12, 16, 0.86)" } },
      { id: "indigo_abismal", nombre: "Índigo Abismal", swatches: ["#0d0d1a", "#181830"], vars: { "--lib-bg": "#0d0d1a", "--lib-bg-elevated": "#121224", "--lib-surface": "#181830", "--lib-surface-2": "#212140", "--lib-surface-hover": "#2b2b52", "--lib-glass": "rgba(14, 14, 28, 0.86)" } },
      { id: "pizarra_nordica", nombre: "Pizarra Nórdica", swatches: ["#131820", "#1e2632"], vars: { "--lib-bg": "#131820", "--lib-bg-elevated": "#19202a", "--lib-surface": "#1e2632", "--lib-surface-2": "#273140", "--lib-surface-hover": "#323e50", "--lib-glass": "rgba(21, 27, 36, 0.86)" } },
      { id: "bronce_humo", nombre: "Bronce Ahumado", swatches: ["#161310", "#25201a"], vars: { "--lib-bg": "#161310", "--lib-bg-elevated": "#1e1a15", "--lib-surface": "#25201a", "--lib-surface-2": "#302a22", "--lib-surface-hover": "#3d352b", "--lib-glass": "rgba(24, 20, 16, 0.86)" } },
      { id: "ciruela_oscura", nombre: "Ciruela Nocturna", swatches: ["#130d18", "#201729"], vars: { "--lib-bg": "#130d18", "--lib-bg-elevated": "#1a1221", "--lib-surface": "#201729", "--lib-surface-2": "#2b1f37", "--lib-surface-hover": "#372846", "--lib-glass": "rgba(21, 14, 27, 0.86)" } },
    ],
    light: [
      { id: "alabastro", nombre: "Alabastro Puro", swatches: ["#f4f5f8", "#ffffff"], vars: { "--lib-bg": "#f4f5f8", "--lib-bg-elevated": "#ffffff", "--lib-surface": "#ffffff", "--lib-surface-2": "#eef1f6", "--lib-surface-hover": "#e3e8f1", "--lib-glass": "rgba(255, 255, 255, 0.86)" } },
      { id: "niebla", nombre: "Gris Niebla", swatches: ["#eceff4", "#f8fafc"], vars: { "--lib-bg": "#eceff4", "--lib-bg-elevated": "#f8fafc", "--lib-surface": "#f8fafc", "--lib-surface-2": "#e5eaf1", "--lib-surface-hover": "#dce3ed", "--lib-glass": "rgba(248, 250, 252, 0.86)" } },
      { id: "crema", nombre: "Papel Crema", swatches: ["#f5f2eb", "#fcfaf5"], vars: { "--lib-bg": "#f5f2eb", "--lib-bg-elevated": "#fcfaf5", "--lib-surface": "#fcfaf5", "--lib-surface-2": "#ede8dc", "--lib-surface-hover": "#e4ddcd", "--lib-glass": "rgba(252, 250, 245, 0.88)" } },
      { id: "nieve", nombre: "Nieve Nítida", swatches: ["#f9fafb", "#ffffff"], vars: { "--lib-bg": "#f9fafb", "--lib-bg-elevated": "#ffffff", "--lib-surface": "#ffffff", "--lib-surface-2": "#f3f4f6", "--lib-surface-hover": "#e5e7eb", "--lib-glass": "rgba(255, 255, 255, 0.90)" } },
      { id: "marfil_suave", nombre: "Marfil Suave", swatches: ["#f7f3e9", "#fffdf8"], vars: { "--lib-bg": "#f7f3e9", "--lib-bg-elevated": "#fffdf8", "--lib-surface": "#fffdf8", "--lib-surface-2": "#f0eadb", "--lib-surface-hover": "#e6dec9", "--lib-glass": "rgba(255, 253, 248, 0.88)" } },
      { id: "arena_calida", nombre: "Arena Cálida", swatches: ["#efe9df", "#faf7f2"], vars: { "--lib-bg": "#efe9df", "--lib-bg-elevated": "#faf7f2", "--lib-surface": "#faf7f2", "--lib-surface-2": "#e6dfd3", "--lib-surface-hover": "#dcd3c3", "--lib-glass": "rgba(250, 247, 242, 0.88)" } },
      { id: "menta_glacial", nombre: "Menta Glacial", swatches: ["#eef5f2", "#f8fcfa"], vars: { "--lib-bg": "#eef5f2", "--lib-bg-elevated": "#f8fcfa", "--lib-surface": "#f8fcfa", "--lib-surface-2": "#e2eee9", "--lib-surface-hover": "#d4e6de", "--lib-glass": "rgba(248, 252, 250, 0.88)" } },
      { id: "cielo_claro", nombre: "Cielo Claro", swatches: ["#eef3f9", "#f8fbff"], vars: { "--lib-bg": "#eef3f9", "--lib-bg-elevated": "#f8fbff", "--lib-surface": "#f8fbff", "--lib-surface-2": "#e2ebf5", "--lib-surface-hover": "#d4e1f0", "--lib-glass": "rgba(248, 251, 255, 0.88)" } },
      { id: "lavanda_palida", nombre: "Lavanda Pálida", swatches: ["#f2f0f8", "#fbfaff"], vars: { "--lib-bg": "#f2f0f8", "--lib-bg-elevated": "#fbfaff", "--lib-surface": "#fbfaff", "--lib-surface-2": "#e8e4f3", "--lib-surface-hover": "#dcd6ec", "--lib-glass": "rgba(251, 250, 255, 0.88)" } },
      { id: "rosa_cuarzo", nombre: "Rosa Cuarzo", swatches: ["#f7f0f2", "#fffafb"], vars: { "--lib-bg": "#f7f0f2", "--lib-bg-elevated": "#fffafb", "--lib-surface": "#fffafb", "--lib-surface-2": "#efe3e7", "--lib-surface-hover": "#e6d5db", "--lib-glass": "rgba(255, 250, 251, 0.88)" } },
      { id: "piedra_caliza", nombre: "Piedra Caliza", swatches: ["#ecebe6", "#f7f6f2"], vars: { "--lib-bg": "#ecebe6", "--lib-bg-elevated": "#f7f6f2", "--lib-surface": "#f7f6f2", "--lib-surface-2": "#e2e0d8", "--lib-surface-hover": "#d6d4ca", "--lib-glass": "rgba(247, 246, 242, 0.88)" } },
      { id: "pergamino_moderno", nombre: "Pergamino Suave", swatches: ["#f1ead8", "#faf6ec"], vars: { "--lib-bg": "#f1ead8", "--lib-bg-elevated": "#faf6ec", "--lib-surface": "#faf6ec", "--lib-surface-2": "#e8dfc9", "--lib-surface-hover": "#dfd3b8", "--lib-glass": "rgba(250, 246, 236, 0.88)" } },
    ],
  };

  const PALETAS = [
    { id: "amber", nombre: "Ámbar Editorial", color: "#d8a64e", dark: ["#d8a64e", "#e6b864", "#151109", "rgba(216,166,78,0.16)", "rgba(216,166,78,0.38)"], light: ["#a86f18", "#8f5c10", "#ffffff", "rgba(168,111,24,0.12)", "rgba(168,111,24,0.35)"] },
    { id: "indigo", nombre: "Zafiro Nocturno", color: "#6382ff", dark: ["#6382ff", "#7c97ff", "#0b1024", "rgba(99,130,255,0.16)", "rgba(99,130,255,0.38)"], light: ["#3d5af1", "#2d47d6", "#ffffff", "rgba(61,90,241,0.12)", "rgba(61,90,241,0.35)"] },
    { id: "emerald", nombre: "Esmeralda Bosque", color: "#36c48c", dark: ["#36c48c", "#4ed49e", "#071b13", "rgba(54,196,140,0.16)", "rgba(54,196,140,0.36)"], light: ["#0f8a5f", "#0a6e4b", "#ffffff", "rgba(15,138,95,0.12)", "rgba(15,138,95,0.35)"] },
    { id: "crimson", nombre: "Carmesí Tinta", color: "#e55b6c", dark: ["#e55b6c", "#f07281", "#1d090c", "rgba(229,91,108,0.16)", "rgba(229,91,108,0.36)"], light: ["#be263a", "#9f1d2e", "#ffffff", "rgba(190,38,58,0.11)", "rgba(190,38,58,0.35)"] },
    { id: "violet", nombre: "Amatista", color: "#a67cff", dark: ["#a67cff", "#b895ff", "#140c24", "rgba(166,124,255,0.16)", "rgba(166,124,255,0.36)"], light: ["#6d3de8", "#582bc9", "#ffffff", "rgba(109,61,232,0.11)", "rgba(109,61,232,0.35)"] },
    { id: "slate", nombre: "Grafito Minimal", color: "#94a3b8", dark: ["#94a3b8", "#cbd5e1", "#0f172a", "rgba(148,163,184,0.18)", "rgba(148,163,184,0.36)"], light: ["#334155", "#1e293b", "#ffffff", "rgba(51,65,85,0.11)", "rgba(51,65,85,0.35)"] },
    { id: "cyan", nombre: "Cian Eléctrico", color: "#38bdf8", dark: ["#38bdf8", "#5ccbfa", "#061923", "rgba(56,189,248,0.16)", "rgba(56,189,248,0.38)"], light: ["#0284c7", "#0369a1", "#ffffff", "rgba(2,132,199,0.12)", "rgba(2,132,199,0.35)"] },
    { id: "coral", nombre: "Coral Atardecer", color: "#fb7185", dark: ["#fb7185", "#fd8da0", "#22080d", "rgba(251,113,133,0.16)", "rgba(251,113,133,0.38)"], light: ["#e11d48", "#be123c", "#ffffff", "rgba(225,29,72,0.11)", "rgba(225,29,72,0.35)"] },
    { id: "terracotta", nombre: "Terracota", color: "#ea8c55", dark: ["#ea8c55", "#f2a374", "#211006", "rgba(234,140,85,0.16)", "rgba(234,140,85,0.38)"], light: ["#c25922", "#9e4517", "#ffffff", "rgba(194,89,34,0.12)", "rgba(194,89,34,0.35)"] },
    { id: "teal", nombre: "Turquesa Abisal", color: "#2dd4bf", dark: ["#2dd4bf", "#5eead4", "#041c19", "rgba(45,212,191,0.16)", "rgba(45,212,191,0.38)"], light: ["#0d9488", "#0f766e", "#ffffff", "rgba(13,148,136,0.12)", "rgba(13,148,136,0.35)"] },
    { id: "champagne", nombre: "Oro Champagne", color: "#e5c88a", dark: ["#e5c88a", "#f0d9a8", "#1a1409", "rgba(229,200,138,0.16)", "rgba(229,200,138,0.38)"], light: ["#9a7b38", "#7c6129", "#ffffff", "rgba(154,123,56,0.12)", "rgba(154,123,56,0.35)"] },
    { id: "ruby", nombre: "Magenta Rubí", color: "#e879f9", dark: ["#e879f9", "#f099fb", "#230829", "rgba(232,121,249,0.16)", "rgba(232,121,249,0.38)"], light: ["#a21caf", "#86198f", "#ffffff", "rgba(162,28,175,0.11)", "rgba(162,28,175,0.35)"] },
    { id: "olive", nombre: "Verde Oliva", color: "#a3c95b", dark: ["#a3c95b", "#b8d977", "#141d06", "rgba(163,201,91,0.16)", "rgba(163,201,91,0.38)"], light: ["#5c7a24", "#47601a", "#ffffff", "rgba(92,122,36,0.12)", "rgba(92,122,36,0.35)"] },
    { id: "steel", nombre: "Azul Acero", color: "#60a5fa", dark: ["#60a5fa", "#80b8fc", "#081426", "rgba(96,165,250,0.16)", "rgba(96,165,250,0.38)"], light: ["#2563eb", "#1d4ed8", "#ffffff", "rgba(37,99,235,0.12)", "rgba(37,99,235,0.35)"] },
    { id: "copper", nombre: "Cobre Antiguo", color: "#d4845a", dark: ["#d4845a", "#e29d78", "#1d0f08", "rgba(212,132,90,0.16)", "rgba(212,132,90,0.38)"], light: ["#9e522d", "#804021", "#ffffff", "rgba(158,82,45,0.12)", "rgba(158,82,45,0.35)"] },
    { id: "orchid", nombre: "Orquídea Suave", color: "#c084fc", dark: ["#c084fc", "#d2a2fd", "#180a26", "rgba(192,132,252,0.16)", "rgba(192,132,252,0.38)"], light: ["#7e22ce", "#6b21a8", "#ffffff", "rgba(126,34,206,0.11)", "rgba(126,34,206,0.35)"] },
  ];

  const TIPOGRAFIAS = [
    { id: "jakarta", nombre: "Plus Jakarta Sans (Moderna)", ui: "'Plus Jakarta Sans', system-ui, sans-serif", display: "'Plus Jakarta Sans', system-ui, sans-serif" },
    { id: "inter", nombre: "Inter (Geométrica limpia)", ui: "'Inter', system-ui, sans-serif", display: "'Inter', system-ui, sans-serif" },
    { id: "outfit", nombre: "Outfit (Contemporánea)", ui: "'Outfit', system-ui, sans-serif", display: "'Outfit', system-ui, sans-serif" },
    { id: "manrope", nombre: "Manrope (Precisa editorial)", ui: "'Manrope', system-ui, sans-serif", display: "'Manrope', system-ui, sans-serif" },
    { id: "dm_sans", nombre: "DM Sans (Minimalista)", ui: "'DM Sans', system-ui, sans-serif", display: "'DM Sans', system-ui, sans-serif" },
    { id: "space_grotesk", nombre: "Space Grotesk (Estudio)", ui: "'Space Grotesk', system-ui, sans-serif", display: "'Space Grotesk', system-ui, sans-serif" },
    { id: "sora", nombre: "Sora (Tecnológica)", ui: "'Sora', system-ui, sans-serif", display: "'Sora', system-ui, sans-serif" },
    { id: "poppins", nombre: "Poppins (Suave geométrica)", ui: "'Poppins', system-ui, sans-serif", display: "'Poppins', system-ui, sans-serif" },
    { id: "nunito", nombre: "Nunito (Amigable redondeada)", ui: "'Nunito', system-ui, sans-serif", display: "'Nunito', system-ui, sans-serif" },
    { id: "rubik", nombre: "Rubik (Equilibrada)", ui: "'Rubik', system-ui, sans-serif", display: "'Rubik', system-ui, sans-serif" },
    { id: "lexend", nombre: "Lexend (Lectura fluida)", ui: "'Lexend', system-ui, sans-serif", display: "'Lexend', system-ui, sans-serif" },
    { id: "atkinson", nombre: "Atkinson Hyperlegible (Alta legibilidad)", ui: "'Atkinson Hyperlegible', system-ui, sans-serif", display: "'Atkinson Hyperlegible', system-ui, sans-serif" },
    { id: "lora", nombre: "Lora (Títulos editoriales)", ui: "'Plus Jakarta Sans', system-ui, sans-serif", display: "'Lora', Georgia, serif" },
    { id: "serif", nombre: "Source Serif 4 (Literaria)", ui: "'Source Serif 4', Georgia, serif", display: "'Source Serif 4', Georgia, serif" },
    { id: "playfair", nombre: "Playfair Display (Revista clásica)", ui: "'Inter', system-ui, sans-serif", display: "'Playfair Display', Georgia, serif" },
    { id: "merriweather", nombre: "Merriweather (Prensa clásica)", ui: "'Merriweather', Georgia, serif", display: "'Merriweather', Georgia, serif" },
    { id: "fraunces", nombre: "Fraunces (Editorial expresiva)", ui: "'DM Sans', system-ui, sans-serif", display: "'Fraunces', Georgia, serif" },
    { id: "jetbrains", nombre: "JetBrains Mono (Técnica)", ui: "'JetBrains Mono', monospace", display: "'JetBrains Mono', monospace" },
    { id: "fira_code", nombre: "Fira Code (Código limpio)", ui: "'Fira Code', monospace", display: "'Fira Code', monospace" },
    { id: "ibm_mono", nombre: "IBM Plex Mono (Archivo técnico)", ui: "'IBM Plex Mono', monospace", display: "'IBM Plex Mono', monospace" },
  ];

  const DEFAULTS = {
    theme: "dark",
    tone: "obsidiana",
    palette: "amber",
    font: "jakarta",
    scale: "normal",
    animations: true,
    cloudAutoSync: true,
    audioMaster: 0.85,
    audioMusic: 0.65,
    audioAmbience: 0.70,
    audioSfx: 0.85,
  };

  let prefs = { ...DEFAULTS };

  function normalizarTono(theme, tone) {
    const lista = TONOS[theme === "light" ? "light" : "dark"];
    return lista.some((t) => t.id === tone) ? tone : lista[0].id;
  }

  function cargar() {
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (raw) prefs = { ...DEFAULTS, ...JSON.parse(raw) };
    } catch {
      prefs = { ...DEFAULTS };
    }
    prefs.tone = normalizarTono(prefs.theme, prefs.tone);
    if (!PALETAS.some((p) => p.id === prefs.palette)) prefs.palette = DEFAULTS.palette;
    if (!TIPOGRAFIAS.some((f) => f.id === prefs.font)) prefs.font = DEFAULTS.font;
    aplicar();
    return obtener();
  }

  function guardar(patch) {
    const next = { ...prefs, ...(patch || {}) };
    next.tone = normalizarTono(next.theme, next.tone);
    if (!PALETAS.some((p) => p.id === next.palette)) next.palette = DEFAULTS.palette;
    if (!TIPOGRAFIAS.some((f) => f.id === next.font)) next.font = DEFAULTS.font;
    prefs = next;
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(prefs));
    } catch {}
    aplicar();
    return obtener();
  }

  function restaurar() {
    return guardar({ ...DEFAULTS });
  }

  function aplicar() {
    const html = document.documentElement;
    const isLight = prefs.theme === "light";
    html.setAttribute("data-lib-theme", isLight ? "light" : "dark");
    html.setAttribute("data-lib-scale", prefs.scale || "normal");
    html.setAttribute("data-lib-anim", prefs.animations ? "on" : "off");

    // 1) Aplicar tono de superficie
    const listaTonos = TONOS[isLight ? "light" : "dark"];
    const tonoObj = listaTonos.find((t) => t.id === prefs.tone) || listaTonos[0];
    for (const [k, v] of Object.entries(tonoObj.vars)) {
      html.style.setProperty(k, v);
    }

    // 2) Aplicar paleta de acento
    const palObj = PALETAS.find((p) => p.id === prefs.palette) || PALETAS[0];
    const [acc, hov, fg, soft, ring] = isLight ? palObj.light : palObj.dark;
    html.style.setProperty("--lib-accent", acc);
    html.style.setProperty("--lib-accent-hover", hov);
    html.style.setProperty("--lib-accent-fg", fg);
    html.style.setProperty("--lib-accent-soft", soft);
    html.style.setProperty("--lib-accent-ring", ring);

    // 3) Aplicar tipografía
    const fontObj = TIPOGRAFIAS.find((f) => f.id === prefs.font) || TIPOGRAFIAS[0];
    html.style.setProperty("--lib-font-ui", fontObj.ui);
    html.style.setProperty("--lib-font-display", fontObj.display);
  }

  function obtener() {
    return { ...prefs };
  }

  EZ.TemasBiblioteca = {
    TONOS,
    PALETAS,
    TIPOGRAFIAS,
    DEFAULTS,
    cargar,
    guardar,
    restaurar,
    aplicar,
    obtener,
  };
})();
