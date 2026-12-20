// @ts-nocheck
// Lê a última tag do GitHub e, no Windows instalado, baixa o setup e aplica com o programa fechado.
import { spawn, execFile } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);
const REPO = "fezanin2303/App_gestao_veritas";
const API = `https://api.github.com/repos/${REPO}/releases/latest`;

function desktop() {
  return process.env.FLUXO_DESKTOP === "1" && process.platform === "win32";
}

async function token() {
  const fromEnv = process.env.GH_TOKEN || process.env.GITHUB_TOKEN || "";
  if (fromEnv || desktop()) return fromEnv;
  try {
    const { stdout } = await execFileAsync("gh", ["auth", "token"], { timeout: 4000 });
    return stdout.trim();
  } catch {
    return "";
  }
}

function headers(auth, download = false) {
  return {
    Accept: download ? "application/octet-stream" : "application/vnd.github+json",
    "User-Agent": "fluxo-consultorio",
    ...(auth ? { Authorization: `Bearer ${auth}` } : {}),
  };
}

function versionOf(tag) {
  return String(tag ?? "").replace(/^v/i, "");
}

export async function readLatest() {
  const auth = await token();
  const response = await fetch(API, { headers: headers(auth) });
  let release = null;
  if (response.ok) release = await response.json();
  if (!release) {
    const list = await fetch(`https://api.github.com/repos/${REPO}/releases?per_page=1`, { headers: headers(auth) });
    if (!list.ok) return { ok: false, error: list.status === 404 ? "repositorio-privado" : "github", status: list.status };
    const items = await list.json();
    release = Array.isArray(items) ? items[0] : null;
  }
  if (!release?.tag_name) return { ok: false, error: "sem-tag", status: 404 };
  const assets = Array.isArray(release.assets) ? release.assets : [];
  const setup = assets.find((item) => String(item.name).toLowerCase().endsWith(".exe"));
  const delta = assets.find((item) => String(item.name).toLowerCase().includes("delta") && String(item.name).endsWith(".zip"));
  const manifestAsset = assets.find((item) => item.name === "latest.json");
  let extra = {};
  if (manifestAsset) {
    const file = await fetch(manifestAsset.url, { headers: headers(auth, true), redirect: "follow" });
    if (file.ok) {
      try {
        extra = await file.json();
      } catch {
        extra = {};
      }
    }
  }
  const version = versionOf(extra.version || release.tag_name);
  return {
    ok: true,
    version,
    tag: release.tag_name,
    channel: extra.channel || "stable",
    package: "setup",
    setup: extra.setup || setup?.name || "",
    setupUrl: setup?.browser_download_url || `https://github.com/${REPO}/releases/download/${release.tag_name}/${extra.setup || ""}`,
    setupAsset: setup?.url || "",
    delta: extra.delta || delta?.name || "",
    deltaUrl: delta?.browser_download_url || "",
    deltaAsset: delta?.url || "",
    deltaFrom: extra.deltaFrom || "",
    portable: false,
    notes: extra.notes || release.body || "",
    htmlUrl: release.html_url,
    publishedAt: release.published_at,
    desktop: desktop(),
    source: "github",
  };
}

async function download(url, auth, target) {
  const response = await fetch(url, { headers: headers(auth, true), redirect: "follow" });
  if (!response.ok) throw new Error(`download ${response.status}`);
  await writeFile(target, Buffer.from(await response.arrayBuffer()));
}

export async function applyLatest(localVersion) {
  if (!desktop()) return { status: 409, body: { ok: false, error: "somente-windows" } };
  const latest = await readLatest();
  if (!latest.ok) return { status: 502, body: latest };
  const auth = await token();
  const useDelta = Boolean(latest.delta && latest.deltaFrom && latest.deltaFrom === localVersion && latest.deltaAsset);
  const assetUrl = useDelta ? latest.deltaAsset : latest.setupAsset;
  if (!assetUrl) return { status: 404, body: { ok: false, error: "sem-pacote" } };
  const folder = join(tmpdir(), "fluxo-atualizacao");
  await mkdir(folder, { recursive: true });
  const file = join(folder, useDelta ? latest.delta : latest.setup);
  await download(assetUrl, auth, file);
  const installDir = dirname(process.execPath);
  const script = join(folder, "aplicar.ps1");
  const body = useDelta
    ? `param([int]$PidAlvo, [string]$Zip, [string]$Destino)
Wait-Process -Id $PidAlvo -ErrorAction SilentlyContinue
Start-Sleep -Seconds 1
$stage = Join-Path $env:TEMP "fluxo-delta"
if (Test-Path $stage) { Remove-Item $stage -Recurse -Force }
Expand-Archive -Path $Zip -DestinationPath $stage -Force
Copy-Item -Path (Join-Path $stage '*') -Destination $Destino -Recurse -Force
Start-Process -FilePath (Join-Path $Destino 'Fluxo.exe')`
    : `param([int]$PidAlvo, [string]$Setup, [string]$Destino)
Wait-Process -Id $PidAlvo -ErrorAction SilentlyContinue
Start-Sleep -Seconds 1
Start-Process -FilePath $Setup -ArgumentList '/S' -Wait -Verb RunAs
Start-Process -FilePath (Join-Path $Destino 'Fluxo.exe')`;
  await writeFile(script, body, "utf8");
  const child = spawn(
    "powershell.exe",
    ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", script, String(process.ppid), file, installDir],
    { detached: true, stdio: "ignore", windowsHide: true },
  );
  child.unref();
  setTimeout(() => {
    try {
      process.kill(process.ppid);
    } catch {
      /* a janela já fechou */
    }
    process.exit(0);
  }, 500);
  return { status: 202, body: { ok: true, version: latest.version, from: localVersion, mode: useDelta ? "delta" : "setup" } };
}

export async function handleLatest(method, path, payload) {
  const verb = String(method ?? "GET").toUpperCase();
  if (path === "/api/latest" && verb === "GET") {
    try {
      const body = await readLatest();
      return { status: body.ok ? 200 : 502, body };
    } catch {
      return { status: 502, body: { ok: false, error: "sem-rede", source: "github" } };
    }
  }
  if (path === "/api/atualizar" && verb === "POST") {
    try {
      return await applyLatest(payload?.version || "");
    } catch {
      return { status: 502, body: { ok: false, error: "download" } };
    }
  }
  return { status: 404, body: { ok: false } };
}
