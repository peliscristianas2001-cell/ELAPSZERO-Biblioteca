const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));

function calcularVersionCode(verStr) {
  const parts = String(verStr || "1.0.0").split(".").map((n) => parseInt(n, 10) || 0);
  return Math.max(1, (parts[0] || 1) * 10000 + (parts[1] || 0) * 100 + (parts[2] || 0));
}

const manifestPath = path.join(root, "android", "app", "src", "main", "AndroidManifest.xml");
if (!fs.existsSync(manifestPath)) {
  console.error("[configure_android] No se encontró AndroidManifest.xml.");
  process.exit(1);
}
let manifest = fs.readFileSync(manifestPath, "utf8");

if (!manifest.includes("REQUEST_INSTALL_PACKAGES")) {
  manifest = manifest.replace(
    "<application",
    '    <uses-permission android:name="android.permission.REQUEST_INSTALL_PACKAGES" />\n\n    <application'
  );
}

if (!manifest.includes('android:scheme="elapszero"')) {
  const idx = manifest.indexOf("</activity>");
  if (idx === -1) {
    console.error("[configure_android] No se encontró </activity> en AndroidManifest.xml.");
    process.exit(1);
  }
  const intentFilter = [
    "            <intent-filter>",
    '                <action android:name="android.intent.action.VIEW" />',
    '                <category android:name="android.intent.category.DEFAULT" />',
    '                <category android:name="android.intent.category.BROWSABLE" />',
    '                <data android:scheme="elapszero" />',
    "            </intent-filter>",
  ].join("\n");
  manifest = manifest.slice(0, idx) + intentFilter + "\n        " + manifest.slice(idx);
}
fs.writeFileSync(manifestPath, manifest, "utf8");

const gradlePath = path.join(root, "android", "app", "build.gradle");
if (!fs.existsSync(gradlePath)) {
  console.error("[configure_android] No se encontró android/app/build.gradle.");
  process.exit(1);
}
let gradle = fs.readFileSync(gradlePath, "utf8");
const vCode = calcularVersionCode(pkg.version);
const vName = String(pkg.version || "1.0.0");
gradle = gradle.replace(/versionCode\s+\d+/, `versionCode ${vCode}`);
gradle = gradle.replace(/versionName\s+"[^"]+"/, `versionName "${vName}"`);

const ksB64 = String(process.env.ANDROID_KEYSTORE_BASE64 || "").replace(/\s+/g, "");
if (ksB64) {
  const ksPath = path.join(root, "android", "app", "elapszero-release.jks");
  fs.writeFileSync(ksPath, Buffer.from(ksB64, "base64"));
  if (!gradle.includes("signingConfigs")) {
    const signingBlock = [
      "    signingConfigs {",
      "        release {",
      '            storeFile file("elapszero-release.jks")',
      '            storePassword System.getenv("ANDROID_KEYSTORE_PASSWORD")',
      '            keyAlias System.getenv("ANDROID_KEY_ALIAS")',
      '            keyPassword System.getenv("ANDROID_KEY_PASSWORD")',
      "        }",
      "    }",
      "    buildTypes {",
    ].join("\n");
    gradle = gradle.replace("buildTypes {", signingBlock);
    gradle = gradle.replace(/(buildTypes\s*\{\s*release\s*\{)/, "$1\n            signingConfig signingConfigs.release");
  }
  console.log(`[configure_android] Firma Release lista (v${vName}, code ${vCode}).`);
} else {
  console.log(`[configure_android] Sin ANDROID_KEYSTORE_BASE64; modo Debug (v${vName}, code ${vCode}).`);
}

fs.writeFileSync(gradlePath, gradle, "utf8");
