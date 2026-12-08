import { cp, mkdir, readFile, readdir, rm, stat, writeFile } from "node:fs/promises";
import { join, resolve, dirname, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { deflateRawSync } from "node:zlib";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

const crct = (() => {
  const tbl = new Uint32Array(256);
  for (let i = 0; i < 256; i += 1) {
    let c = i;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    tbl[i] = c >>> 0;
  }
  return tbl;
})();

const crc3 = (buffer) => {
  let crc = 0xffffffff;
  for (let i = 0; i < buffer.length; i += 1) crc = crct[(crc ^ buffer[i]) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
};

const walk = async (dir, base = dir, prefix = "") => {
  const entries = await readdir(dir, { withFileTypes: true });
  const fls = [];
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) fls.push(...(await walk(full, base, prefix)));
    else fls.push({ full, name: `${prefix}${relative(base, full).split("\\").join("/")}` });
  }
  return fls;
};

const zip = async (sour, outf, prefix = "") => {
  const fls = await walk(sour, sour, prefix);
  const chu2 = [];
  const cen2 = [];
  let offs = 0;

  for (const file of fls) {
    const data = await readFile(file.full);
    const cmpr = deflateRawSync(data);
    const nmbf = Buffer.from(file.name, "utf8");
    const crc = crc3(data);
    const loca = Buffer.alloc(30);
    loca.writeUInt32LE(0x04034b50, 0);
    loca.writeUInt16LE(20, 4);
    loca.writeUInt16LE(0, 6);
    loca.writeUInt16LE(8, 8);
    loca.writeUInt16LE(0, 10);
    loca.writeUInt16LE(0, 12);
    loca.writeUInt32LE(crc, 14);
    loca.writeUInt32LE(cmpr.length, 18);
    loca.writeUInt32LE(data.length, 22);
    loca.writeUInt16LE(nmbf.length, 26);
    loca.writeUInt16LE(0, 28);
    chu2.push(loca, nmbf, cmpr);

    const cd = Buffer.alloc(46);
    cd.writeUInt32LE(0x02014b50, 0);
    cd.writeUInt16LE(20, 4);
    cd.writeUInt16LE(20, 6);
    cd.writeUInt16LE(0, 8);
    cd.writeUInt16LE(8, 10);
    cd.writeUInt32LE(crc, 16);
    cd.writeUInt32LE(cmpr.length, 20);
    cd.writeUInt32LE(data.length, 24);
    cd.writeUInt16LE(nmbf.length, 28);
    cd.writeUInt32LE(offs, 42);
    cen2.push(cd, nmbf);

    offs += loca.length + nmbf.length + cmpr.length;
  }

  const cent = Buffer.concat(cen2);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(fls.length, 8);
  end.writeUInt16LE(fls.length, 10);
  end.writeUInt32LE(cent.length, 12);
  end.writeUInt32LE(offs, 16);

  await writeFile(outf, Buffer.concat([...chu2, cent, end]));
  return fls.length;
};

const outd = resolve(root, "dist");
await mkdir(outd, { recursive: true });

const bp = resolve(root, "packs/behavior_pack");
const rp = resolve(root, "packs/resource_pack");
const bpou = resolve(outd, "swipecraft_bp.mcpack");
const rpou = resolve(outd, "swipecraft_rp.mcpack");

const bpco = await zip(bp, bpou);
const rpco = await zip(rp, rpou);

const ao = resolve(outd, "swipecraft.mcaddon");
const pack = resolve(outd, ".packs");
await rm(pack, { recursive: true, force: true });
await mkdir(resolve(pack, "swipecraft_behavior_pack"), { recursive: true });
await mkdir(resolve(pack, "swipecraft_resource_pack"), { recursive: true });
await cp(bp, resolve(pack, "swipecraft_behavior_pack"), { recursive: true });
await cp(rp, resolve(pack, "swipecraft_resource_pack"), { recursive: true });
const addo = await zip(pack, ao);
await rm(pack, { recursive: true, force: true });

const bpst = await stat(bpou);
const rpst = await stat(rpou);
console.log(`[pack] ${bpou} (${bpco} files, ${bpst.size} bytes)`);
const ddns = await stat(ao);
console.log(`[pack] ${ao} (${addo} files, ${ddns.size} bytes)`);
