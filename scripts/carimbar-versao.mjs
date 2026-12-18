// Grava o número da tag em versão, manifesto local e instalador.
import { readFile, writeFile } from "node:fs/promises";

const tag = process.argv[2] || process.env.RELEASE_TAG || "";
const version = tag.replace(/^v/i, "");
if (!/^\d+\.\d+\.\d+$/.test(version)) {
  console.error("uso: node scripts/carimbar-versao.mjs v1.0.003");
  process.exit(1);
}
const parts = version.split(".").map((part) => String(Number(part)));
while (parts.length < 4) parts.push("0");
const product = parts.join(".");
const setup = `Fluxo-Setup-${version}.exe`;

const releasePath = new URL("../src/lib/finance/release.ts", import.meta.url);
const release = await readFile(releasePath, "utf8");
await writeFile(releasePath, release.replace(/export const APP_VERSION = "[^"]+";/, `export const APP_VERSION = "${version}";`));

const publicPath = new URL("../public/release.json", import.meta.url);
const manifest = JSON.parse(await readFile(publicPath, "utf8"));
manifest.version = version;
manifest.setup = setup;
manifest.portable = false;
manifest.notes = "A atualização lê a última tag do GitHub. O setup instala em Arquivos de Programas. O banco fica no computador.";
await writeFile(publicPath, JSON.stringify(manifest, null, 2) + "\n");

const nsiPath = new URL("./instalador-windows.nsi", import.meta.url);
let nsi = await readFile(nsiPath, "utf8");
nsi = nsi.replace(/OutFile "[^"]+"/, `OutFile "..\\artifacts\\${setup}"`);
nsi = nsi.replace(/VIProductVersion "[^"]+"/, `VIProductVersion "${product}"`);
nsi = nsi.replace(/VIAddVersionKey "FileVersion" "[^"]+"/, `VIAddVersionKey "FileVersion" "${version}"`);
nsi = nsi.replace(/VIAddVersionKey "ProductVersion" "[^"]+"/, `VIAddVersionKey "ProductVersion" "${version}"`);
nsi = nsi.replace(/"DisplayVersion" "[^"]+"/, `"DisplayVersion" "${version}"`);
await writeFile(nsiPath, nsi);
console.log(JSON.stringify({ version, setup, product }));
