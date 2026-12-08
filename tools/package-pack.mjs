import { cp, mkdir, readFile, readdir, rm, stat, writeFile } from "node:fs/promises";
import { join, resolve, dirname, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { deflateRawSync } from "node:zlib";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

const ct4 = (() => {
  const tabl2 = new Uint32Array(256);
  for (let i = 0; i < 256; i += 1) {
    let c = i;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    tabl2[i] = c >>> 0;
  }
  return tabl2;
})();

const c3 = (buffer) => {
  let crc = 0xffffffff;
  for (let i = 0; i < buffer.length; i += 1) crc = ct4[(crc ^ buffer[i]) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
};

const walk = async (dir, base = dir, prefix = "") => {
  const entries = await readdir(dir, { withFileTypes: true });
  const file2 = [];
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) file2.push(...(await walk(full, base, prefix)));
    else file2.push({ full, name: `${prefix}${relative(base, full).split("\\").join("/")}` });
  }
  return file2;
};

const zip = async (sd2, of2, prefix = "") => {
  const file2 = await walk(sd2, sd2, prefix);
  const chun = [];
  const cent = [];
  let offs = 0;

  for (const file of file2) {
    const data = await readFile(file.full);
    const comp2 = deflateRawSync(data);
    const nb3 = Buffer.from(file.name, "utf8");
    const crc = c3(data);
    const loca = Buffer.alloc(30);
    loca.writeUInt32LE(0x04034b50, 0);
    loca.writeUInt16LE(20, 4);
    loca.writeUInt16LE(0, 6);
    loca.writeUInt16LE(8, 8);
    loca.writeUInt16LE(0, 10);
    loca.writeUInt16LE(0, 12);
    loca.writeUInt32LE(crc, 14);
    loca.writeUInt32LE(comp2.length, 18);
    loca.writeUInt32LE(data.length, 22);
    loca.writeUInt16LE(nb3.length, 26);
    loca.writeUInt16LE(0, 28);
    chun.push(loca, nb3, comp2);

    const cd = Buffer.alloc(46);
    cd.writeUInt32LE(0x02014b50, 0);
    cd.writeUInt16LE(20, 4);
    cd.writeUInt16LE(20, 6);
    cd.writeUInt16LE(0, 8);
    cd.writeUInt16LE(8, 10);
    cd.writeUInt32LE(crc, 16);
    cd.writeUInt32LE(comp2.length, 20);
    cd.writeUInt32LE(data.length, 24);
    cd.writeUInt16LE(nb3.length, 28);
    cd.writeUInt32LE(offs, 42);
    cent.push(cd, nb3);

    offs += loca.length + nb3.length + comp2.length;
  }

  const cb2 = Buffer.concat(cent);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(file2.length, 8);
  end.writeUInt16LE(file2.length, 10);
  end.writeUInt32LE(cb2.length, 12);
  end.writeUInt32LE(offs, 16);

  await writeFile(of2, Buffer.concat([...chun, cb2, end]));
  return file2.length;
};

const od3 = resolve(root, "dist");
await mkdir(od3, { recursive: true });

const bp = resolve(root, "packs/behavior_pack");
const rp = resolve(root, "packs/resource_pack");
const bo4 = resolve(od3, "swipecraft_bp.mcpack");
const ro8 = resolve(od3, "swipecraft_rp.mcpack");

const bc7 = await zip(bp, bo4);
const rc8 = await zip(rp, ro8);

const ao = resolve(od3, "swipecraft.mcaddon");
const pr6 = resolve(od3, ".packs");
await rm(pr6, { recursive: true, force: true });
await mkdir(resolve(pr6, "swipecraft_behavior_pack"), { recursive: true });
await mkdir(resolve(pr6, "swipecraft_resource_pack"), { recursive: true });
await cp(bp, resolve(pr6, "swipecraft_behavior_pack"), { recursive: true });
await cp(rp, resolve(pr6, "swipecraft_resource_pack"), { recursive: true });
const ac2 = await zip(pr6, ao);
await rm(pr6, { recursive: true, force: true });

const bs3 = await stat(bo4);
const rs6 = await stat(ro8);
console.log(`[pack] ${bo4} (${bc7} files, ${bs3.size} bytes)`);
const as2 = await stat(ao);
console.log(`[pack] ${ao} (${ac2} files, ${as2.size} bytes)`);
