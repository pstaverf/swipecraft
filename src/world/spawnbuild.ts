import { BlockPermutation, Player, Vector3, world } from "@minecraft/server";
import { conf3, sk2 } from "../config";
import { t } from "../kernel/i18n";
import { log } from "../kernel/logger";
import { lwj, swj } from "../kernel/store";
import { rt2 } from "../kernel/ticker";
import { audit, na } from "../security/audit";
import { lsp } from "./spawn";
import type { sbm, sbs } from "../types/domain";

const s = conf3.spawn;
const lobby = conf3.lobby;
const half = Math.floor(s.size / 2);
const fy = lobby.y - 1;

const floo = "minecraft:polished_andesite";
const RIM = "minecraft:deepslate_bricks";
const pill = "minecraft:polished_deepslate";
const LAMP = "minecraft:sea_lantern";
const PATH = "minecraft:stone_bricks";
const DAIS = "minecraft:polished_blackstone";
const mb = "minecraft:gold_block";

const inla = "minecraft:deepslate_tiles";
const RAIL = "minecraft:iron_bars";
const ARCH = "minecraft:stone_bricks";
const cl9 = "minecraft:soul_lantern";
const lant2 = "minecraft:lantern";
const wate2 = "minecraft:water";
const basi = "minecraft:polished_blackstone_bricks";
const plan = "minecraft:moss_block";
const flow2 = [
  "minecraft:poppy",
  "minecraft:oxeye_daisy",
  "minecraft:allium",
  "minecraft:cornflower",
  "minecraft:short_grass",
];
const ah = 3;
const gh = 1;

export interface bc3 {
  x: number;
  y: number;
  z: number;
  typeId: string;
}

let cach2: bc3[] | undefined;

