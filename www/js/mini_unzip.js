// -*- coding: utf-8 -*-
// Descompresor ZIP ligero sin dependencias externas (Store + Deflate nativo vía DecompressionStream)
// y utilidades seguras de conversión Base64 para PC, Android y Web.

(() => {
  const EZ = (window.ELAPSZERO = window.ELAPSZERO || {});

  async function inflateRaw(u8) {
    if (typeof DecompressionStream === "undefined") {
      throw new Error("Este entorno no admite DecompressionStream para descomprimir paquetes ZIP.");
    }
    const ds = new DecompressionStream("deflate-raw");
    const writer = ds.writable.getWriter();
    writer.write(u8);
    writer.close();
    const out = await new Response(ds.readable).arrayBuffer();
    return new Uint8Array(out);
  }

  async function descomprimirZip(arrayBuffer) {
    const bytes = new Uint8Array(arrayBuffer);
    if (bytes.length < 22) {
      throw new Error("El archivo descargado está incompleto o vacío.");
    }
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

    // Localizar End of Central Directory (0x06054b50)
    let eocdPos = -1;
    const minPos = Math.max(0, bytes.length - 65557);
    for (let i = bytes.length - 22; i >= minPos; i--) {
      if (view.getUint32(i, true) === 0x06054b50) {
        eocdPos = i;
        break;
      }
    }
    if (eocdPos === -1) {
      throw new Error("El archivo descargado no es un paquete ZIP válido.");
    }

    const totalEntries = view.getUint16(eocdPos + 10, true);
    const cdOffset = view.getUint32(eocdPos + 16, true);
    const decoder = new TextDecoder("utf-8");

    const files = [];
    let pos = cdOffset;

    for (let idx = 0; idx < totalEntries; idx++) {
      if (pos + 46 > bytes.length || view.getUint32(pos, true) !== 0x02014b50) break;
      const method = view.getUint16(pos + 10, true);
      const compSize = view.getUint32(pos + 20, true);
      const nameLen = view.getUint16(pos + 28, true);
      const extraLen = view.getUint16(pos + 30, true);
      const commentLen = view.getUint16(pos + 32, true);
      const localHeaderOffset = view.getUint32(pos + 42, true);

      const nameBytes = bytes.subarray(pos + 46, pos + 46 + nameLen);
      const name = decoder.decode(nameBytes).replace(/\\/g, "/").replace(/^\/+/, "");
      pos += 46 + nameLen + extraLen + commentLen;

      if (!name || name.endsWith("/") || name.includes("..")) continue;
      if (localHeaderOffset + 30 > bytes.length || view.getUint32(localHeaderOffset, true) !== 0x04034b50) continue;

      const lhNameLen = view.getUint16(localHeaderOffset + 26, true);
      const lhExtraLen = view.getUint16(localHeaderOffset + 28, true);
      const dataStart = localHeaderOffset + 30 + lhNameLen + lhExtraLen;
      const compSlice = bytes.subarray(dataStart, dataStart + compSize);

      let rawData;
      if (method === 0) {
        rawData = new Uint8Array(compSlice);
      } else if (method === 8) {
        rawData = await inflateRaw(compSlice);
      } else {
        throw new Error(`Método de compresión ZIP no soportado (${method}) en ${name}.`);
      }

      files.push({ path: name, bytes: rawData });
    }

    return files;
  }

  function bytesToBase64(u8) {
    let bin = "";
    const chunk = 0x8000;
    for (let i = 0; i < u8.length; i += chunk) {
      bin += String.fromCharCode.apply(null, u8.subarray(i, i + chunk));
    }
    return btoa(bin);
  }

  function base64ToBytes(b64) {
    const clean = String(b64 || "").replace(/\s+/g, "");
    const bin = atob(clean);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  EZ.MiniUnzip = {
    descomprimirZip,
    bytesToBase64,
    base64ToBytes,
  };
})();
