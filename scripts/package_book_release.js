// Empaqueta un libro interactivo (story.json + audios .mp3) para subirlo como Release Asset
// a su repositorio privado en GitHub (demo.zip sin cifrar o completo.zip cifrado con AES-256-GCM).
//
// Uso:
//   node scripts/package_book_release.js --book-id la-ultima-entrega --kind full --input ./mi_libro --out ./completo.zip --key-b64 <CLAVE_AES>
//   node scripts/package_book_release.js --book-id la-ultima-entrega --kind demo --input ./mi_demo  --out ./demo.zip

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const zlib = require("zlib");

function parseArgs(argv) {
  const out = {};
  for (let i = 2; i < argv.length; i += 2) {
    const k = String(argv[i] || "").replace(/^--/, "");
    out[k] = argv[i + 1];
  }
  return out;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return (c ^ 0xffffffff) >>> 0;
}

function crearZip(entries) {
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  for (const { name, data } of entries) {
    const nameBuf = Buffer.from(name.replace(/\\/g, "/"), "utf8");
    const raw = Buffer.isBuffer(data) ? data : Buffer.from(data, "utf8");
    const crc = crc32(raw);
    const compressed = zlib.deflateRawSync(raw);
    const useDeflate = compressed.length < raw.length;
    const body = useDeflate ? compressed : raw;
    const method = useDeflate ? 8 : 0;

    const lh = Buffer.alloc(30);
    lh.writeUInt32LE(0x04034b50, 0);
    lh.writeUInt16LE(20, 4);
    lh.writeUInt16LE(0x0800, 6);
    lh.writeUInt16LE(method, 8);
    lh.writeUInt32LE(crc, 14);
    lh.writeUInt32LE(body.length, 18);
    lh.writeUInt32LE(raw.length, 22);
    lh.writeUInt16LE(nameBuf.length, 26);

    localParts.push(lh, nameBuf, body);

    const ch = Buffer.alloc(46);
    ch.writeUInt32LE(0x02014b50, 0);
    ch.writeUInt16LE(20, 4);
    ch.writeUInt16LE(20, 6);
    ch.writeUInt16LE(0x0800, 8);
    ch.writeUInt16LE(method, 10);
    ch.writeUInt32LE(crc, 16);
    ch.writeUInt32LE(body.length, 20);
    ch.writeUInt32LE(raw.length, 24);
    ch.writeUInt16LE(nameBuf.length, 28);
    ch.writeUInt32LE(offset, 42);

    centralParts.push(ch, nameBuf);
    offset += lh.length + nameBuf.length + body.length;
  }

  const centralBuf = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);

  return Buffer.concat([...localParts, centralBuf, eocd]);
}

const args = parseArgs(process.argv);
if (!args["book-id"] || !args["input"] || !args["out"]) {
  console.log("Uso: node scripts/package_book_release.js --book-id <id> --kind <demo|full|audio> --input <carpeta> --out <archivo.zip> [--key-b64 <clave>]");
  process.exit(1);
}

const bookId = args["book-id"];
const kind = args["kind"] === "full" ? "full" : args["kind"] === "audio" ? "audio" : "demo";
const inputDir = path.resolve(args["input"]);
const outFile = path.resolve(args["out"]);

const entries = [];
const audioDir = path.join(inputDir, "audio");

if (kind === "audio") {
  let count = 0;
  if (fs.existsSync(audioDir)) {
    for (const fn of fs.readdirSync(audioDir).sort()) {
      if (fn.toLowerCase().endsWith(".mp3")) {
        entries.push({ name: `audio/${fn}`, data: fs.readFileSync(path.join(audioDir, fn)) });
        count++;
      }
    }
  }
  if (!count) {
    console.error("ERROR: No se encontraron archivos .mp3 dentro de audio/ para generar audio.zip.");
    process.exit(1);
  }
  entries.push({
    name: "audio.manifest.json",
    data: JSON.stringify({
      format: "elapszero-book-audio-v1",
      bookId,
      count,
      packagedAt: new Date().toISOString(),
    }, null, 2),
  });
} else {
  const storyPath = path.join(inputDir, "story.json");
  if (!fs.existsSync(storyPath)) {
    console.error("ERROR: La carpeta de entrada debe contener story.json con las escenas del libro.");
    process.exit(1);
  }
  const storyRaw = fs.readFileSync(storyPath, "utf8");

  if (kind === "full") {
    const keyB64 = String(args["key-b64"] || process.env.CONTENT_KEY_B64 || "").trim();
    const keyBuf = Buffer.from(keyB64, "base64");
    if (keyBuf.length !== 32) {
      console.error("ERROR: Para empaquetar kind=full debes indicar --key-b64 (32 bytes en base64).");
      process.exit(1);
    }
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv("aes-256-gcm", keyBuf, iv);
    const ct = Buffer.concat([cipher.update(Buffer.from(storyRaw, "utf8")), cipher.final()]);
    const tag = cipher.getAuthTag();
    const encPayload = {
      v: 1,
      alg: "AES-256-GCM",
      bookId,
      iv: iv.toString("base64"),
      data: Buffer.concat([ct, tag]).toString("base64"),
    };
    entries.push({ name: "story.enc.json", data: JSON.stringify(encPayload) });
  } else {
    entries.push({ name: "story.json", data: storyRaw });
  }

  const manifest = {
    format: "elapszero-book-pkg-v1",
    bookId,
    kind,
    encrypted: kind === "full",
    packagedAt: new Date().toISOString(),
  };
  entries.push({ name: "book.manifest.json", data: JSON.stringify(manifest, null, 2) });
}

fs.writeFileSync(outFile, crearZip(entries));
console.log(`[package_book_release] Generado ${outFile} (${entries.length} archivos, kind=${kind}).`);