export const spawnBlueprint = (): bc3[] => {
  if (cach2) return cach2;
  const cells: bc3[] = [];
  const index = new Map<string, number>();

    const push = (x: number, y: number, z: number, typeId: string): void => {
    const key = `${x}:${y}:${z}`;
    const at = index.get(key);
    if (at === undefined) {
      index.set(key, cells.length);
      cells.push({ x, y, z, typeId });
      return;
    }
    cells[at] = { x, y, z, typeId };
  };

    const edge = (ax: number, az: number, alon: number, side: number): [number, number] => [
    lobby.x + ax * alon - az * side,
    lobby.z + az * alon + ax * side,
  ];
  const AXES = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ] as const;

    for (let dx = -half; dx <= half; dx += 1) {
    for (let dz = -half; dz <= half; dz += 1) {
      const rim = Math.abs(dx) === half || Math.abs(dz) === half;
      const ligh = (Math.abs(dx) + Math.abs(dz)) % 2 === 0;
      push(lobby.x + dx, fy, lobby.z + dz, rim ? RIM : ligh ? floo : inla);
    }
  }

    for (let dx = -half + 1; dx <= half - 1; dx += 1) {
    for (let dz = -half + 1; dz <= half - 1; dz += 1) {
      const or6 = Math.abs(dx) === half - 1 || Math.abs(dz) === half - 1;
      if (!or6) continue;
      const gate =
        (dx === 0 && Math.abs(dz) >= half - 1 - gh) || (dz === 0 && Math.abs(dx) >= half - 1 - gh);
      if (gate) continue;
      push(lobby.x + dx, fy + 1, lobby.z + dz, RAIL);
    }
  }

    const po = half - 2;
  for (const dx of [-po, po]) {
    for (const dz of [-po, po]) {
      for (let step = 1; step <= s.pillarHeight; step += 1) {
        push(lobby.x + dx, fy + step, lobby.z + dz, pill);
      }
      push(lobby.x + dx, fy + s.pillarHeight + 1, lobby.z + dz, LAMP);
    }
  }
  for (const dx of [-half + 1, half - 1]) {
    for (const dz of [-half + 1, half - 1]) {
      for (let step = 1; step <= 3; step += 1) push(lobby.x + dx, fy + step, lobby.z + dz, pill);
      push(lobby.x + dx, fy + 4, lobby.z + dz, cl9);
    }
  }

    for (const [ax, az] of AXES) {
    for (let step = 1; step <= s.pathLength; step += 1) {
      for (const side of [-1, 0, 1]) {
        const [x, z] = edge(ax, az, half + step, side);
        push(x, fy, z, PATH);
      }
    }
  }

    for (const [ax, az] of AXES) {
    for (const side of [-2, 2]) {
      for (let step = 1; step <= ah; step += 1) {
        const [x, z] = edge(ax, az, half - 1, side);
        push(x, fy + step, z, pill);
      }
      const [top, topZ] = edge(ax, az, half - 1, side);
      push(top, fy + ah + 2, topZ, lant2);
    }
    for (let side = -2; side <= 2; side += 1) {
      const [x, z] = edge(ax, az, half - 1, side);
      push(x, fy + ah + 1, z, ARCH);
    }
        for (const alon of [half + Math.ceil(s.pathLength / 2), half + s.pathLength]) {
      const [x, z] = edge(ax, az, alon, 2);
      push(x, fy + 1, z, pill);
      push(x, fy + 2, z, lant2);
    }
  }

    const foun = { x: lobby.x, z: lobby.z + 6 };
  for (let dx = -1; dx <= 1; dx += 1) {
    for (let dz = -1; dz <= 1; dz += 1) push(foun.x + dx, fy, foun.z + dz, wate2);
  }
  for (let dx = -2; dx <= 2; dx += 1) {
    for (let dz = -2; dz <= 2; dz += 1) {
      if (Math.abs(dx) !== 2 && Math.abs(dz) !== 2) continue;
      push(foun.x + dx, fy + 1, foun.z + dz, basi);
    }
  }
  push(foun.x, fy - 1, foun.z, LAMP);

    let flow3 = 0;
  for (const [bx, bz] of [[-6, -6], [6, -6], [-6, 6], [6, 6]] as const) {
    for (let dx = -1; dx <= 1; dx += 1) {
      for (let dz = -1; dz <= 1; dz += 1) {
        const cros = Math.abs(dx) + Math.abs(dz) <= 1;
        const typeId = cros ? flow2[flow3++ % flow2.length] : plan;
        push(lobby.x + bx + dx, fy + 1, lobby.z + bz + dz, typeId);
      }
    }
  }

    const ax2 = lobby.x;
  const az2 = lobby.z - 4;
  for (let dx = -1; dx <= 1; dx += 1) {
    for (let dz = -1; dz <= 1; dz += 1) {
      push(ax2 + dx, fy + 1, az2 + dz, DAIS);
    }
  }
  push(ax2, fy + 2, az2, mb);
  for (const dx of [-1, 1]) {
    for (const dz of [-1, 1]) push(ax2 + dx, fy + 2, az2 + dz, lant2);
  }

  cach2 = cells;
  ci4 = undefined;
  return cells;
};

export const smbl = (): Vector3 => ({ x: lobby.x, y: fy + 2, z: lobby.z - 4 });

let ci4: Map<string, bc3> | undefined;
let cc7: bc3[] | undefined;

export const spawnClearCells = (): bc3[] => {
  if (cc7) return cc7;
  const blueprint = spawnBlueprint();
  const know = new Set(blueprint.map((cell) => `${cell.x}:${cell.y}:${cell.z}`));
  let top = fy;
  for (const cell of blueprint) top = Math.max(top, cell.y);
  const cells: bc3[] = [];
  for (let dx = -half + 1; dx <= half - 1; dx += 1) {
    for (let dz = -half + 1; dz <= half - 1; dz += 1) {
      for (let y = fy + 1; y <= top; y += 1) {
        const x = lobby.x + dx;
        const z = lobby.z + dz;
        if (know.has(`${x}:${y}:${z}`)) continue;
        cells.push({ x, y, z, typeId: "minecraft:air" });
      }
    }
  }
  cc7 = cells;
  return cells;
};

const cko = (cell: bc3): string => `${cell.x}:${cell.y}:${cell.z}`;

export const spawnCriticalClearCells = (): bc3[] => {
  const know = new Set(spawnBlueprint().map((cell) => cko(cell)));
  const cand2: bc3[] = [
    { x: lobby.x, y: fy + 1, z: lobby.z, typeId: "minecraft:air" },
    { x: lobby.x, y: fy + 2, z: lobby.z, typeId: "minecraft:air" },
    { x: lobby.x, y: fy + 1, z: lobby.z + half - 1, typeId: "minecraft:air" },
    { x: lobby.x, y: fy + 1, z: lobby.z - half + 1, typeId: "minecraft:air" },
    { x: lobby.x + half - 1, y: fy + 1, z: lobby.z, typeId: "minecraft:air" },
    { x: lobby.x - half + 1, y: fy + 1, z: lobby.z, typeId: "minecraft:air" },
  ];
  return cand2.filter((cell) => !know.has(cko(cell)));
};

