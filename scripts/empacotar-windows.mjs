// Monta o setup quando uma tag v* chega. Também grava latest.json, manifest.json e o zip delta.
import { createHash } from "node:crypto";
import { spawn } from "node:child_process";
import { createWriteStream } from "node:fs";
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { deflateRawSync, crc32 } from "node:zlib";
import { pipeline } from "node:stream/promises";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const tag = process.env.RELEASE_TAG || "";
const version = tag.replace(/^v/i, "");
if (!/^\d+\.\d+\.\d+$/.test(version)) {
  console.error("defina RELEASE_TAG=v1.0.003");
  process.exit(1);
}

function run(command, args, env = process.env) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { cwd: root, env, stdio: "inherit" });
    child.on("error", reject);
    child.on("exit", (code) => (code === 0 ? resolve() : reject(new Error(`${command} saiu com ${code}`))));
  });
}

async function which(names) {
  const path = pathExtra.split(":");
  const { access } = await import("node:fs/promises");
  const { constants } = await import("node:fs");
  for (const name of names) {
    if (name.includes("/")) {
      try {
        await access(name, constants.X_OK);
        return name;
      } catch {
        continue;
      }
    }
    for (const dir of path) {
      const candidate = join(dir, name);
      try {
        await access(candidate, constants.X_OK);
        return candidate;
      } catch {
        /* próximo diretório */
      }
    }
  }
  return "";
}

function zip(files) {
  const locals = [];
  const centrals = [];
  let offset = 0;
  for (const [name, body] of files) {
    const compressed = deflateRawSync(body);
    const nameBytes = Buffer.from(name);
    const crc = crc32(body);
    const local = Buffer.alloc(30 + nameBytes.length);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(8, 8);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(compressed.length, 18);
    local.writeUInt32LE(body.length, 22);
    local.writeUInt16LE(nameBytes.length, 26);
    nameBytes.copy(local, 30);
    locals.push(local, compressed);
    const central = Buffer.alloc(46 + nameBytes.length);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(8, 10);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(compressed.length, 20);
    central.writeUInt32LE(body.length, 24);
    central.writeUInt16LE(nameBytes.length, 28);
    central.writeUInt32LE(offset, 42);
    nameBytes.copy(central, 46);
    centrals.push(central);
    offset += local.length + compressed.length;
  }
  const central = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(central.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, central, end]);
}

async function filesOf(dir) {
  const out = [];
  async function walk(current) {
    for (const entry of await readdir(current, { withFileTypes: true })) {
      const path = join(current, entry.name);
      if (entry.isDirectory()) await walk(path);
      else out.push(path);
    }
  }
  await walk(dir);
  return out;
}

async function download(url, target) {
  const response = await fetch(url);
  if (!response.ok || !response.body) throw new Error(`download ${url} ${response.status}`);
  await pipeline(response.body, createWriteStream(target));
}

const pathExtra = ["/opt/nsisroot/usr/bin", process.env.PATH].filter(Boolean).join(":");
const env = { ...process.env, PATH: pathExtra, FLUXO_DESKTOP: "1" };
await run("node", ["scripts/carimbar-versao.mjs", tag], env);
await run("node", ["scripts/with-app-env.mjs", "vite", "build"], { ...env, PATH: `${join(root, "node_modules/.bin")}:${pathExtra}` });

const desktop = join(root, "desktop-app");
await rm(desktop, { recursive: true, force: true });
await mkdir(desktop, { recursive: true });
await mkdir(join(root, "artifacts"), { recursive: true });
await run("cp", ["-a", join(root, ".output/server"), join(desktop, "server")], env);
await run("cp", ["-a", join(root, ".output/public"), join(desktop, "public")], env);

const nodeExe = join(desktop, "node.exe");
await download("https://nodejs.org/dist/v22.21.1/win-x64/node.exe", nodeExe);

