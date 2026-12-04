const fs = require("fs");
const path = require("path");
const { flipFuses, FuseVersion, FuseV1Options } = require("@electron/fuses");

exports.default = async function afterPack(context) {
  if (context.electronPlatformName !== "win32") return;

  const expected = path.join(context.appOutDir, `${context.packager.appInfo.productFilename}.exe`);
  let exePath = fs.existsSync(expected) ? expected : "";

  if (!exePath) {
    const candidates = fs.readdirSync(context.appOutDir).filter(
      (f) => f.toLowerCase().endsWith(".exe") && !/^uninstall/i.test(f) && !/^elevate/i.test(f)
    );
    if (candidates.length) exePath = path.join(context.appOutDir, candidates[0]);
  }

  if (!exePath || !fs.existsSync(exePath)) {
    throw new Error(`[afterPack] No se encontró el ejecutable .exe en ${context.appOutDir}`);
  }

  console.log(`[afterPack] Aplicando Electron Fuses en: ${exePath}`);
  await flipFuses(exePath, {
    version: FuseVersion.V1,
    [FuseV1Options.RunAsNode]: false,
    [FuseV1Options.EnableCookieEncryption]: true,
    [FuseV1Options.EnableNodeOptionsEnvironmentVariable]: false,
    [FuseV1Options.EnableNodeCliInspectArguments]: false,
    [FuseV1Options.OnlyLoadAppFromAsar]: true,
  });
  console.log("[afterPack] Electron Fuses aplicados correctamente.");
};