export const sbca = (x: number, y: number, z: number): bc3 | undefined => {
  if (!ci4) ci4 = new Map(spawnBlueprint().map((cell) => [`${cell.x}:${cell.y}:${cell.z}`, cell]));
  return ci4.get(`${Math.floor(x)}:${Math.floor(y)}:${Math.floor(z)}`);
};

export const ismb = (block: { typeId?: string; x?: number; y?: number; z?: number }): boolean => {
  if (block?.typeId !== mb) return false;
  const spot = smbl();
  return block.x === spot.x && block.y === spot.y && block.z === spot.z;
};

const state: sbs = {
  mode: "build",
  cursor: 0,
  total: 0,
  written: 0,
  running: false,
  startedAt: 0,
  lastCheckAt: 0,
  missing: 0,
  season: 0,
  sweep: false,
  clearCursor: 0,
  cleared: 0,
  foreign: 0,
};

let pp: bc3[] = [];

let dirty = false;

const pers = (): void => {
  if (!dirty) return;
  dirty = false;
  swj(sk2.spawnBuild, {
    mode: state.mode,
    cursor: state.cursor,
    total: state.total,
    written: state.written,
    running: state.running,
    startedAt: state.startedAt,
    lastCheckAt: state.lastCheckAt,
    missing: state.missing,
    season: state.season,
    sweep: state.sweep,
    clearCursor: state.clearCursor,
    cleared: state.cleared,
    foreign: state.foreign,
  });
};

export const lsb = (): void => {
  const stor = lwj<Partial<sbs>>(sk2.spawnBuild, {});
  const blueprint = spawnBlueprint();
  state.total = blueprint.length;
  state.mode = stor.mode === "repair" ? "repair" : "build";
  state.cursor = Number.isFinite(stor.cursor) ? Math.min(Math.max(0, Math.floor(stor.cursor as number)), blueprint.length) : 0;
  state.written = Number.isFinite(stor.written) ? Math.max(0, Math.floor(stor.written as number)) : 0;
  state.running = stor.running === true;
  state.startedAt = Number.isFinite(stor.startedAt) ? (stor.startedAt as number) : 0;
  state.lastCheckAt = Number.isFinite(stor.lastCheckAt) ? (stor.lastCheckAt as number) : 0;
  state.missing = Number.isFinite(stor.missing) ? Math.max(0, Math.floor(stor.missing as number)) : 0;
  state.season = Number.isFinite(stor.season) ? (stor.season as number) : 0;
  state.sweep = stor.sweep === true;
  const ct2 = spawnClearCells().length;
  state.clearCursor = Number.isFinite(stor.clearCursor) ? Math.min(Math.max(0, Math.floor(stor.clearCursor as number)), ct2) : 0;
  state.cleared = Number.isFinite(stor.cleared) ? Math.max(0, Math.floor(stor.cleared as number)) : 0;
  state.foreign = Number.isFinite(stor.foreign) ? Math.max(0, Math.floor(stor.foreign as number)) : 0;
};

export interface sbr {
    pins?: bc3[];
    sweep?: boolean;
}

export const startSpawnBuild = (
  actor: string,
  mode: sbm,
  requ2: sbr = {},
): { ok: boolean; key: string; params?: Record<string, string | number> } => {
  const blueprint = spawnBlueprint();
  if (state.running) return { ok: false, key: "spawn.err.running", params: { done: state.written, total: state.total } };
  state.mode = mode;
  state.cursor = 0;
  state.written = 0;
  state.missing = 0;
  state.sweep = mode === "repair" && requ2.sweep === true;
  state.clearCursor = 0;
  state.cleared = 0;
  state.foreign = 0;
    pp = [...(requ2.pins ?? [])];
  state.running = true;
  state.startedAt = Date.now();
  state.total = blueprint.length;
  dirty = true;
  pers();
  audit(actor, "spawn", mode, `запущено ${blueprint.length} ячеек`);
  return { ok: true, key: mode === "repair" ? "spawn.repair.started" : "spawn.build.started", params: { total: blueprint.length, perRun: s.blocksPerRun } };
};