const cache = join(root, ".cache/windows");
await mkdir(join(cache, "case"), { recursive: true });
const webviewHeader = join(cache, "webview-0.12.0/core/include/webview/webview.h");
try {
  await readFile(webviewHeader);
} catch {
  await download("https://codeload.github.com/webview/webview/tar.gz/refs/tags/0.12.0", join(cache, "webview.tar.gz"));
  await run("tar", ["-xzf", join(cache, "webview.tar.gz"), "-C", cache], env);
  await download("https://www.nuget.org/api/v2/package/Microsoft.Web.WebView2/1.0.2903.40", join(cache, "webview2.zip"));
  await run("python3", ["-c", `import zipfile; zipfile.ZipFile(${JSON.stringify(join(cache, "webview2.zip"))}).extractall(${JSON.stringify(join(cache, "wv2"))})`], env);
}
const tokenCandidates = [
  "/usr/x86_64-w64-mingw32/include/eventtoken.h",
  "/usr/share/mingw-w64/include/eventtoken.h",
  "/opt/nsisroot/usr/x86_64-w64-mingw32/include/eventtoken.h",
  "/opt/nsisroot/usr/share/mingw-w64/include/eventtoken.h",
];
let tokenHeader = "";
for (const candidate of tokenCandidates) {
  try {
    await readFile(candidate);
    tokenHeader = candidate;
    break;
  } catch {
    /* próximo */
  }
}
if (!tokenHeader) throw new Error("EventToken.h do mingw não encontrado");
await run("ln", ["-sfn", tokenHeader, join(cache, "case/EventToken.h")], env);

const gxx = (await which(["x86_64-w64-mingw32-g++-win32", "x86_64-w64-mingw32-g++"])) || "";
if (!gxx) throw new Error("falta o compilador mingw");
const includeMingw = (await readFile("/usr/x86_64-w64-mingw32/include/windows.h").then(() => "/usr/x86_64-w64-mingw32/include").catch(() => "/opt/nsisroot/usr/x86_64-w64-mingw32/include"));
await run(gxx, [
  "-std=c++17", "-O2", "-mwindows", "-static-libgcc", "-static-libstdc++",
  `-I${join(cache, "case")}`,
  `-I${join(cache, "webview-0.12.0/core/include")}`,
  `-I${join(cache, "wv2/build/native/include")}`,
  `-I${includeMingw}`,
  "-o", join(desktop, "Fluxo.exe"),
  join(root, "scripts/fluxo-launcher.cpp"),
  "-lole32", "-lshell32", "-lshlwapi", "-luser32", "-lgdi32", "-luuid", "-lversion", "-ldwmapi", "-lws2_32", "-ladvapi32",
], env);

const hashes = {};
for (const file of await filesOf(desktop)) {
  const body = await readFile(file);
  hashes[relative(desktop, file).replaceAll("\\", "/")] = createHash("sha256").update(body).digest("hex");
}
await writeFile(join(root, "artifacts/manifest.json"), JSON.stringify(hashes, null, 2));

let deltaName = "";
let deltaFrom = "";
try {
  const headers = { Accept: "application/vnd.github+json", "User-Agent": "fluxo-consultorio" };
  if (process.env.GH_TOKEN || process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GH_TOKEN || process.env.GITHUB_TOKEN}`;
  const list = await fetch("https://api.github.com/repos/fezanin2303/App_gestao_veritas/releases?per_page=5", { headers });
  const releases = list.ok ? await list.json() : [];
  const previous = releases.find((item) => item.tag_name !== tag);
  const asset = previous?.assets?.find((item) => item.name === "manifest.json");
  if (asset) {
    const old = await fetch(asset.url, { headers: { ...headers, Accept: "application/octet-stream" }, redirect: "follow" }).then((item) => item.json());
    const changed = [];
    for (const [name, hash] of Object.entries(hashes)) {
      if (old[name] === hash) continue;
      changed.push([name, await readFile(join(desktop, name))]);
    }
    const packed = zip(changed);
    if (changed.length > 0 && packed.length <= 120 * 1024 * 1024) {
      deltaFrom = String(previous.tag_name).replace(/^v/i, "");
      deltaName = `Fluxo-delta-${deltaFrom}-${version}.zip`;
      await writeFile(join(root, "artifacts", deltaName), packed);
    }
  }
} catch {
  deltaName = "";
  deltaFrom = "";
}

const setup = `Fluxo-Setup-${version}.exe`;
await run("makensis", [join(root, "scripts/instalador-windows.nsi")], env);
const latest = {
  version,
  tag,
  channel: "stable",
  package: "setup",
  setup,
  portable: false,
  delta: deltaName,
  deltaFrom,
  notes: "Tag do GitHub. O setup instala em Arquivos de Programas. O banco fica no computador.",
};
await writeFile(join(root, "artifacts/latest.json"), JSON.stringify(latest, null, 2) + "\n");
console.log(JSON.stringify({ ok: true, version, setup, delta: deltaName || null }));
