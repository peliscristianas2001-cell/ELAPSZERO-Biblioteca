// -*- coding: utf-8 -*-
// Cargador temprano de actualizaciones OTA web (sobreescribe CSS/JS en memoria sin reinstalar APK/EXE).
(() => {
  const EZ = (window.ELAPSZERO = window.ELAPSZERO || {});
  const OTA_META_KEY = "ez_bib_ota_web_meta_v1";

  function obtenerMetaOta() {
    try {
      const raw = localStorage.getItem(OTA_META_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  EZ.OtaWeb = {
    OTA_META_KEY,
    obtenerMetaOta,
    obtenerVersionEfectiva: () => {
      const meta = obtenerMetaOta();
      const baseVer = String((EZ.CONFIG && EZ.CONFIG.APP_VERSION) || "1.0.0");
      if (!meta || !meta.version) return baseVer;
      return meta.version;
    },
  };
})();