const dimension = (): ReturnType<typeof world.getDimension> => world.getDimension(lobby.dimension);

const sb3 = (spot: bc3): boolean => {
  try {
    const block = dimension().getBlock({ x: spot.x, y: spot.y, z: spot.z });
    return block?.typeId === spot.typeId;
  } catch {
    return false;
  }
};

const wc4 = (spot: bc3): boolean => {
  if (sb3(spot)) return false;
  try {
    dimension().setBlockPermutation({ x: spot.x, y: spot.y, z: spot.z }, BlockPermutation.resolve(spot.typeId));
  } catch (error) {
    log.debug("spawn", `не удалось поставить ${spot.typeId} в ${spot.x},${spot.y},${spot.z}: ${String(error)}`);
    return false;
  }
  return true;
};

export const spawnBuildTick = (): void => {
  const blueprint = spawnBlueprint();
  if (!state.running) return;
  let spen2 = 0;
      while (pp.length > 0 && spen2 < s.blocksPerRun) {
    spen2 += 1;
    if (wc4(pp.shift() as bc3)) dirty = true;
  }
    while (state.cursor < blueprint.length && spen2 < s.blocksPerRun) {
    const cell = blueprint[state.cursor];
    state.cursor += 1;
    spen2 += 1;
    if (wc4(cell)) {
      state.written += 1;
      dirty = true;
    }
  }
    dirty = true;
  pers();
  if (state.cursor < blueprint.length) return;
      const cc8 = state.sweep ? spawnClearCells() : [];
  while (state.sweep && state.clearCursor < cc8.length && spen2 < s.blocksPerRun) {
    const cell = cc8[state.clearCursor];
    state.clearCursor += 1;
    spen2 += 1;
    if (wc4(cell)) {
      state.cleared += 1;
      dirty = true;
    }
  }
  if (state.sweep && state.clearCursor < cc8.length) {
    pers();
    return;
  }
  state.running = false;
  state.sweep = false;
  dirty = true;
  pers();
  na(
    `[spawn] сборка завершена: записано ${state.written} ячеек из ${blueprint.length}` +
      (state.cleared > 0 ? `, убрано чужих блоков: ${state.cleared}` : ""),
  );
};

export const checkSpawnIntegrity = (
  force = false,
): { checked: number; missing: number; foreign: number; pinned: number } => {
  const blueprint = spawnBlueprint();
  const cc8 = spawnClearCells();
  const samp = Math.min(s.sampleCells, blueprint.length);
  const stri = Math.max(1, Math.floor(blueprint.length / samp));
  const shift = Math.floor(Date.now() / 1000) % stri;
  const seen = new Set<number>();
  for (let index = 0; index < samp; index += 1) {
    seen.add((index * stri + shift) % blueprint.length);
  }
  for (const cell of spawnCriticalCells()) {
    const posi = blueprint.indexOf(cell);
    if (posi >= 0) seen.add(posi);
  }
  const pins: bc3[] = [];
  let missing = 0;
  for (const posi of seen) {
    const cell = blueprint[posi];
    if (sb3(cell)) continue;
    missing += 1;
    pins.push(cell);
  }
    const cs3 = Math.min(s.sampleCells, cc8.length);
  const cs5 = Math.max(1, Math.floor(cc8.length / cs3));
  const cs9 = Math.floor(Date.now() / 1000) % cs5;
  const cc4 = new Set<number>();
  for (let index = 0; index < cs3; index += 1) {
    cc4.add((index * cs5 + cs9) % Math.max(1, cc8.length));
  }
  for (const cell of spawnCriticalClearCells()) {
    cc4.add(cc8.findIndex((row) => row.x === cell.x && row.y === cell.y && row.z === cell.z));
  }
  let foreign = 0;
  for (const posi of cc4) {
    const cell = cc8[posi];
    if (!cell || sb3(cell)) continue;
    foreign += 1;
    pins.push(cell);
  }
  state.missing = missing + foreign;
  state.foreign = foreign;
  state.lastCheckAt = Date.now();
  dirty = true;
  pers();
  if (force) return { checked: seen.size + cc4.size, missing, foreign, pinned: pins.length };
  if (state.running || pins.length === 0) return { checked: seen.size + cc4.size, missing, foreign, pinned: 0 };
  const sweep = missing + foreign >= s.repairAfterMissing;
  log.warn(
    "spawn",
    `проверка нашла расхождений: ${missing} плана + ${foreign} чужих блоков, чиню точечно${sweep ? " и запускаю уборку" : ""}`,
  );
  startSpawnBuild("spawn-watch", "repair", { pins, sweep });
  return { checked: seen.size + cc4.size, missing, foreign, pinned: pins.length };
};

