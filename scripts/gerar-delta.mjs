// Zip só dos arquivos que mudaram entre duas pastas.
// Se passar de 120 MB, não há pacote parcial: a atualização usa o setup inteiro.
import { createHash } from "node:crypto";
import { readdir, readFile, stat, writeFile } from "node:fs/promises";
import { join, relative } from "node:path";
import { crc32, deflateRawSync } from "node:zlib";

const LIMIT = 120 * 1024 * 1024;

async function tree(dir) {
  const out = new Map();
  async function walk(current) {
    for (const entry of await readdir(current, { withFileTypes: true })) {
      const path = join(current, entry.name);
      if (entry.isDirectory()) await walk(path);
      else if (entry.isFile()) {
        const body = await readFile(path);
        out.set(relative(dir, path).replaceAll("\\", "/"), body);
      }
    }
  }
  await walk(dir);
  return out;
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

const [previous, next, target] = process.argv.slice(2);
if (!previous || !next || !target) {
  console.error("uso: node scripts/gerar-delta.mjs pasta-anterior pasta-nova saida.zip");
  process.exit(1);
}
const before = await tree(previous);
const after = await tree(next);
const changed = [];
for (const [name, body] of after) {
  const old = before.get(name);
  const same = old && createHash("sha256").update(old).digest("hex") === createHash("sha256").update(body).digest("hex");
  if (!same) changed.push([name, body]);
}
const packed = zip(changed);
const info = await stat(previous).catch(() => null);
if (!info || packed.length > LIMIT) {
  console.log(JSON.stringify({ delta: false, reason: packed.length > LIMIT ? "acima de 120 MB" : "sem base", files: changed.length }));
  process.exit(0);
}
await writeFile(target, packed);
console.log(JSON.stringify({ delta: true, files: changed.length, bytes: packed.length, out: target }));
