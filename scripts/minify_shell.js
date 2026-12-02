const fs = require("fs");
const path = require("path");

async function main() {
  let minify;
  try {
    ({ minify } = require("terser"));
  } catch {
    console.log("[minify_shell] terser no instalado; se omite minificación.");
    return;
  }

  const wwwDir = path.resolve(__dirname, "..", "www");
  const targets = [];

  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.isFile() && entry.name.endsWith(".js") && entry.name !== "sw.js") targets.push(full);
    }
  }
  walk(wwwDir);

  let before = 0, after = 0;
  for (const fp of targets) {
    const code = fs.readFileSync(fp, "utf8");
    before += Buffer.byteLength(code, "utf8");
    const res = await minify(code, {
      compress: { drop_console: false, passes: 1 },
      mangle: { toplevel: false },
      format: { comments: false },
    });
    if (res && typeof res.code === "string") {
      fs.writeFileSync(fp, res.code, "utf8");
      after += Buffer.byteLength(res.code, "utf8");
    }
  }
  console.log(`[minify_shell] ${targets.length} archivos compactados (${Math.round(before / 1024)} KB -> ${Math.round(after / 1024)} KB).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