export const spawnCriticalCells = (): bc3[] => {
  const alta = smbl();
  const ns = (cell: bc3): boolean => Math.abs(cell.x - lobby.x) <= 1 && Math.abs(cell.z - lobby.z) <= 1;
  return spawnBlueprint().filter(
    (cell) => (cell.y === fy && ns(cell)) || (cell.x === alta.x && cell.y === alta.y && cell.z === alta.z),
  );
};

export const spawnBlueprintTypeIds = (): string[] => [
  ...new Set(spawnBlueprint().map((cell) => cell.typeId)),
];

export const spawnBlueprintSize = (): number => spawnBlueprint().length;

export const ssp = (): void => {
  try {
    world.setDefaultSpawnLocation(lsp());
  } catch (error) {
    log.debug("spawn", `setDefaultSpawnLocation: ${String(error)}`);
  }
};

export const spawnStatus = (): {
  built: number;
  total: number;
  running: boolean;
  missing: number;
  mode: sbm;
  cursor: number;
  foreign: number;
  cleared: number;
  sweep: boolean;
  pinned: number;
} => ({
  built: state.written,
  total: state.total,
  running: state.running,
  missing: state.missing,
  mode: state.mode,
  cursor: state.cursor,
  foreign: state.foreign,
  cleared: state.cleared,
  sweep: state.sweep,
  pinned: pp.length,
});

export const spl = (): string[] => {
  const blueprint = spawnBlueprint();
  const coun2 = new Map<string, number>();
  for (const cell of blueprint) coun2.set(cell.typeId, (coun2.get(cell.typeId) ?? 0) + 1);
  const lines = [`площадь ${s.size}×${s.size} на y=${fy}, алтарь меню в (${smbl().x}, ${smbl().y}, ${smbl().z})`, `ячеек всего: ${blueprint.length}, за проход ≤ ${s.blocksPerRun}`];
  for (const [typeId, count] of [...coun2.entries()].sort((left, righ) => righ[1] - left[1])) {
    lines.push(`  ${typeId.replace("minecraft:", "")} × ${count}`);
  }
  return lines;
};

export const ssl = (player?: Player): string[] => {
  const status = spawnStatus();
  return [
    player
      ? t(player, "spawn.status", {
          done: status.built,
          total: status.total,
          cursor: status.cursor,
          mode: status.mode === "repair" ? t(player, "spawn.mode.repair") : t(player, "spawn.mode.build"),
          state: status.running ? t(player, "spawn.state.running") : t(player, "spawn.state.idle"),
          missing: status.missing,
        })
      : `спавн: ${status.built}/${status.total} записано, режим ${status.mode}, расхождений ${status.missing}`,
  ];
};

export const isb = (si3: number): void => {
  lsb();
  const blueprint = spawnBlueprint();
  if (state.season !== si3) {
        state.cursor = 0;
    state.written = 0;
    state.running = true;
    state.mode = "build";
    state.season = si3;
    state.sweep = false;
    state.clearCursor = 0;
    state.cleared = 0;
    state.foreign = 0;
    pp = [];
    dirty = true;
    pers();
    log.info("spawn", `сезон ${si3}: спавн пересобирается с нуля (${blueprint.length} ячеек)`);
  }
  ssp();
  rt2("spawn-build", s.everyTicks, 3, () => spawnBuildTick());
  rt2("spawn-watch", s.checkEveryTicks, 2, () => checkSpawnIntegrity());
  log.info("spawn", `blueprint: ${blueprint.length} ячеек, проверка каждые ${s.checkEveryTicks} тиков`);
};
