import { BlockPermutation, Player, Vector3, world } from "@minecraft/server";
import { CONFIG, STORE_KEYS } from "../config";
import { t } from "../kernel/i18n";
import { log } from "../kernel/logger";
import { lwj, saveWorldJson } from "../kernel/store";
import { regi } from "../kernel/ticker";
import { audit, notifyAdmins } from "../security/audit";
import { builderOnline, lsp } from "./spawn";
import type { sbm, sbs } from "../types/domain";

const s = CONFIG.spawn;
const lobby = CONFIG.lobby;
const half = Math.floor(s.size / 2);
const fy = lobby.y - 1;

const flr = "minecraft:polished_andesite";
const RIM = "minecraft:deepslate_bricks";
const pill = "minecraft:polished_deepslate";
const LAMP = "minecraft:sea_lantern";
const PATH = "minecraft:stone_bricks";
const DAIS = "minecraft:polished_blackstone";
const mb = "minecraft:gold_block";

const INLAY = "minecraft:deepslate_tiles";
const RAIL = "minecraft:iron_bars";
const ARCH = "minecraft:stone_bricks";
const cold = "minecraft:soul_lantern";
const lntr = "minecraft:lantern";
const wate = "minecraft:water";
const basi = "minecraft:polished_blackstone_bricks";
const plan = "minecraft:moss_block";
const flow = [
  "minecraft:poppy",
  "minecraft:oxeye_daisy",
  "minecraft:allium",
  "minecraft:cornflower",
  "minecraft:short_grass",
];
const CARV = "minecraft:chiseled_polished_blackstone";
const QURTZ = "minecraft:quartz_bricks";
const BEAM = "minecraft:smooth_quartz";
const WARM = "minecraft:shroomlight";
const CHAIN = "minecraft:copper_chain";
const ACC = "minecraft:crying_obsidian";
const cobb = "minecraft:cobbled_deepslate";
const tall = [
  "minecraft:sunflower",
  "minecraft:lilac",
  "minecraft:rose_bush",
  "minecraft:peony",
];
const ARCH_HEIGHT = 3;
const gh = 1;

export interface blue {
  x: number;
  y: number;
  z: number;
  typeId: string;
}

let cch: blue[] | undefined;

export const spawnBlueprint = (): blue[] => {
  if (cch) return cch;
  const cells: blue[] = [];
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

    const edge = (ax: number, az: number, along: number, side: number): [number, number] => [
    lobby.x + ax * along - az * side,
    lobby.z + az * along + ax * side,
  ];
  const AXES = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ] as const;
  const POSTS: [number, number][] = [];
  for (let dx = -half + 1; dx <= half - 1; dx += 3) {
    POSTS.push([dx, -(half - 1)], [dx, half - 1]);
  }
  for (let dz = -half + 2; dz <= half - 2; dz += 3) {
    POSTS.push([-(half - 1), dz], [half - 1, dz]);
  }
  const cheb = (dx: number, dz: number): number => Math.max(Math.abs(dx), Math.abs(dz));

    const isGate = (dx: number, dz: number): boolean =>
    (dx === 0 && Math.abs(dz) >= half - 1 - gh) || (dz === 0 && Math.abs(dx) >= half - 1 - gh);

    for (let dx = -half; dx <= half; dx += 1) {
    for (let dz = -half; dz <= half; dz += 1) {
      const rim = cheb(dx, dz) === half;
      const ligh = (Math.abs(dx) + Math.abs(dz)) % 2 === 0;
      push(lobby.x + dx, fy, lobby.z + dz, rim ? RIM : ligh ? flr : INLAY);
    }
  }

    for (let dx = -half + 1; dx <= half - 1; dx += 1) {
    for (let dz = -half + 1; dz <= half - 1; dz += 1) {
      if (cheb(dx, dz) === half - 1) push(lobby.x + dx, fy, lobby.z + dz, CARV);
    }
  }

    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const) {
    for (let step = 1; step <= half - 2; step += 1) {
      push(lobby.x + dx * step, fy, lobby.z + dz * step, step % 2 === 0 ? QURTZ : INLAY);
    }
  }

    for (let dx = -3; dx <= 3; dx += 1) {
    for (let dz = -3; dz <= 3; dz += 1) {
      const ring = cheb(dx, dz);
      if (ring === 2) push(lobby.x + dx, fy, lobby.z + dz, CARV);
      else if (ring === 3) push(lobby.x + dx, fy, lobby.z + dz, QURTZ);
    }
  }

    for (let dx = -half - 2; dx <= half + 2; dx += 1) {
    for (let dz = -half - 2; dz <= half + 2; dz += 1) {
      const ring = cheb(dx, dz);
      if (ring === half) push(lobby.x + dx, fy - 1, lobby.z + dz, RIM);
      else if (ring === half + 1) push(lobby.x + dx, fy - 1, lobby.z + dz, basi);
      else if (ring === half + 2) push(lobby.x + dx, fy - 2, lobby.z + dz, cobb);
    }
  }

    for (let dx = -half + 1; dx <= half - 1; dx += 1) {
    for (let dz = -half + 1; dz <= half - 1; dz += 1) {
      if (cheb(dx, dz) !== half - 1 || isGate(dx, dz)) continue;
      push(lobby.x + dx, fy + 1, lobby.z + dz, RAIL);
    }
  }

    for (const [dx, dz] of POSTS) {
    if (isGate(dx, dz)) continue;
    push(lobby.x + dx, fy + 1, lobby.z + dz, pill);
    push(lobby.x + dx, fy + 2, lobby.z + dz, pill);
    push(lobby.x + dx, fy + 3, lobby.z + dz, lntr);
  }

    const pillarOffset = half - 2;
  for (const [dx, dz] of [[-pillarOffset, -pillarOffset], [pillarOffset, -pillarOffset], [-pillarOffset, pillarOffset], [pillarOffset, pillarOffset]] as const) {
    push(lobby.x + dx, fy + 1, lobby.z + dz, CARV);
    for (let step = 2; step <= s.pillarHeight; step += 1) push(lobby.x + dx, fy + step, lobby.z + dz, pill);
    push(lobby.x + dx, fy + s.pillarHeight + 1, lobby.z + dz, BEAM);
    push(lobby.x + dx, fy + s.pillarHeight + 2, lobby.z + dz, LAMP);
    for (const [ox, oz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      push(lobby.x + dx + ox, fy + s.pillarHeight, lobby.z + dz + oz, RAIL);
      push(lobby.x + dx + ox, fy + 1, lobby.z + dz + oz, ACC);
    }
  }

    for (const [ax, az] of AXES) {
    for (const side of [-2, 2]) {
      const [px, pz] = edge(ax, az, half - 2, side);
      push(px, fy + 1, pz, CARV);
      for (let step = 2; step <= 4; step += 1) push(px, fy + step, pz, pill);
      push(px, fy + 5, pz, BEAM);
      push(px, fy + 6, pz, WARM);
    }
  }

    for (const dx of [-half + 1, half - 1]) {
    for (const dz of [-half + 1, half - 1]) {
      for (let step = 1; step <= s.pillarHeight + 2; step += 1) {
        push(lobby.x + dx, fy + step, lobby.z + dz, step === 1 ? CARV : step === s.pillarHeight + 2 ? BEAM : pill);
      }
      push(lobby.x + dx, fy + s.pillarHeight + 3, lobby.z + dz, LAMP);
      for (const [ox, oz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        if (Math.abs(dx + ox) > half - 1 || Math.abs(dz + oz) > half - 1) continue;
        push(lobby.x + dx + ox, fy + s.pillarHeight - 1, lobby.z + dz + oz, RAIL);
      }
    }
  }

    for (let step = 1; step <= 2; step += 1) {
    const wy = fy + s.pillarHeight + step;
    for (const [ax, az] of AXES) {
      if (ax === 0) {
        for (let dx = -half + 2; dx <= half - 2; dx += 1) {
          push(lobby.x + dx, wy, lobby.z + az * (half - 1), step === 1 ? BEAM : CARV);
        }
      } else {
        for (let dz = -half + 2; dz <= half - 2; dz += 1) {
          push(lobby.x + ax * (half - 1), wy, lobby.z + dz, step === 1 ? BEAM : CARV);
        }
      }
    }
  }
  for (const [dx, dz] of POSTS) {
    if (cheb(dx, dz) !== half - 1) continue;
    push(lobby.x + dx, fy + s.pillarHeight - 1, lobby.z + dz, CHAIN);
    push(lobby.x + dx, fy + s.pillarHeight - 2, lobby.z + dz, lntr);
  }

    for (const [ax, az] of AXES) {
    for (let step = 1; step <= s.pathLength; step += 1) {
      for (const side of [-1, 0, 1]) {
        const [x, z] = edge(ax, az, half + step, side);
        push(x, fy, z, side === 0 && step % 2 === 0 ? INLAY : PATH);
      }
    }
    for (let step = 2; step <= s.pathLength; step += 4) {
      for (const side of [-2, 2]) {
        const [x, z] = edge(ax, az, half + step, side);
        push(x, fy + 1, z, pill);
        push(x, fy + 2, z, lntr);
      }
    }
  }

    for (const [ax, az] of AXES) {
    for (const side of [-2, 2]) {
      for (let step = 1; step <= ARCH_HEIGHT; step += 1) {
        const [x, z] = edge(ax, az, half - 1, side);
        push(x, fy + step, z, step === 1 ? CARV : pill);
      }
      const [top, topZ] = edge(ax, az, half - 1, side);
      push(top, fy + ARCH_HEIGHT + 2, topZ, lntr);
    }
    for (let side = -2; side <= 2; side += 1) {
      const [x, z] = edge(ax, az, half - 1, side);
      push(x, fy + ARCH_HEIGHT + 1, z, Math.abs(side) === 2 ? CARV : BEAM);
    }
    push(...edge(ax, az, half - 1, 0), fy + ARCH_HEIGHT + 2, ACC);
    for (const along of [half + Math.ceil(s.pathLength / 2), half + s.pathLength]) {
      const [x, z] = edge(ax, az, along, 2);
      push(x, fy + 1, z, pill);
      push(x, fy + 2, z, lntr);
    }
  }

    const fountain = { x: lobby.x, z: lobby.z + 6 };
  for (let dx = -2; dx <= 2; dx += 1) {
    for (let dz = -2; dz <= 2; dz += 1) {
      if (Math.abs(dx) === 2 || Math.abs(dz) === 2) {
        push(fountain.x + dx, fy + 1, fountain.z + dz, cheb(dx, dz) === 2 ? CARV : basi);
        continue;
      }
      push(fountain.x + dx, fy, fountain.z + dz, wate);
      push(fountain.x + dx, fy - 1, fountain.z + dz, dx === 0 && dz === 0 ? LAMP : cobb);
    }
  }
  for (const [dx, dz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) {
    push(fountain.x + dx * 2, fy + 2, fountain.z + dz * 2, lntr);
  }

    for (let dz = 8; dz <= half - 2; dz += 1) {
    push(lobby.x, fy, lobby.z + dz, wate);
    push(lobby.x, fy - 1, lobby.z + dz, cobb);
    for (const side of [-1, 1]) {
      push(lobby.x + side, fy, lobby.z + dz, basi);
      push(lobby.x + side, fy + 1, lobby.z + dz, RAIL);
    }
  }

    let flower = 0;
  for (const [bx, bz] of [[-6, -6], [6, -6], [-6, 6], [6, 6]] as const) {
    for (let dx = -2; dx <= 2; dx += 1) {
      for (let dz = -2; dz <= 2; dz += 1) {
        const ring = cheb(dx, dz);
        if (ring === 2) push(lobby.x + bx + dx, fy + 1, lobby.z + bz + dz, plan);
        else push(lobby.x + bx + dx, fy + 1, lobby.z + bz + dz, flow[flower++ % flow.length]);
      }
    }
    for (const [dx, dz] of [[-2, -2], [2, -2], [-2, 2], [2, 2]] as const) {
      push(lobby.x + bx + dx, fy + 2, lobby.z + bz + dz, tall[flower++ % tall.length]);
    }
  }

    const altarX = lobby.x;
  const alta = lobby.z - 4;
  for (let dx = -1; dx <= 1; dx += 1) {
    for (let dz = -1; dz <= 1; dz += 1) {
      push(altarX + dx, fy + 1, alta + dz, dx === 0 && dz === 0 ? DAIS : CARV);
    }
  }
  push(altarX, fy + 2, alta, mb);
  for (const dx of [-1, 1]) {
    for (const dz of [-1, 1]) push(altarX + dx, fy + 2, alta + dz, lntr);
  }

    const dome = [-2, 2];
  for (const dx of dome) {
    for (const dz of dome) {
      for (let step = 1; step <= ARCH_HEIGHT; step += 1) push(altarX + dx, fy + step, alta + dz, pill);
      push(altarX + dx, fy + ARCH_HEIGHT + 1, alta + dz, CARV);
      push(altarX + dx, fy + ARCH_HEIGHT + 2, alta + dz, lntr);
    }
  }
  for (let dx = -2; dx <= 2; dx += 1) {
    for (let dz = -2; dz <= 2; dz += 1) {
      if (cheb(dx, dz) === 2) push(altarX + dx, fy + ARCH_HEIGHT + 2, alta + dz, BEAM);
    }
  }
  push(altarX, fy + ARCH_HEIGHT + 2, alta, CHAIN);
  push(altarX, fy + ARCH_HEIGHT + 3, alta, WARM);
  cch = cells;
  clln = undefined;
  return cells;
};

export const spawnMenuBlockLocation = (): Vector3 => ({ x: lobby.x, y: fy + 2, z: lobby.z - 4 });

let clln: Map<string, blue> | undefined;
let clrc: blue[] | undefined;

export const spawnClearCells = (): blue[] => {
  if (clrc) return clrc;
  const blueprint = spawnBlueprint();
  const known = new Set(blueprint.map((cell) => `${cell.x}:${cell.y}:${cell.z}`));
  let top = fy;
  for (const cell of blueprint) top = Math.max(top, cell.y);
  const cells: blue[] = [];
  for (let dx = -half + 1; dx <= half - 1; dx += 1) {
    for (let dz = -half + 1; dz <= half - 1; dz += 1) {
      for (let y = fy + 1; y <= top; y += 1) {
        const x = lobby.x + dx;
        const z = lobby.z + dz;
        if (known.has(`${x}:${y}:${z}`)) continue;
        cells.push({ x, y, z, typeId: "minecraft:air" });
      }
    }
  }
  clrc = cells;
  return cells;
};

const cellKeyOf = (cell: blue): string => `${cell.x}:${cell.y}:${cell.z}`;

export const spawnCriticalClearCells = (): blue[] => {
  const known = new Set(spawnBlueprint().map((cell) => cellKeyOf(cell)));
  const cand: blue[] = [
    { x: lobby.x, y: fy + 1, z: lobby.z, typeId: "minecraft:air" },
    { x: lobby.x, y: fy + 2, z: lobby.z, typeId: "minecraft:air" },
    { x: lobby.x, y: fy + 1, z: lobby.z + half - 1, typeId: "minecraft:air" },
    { x: lobby.x, y: fy + 1, z: lobby.z - half + 1, typeId: "minecraft:air" },
    { x: lobby.x + half - 1, y: fy + 1, z: lobby.z, typeId: "minecraft:air" },
    { x: lobby.x - half + 1, y: fy + 1, z: lobby.z, typeId: "minecraft:air" },
  ];
  return cand.filter((cell) => !known.has(cellKeyOf(cell)));
};

export const spawnBlueprintCellAt = (x: number, y: number, z: number): blue | undefined => {
  if (!clln) clln = new Map(spawnBlueprint().map((cell) => [`${cell.x}:${cell.y}:${cell.z}`, cell]));
  return clln.get(`${Math.floor(x)}:${Math.floor(y)}:${Math.floor(z)}`);
};

export const cellOf = (x: number, y: number, z: number): string => `${Math.floor(x)}:${Math.floor(y)}:${Math.floor(z)}`;

export const isBlueprintCell = (location: { x?: number; y?: number; z?: number } | Vector3): boolean => {
  const spot = location as Vector3;
  if (typeof spot?.x !== "number" || typeof spot?.y !== "number" || typeof spot?.z !== "number") return false;
  return spawnBlueprintCellAt(spot.x, spot.y, spot.z) !== undefined;
};

export const ismb = (block: { typeId?: string; x?: number; y?: number; z?: number }): boolean => {
  if (block?.typeId !== mb) return false;
  const spot = spawnMenuBlockLocation();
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

let pendingPins: blue[] = [];

export const spawnBuildBusy = (): boolean => state.running;

let dirty = false;

const pers = (): void => {
  if (!dirty) return;
  dirty = false;
  saveWorldJson(STORE_KEYS.spawnBuild, {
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
  const sto2 = lwj<Partial<sbs>>(STORE_KEYS.spawnBuild, {});
  const blueprint = spawnBlueprint();
  state.total = blueprint.length;
  state.mode = sto2.mode === "repair" ? "repair" : "build";
  state.cursor = Number.isFinite(sto2.cursor) ? Math.min(Math.max(0, Math.floor(sto2.cursor as number)), blueprint.length) : 0;
  state.written = Number.isFinite(sto2.written) ? Math.max(0, Math.floor(sto2.written as number)) : 0;
  state.running = sto2.running === true;
  state.startedAt = Number.isFinite(sto2.startedAt) ? (sto2.startedAt as number) : 0;
  state.lastCheckAt = Number.isFinite(sto2.lastCheckAt) ? (sto2.lastCheckAt as number) : 0;
  state.missing = Number.isFinite(sto2.missing) ? Math.max(0, Math.floor(sto2.missing as number)) : 0;
  state.season = Number.isFinite(sto2.season) ? (sto2.season as number) : 0;
  state.sweep = sto2.sweep === true;
  const clrt = spawnClearCells().length;
  state.clearCursor = Number.isFinite(sto2.clearCursor) ? Math.min(Math.max(0, Math.floor(sto2.clearCursor as number)), clrt) : 0;
  state.cleared = Number.isFinite(sto2.cleared) ? Math.max(0, Math.floor(sto2.cleared as number)) : 0;
  state.foreign = Number.isFinite(sto2.foreign) ? Math.max(0, Math.floor(sto2.foreign as number)) : 0;
};

export interface sbr {
    pins?: blue[];
    sweep?: boolean;
}

export const startSpawnBuild = (
  actor: string,
  mode: sbm,
  req3: sbr = {},
): { ok: boolean; key: string; params?: Record<string, string | number> } => {
  const blueprint = spawnBlueprint();
  if (state.running) return { ok: false, key: "spawn.err.running", params: { done: state.written, total: state.total } };
  state.mode = mode;
  state.cursor = 0;
  state.written = 0;
  state.missing = 0;
  state.sweep = mode === "repair" && req3.sweep === true;
  state.clearCursor = 0;
  state.cleared = 0;
  state.foreign = 0;
    pendingPins = [...(req3.pins ?? [])];
  state.running = true;
  state.startedAt = Date.now();
  state.total = blueprint.length;
  dirty = true;
  pers();
  audit(actor, "spawn", mode, `запущено ${blueprint.length} ячеек`);
  return { ok: true, key: mode === "repair" ? "spawn.repair.started" : "spawn.build.started", params: { total: blueprint.length, perRun: s.blocksPerRun } };
};

const dimension = (): ReturnType<typeof world.getDimension> => world.getDimension(lobby.dimension);

const sameBlock = (spot: blue): boolean => {
  try {
    const block = dimension().getBlock({ x: spot.x, y: spot.y, z: spot.z });
    return block?.typeId === spot.typeId;
  } catch {
    return false;
  }
};

const wrtc = (spot: blue): boolean => {
  if (sameBlock(spot)) return false;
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
  let spent = 0;
      while (pendingPins.length > 0 && spent < s.blocksPerRun) {
    spent += 1;
    if (wrtc(pendingPins.shift() as blue)) dirty = true;
  }
    while (state.cursor < blueprint.length && spent < s.blocksPerRun) {
    const cell = blueprint[state.cursor];
    state.cursor += 1;
    spent += 1;
    if (wrtc(cell)) {
      state.written += 1;
      dirty = true;
    }
  }
    dirty = true;
  pers();
  if (state.cursor < blueprint.length) return;
      const clearCells = state.sweep ? spawnClearCells() : [];
  while (state.sweep && state.clearCursor < clearCells.length && spent < s.blocksPerRun) {
    const cell = clearCells[state.clearCursor];
    state.clearCursor += 1;
    spent += 1;
    if (wrtc(cell)) {
      state.cleared += 1;
      dirty = true;
    }
  }
  if (state.sweep && state.clearCursor < clearCells.length) {
    pers();
    return;
  }
  state.running = false;
  state.sweep = false;
  dirty = true;
  pers();
  notifyAdmins(
    `[spawn] сборка завершена: записано ${state.written} ячеек из ${blueprint.length}` +
      (state.cleared > 0 ? `, убрано чужих блоков: ${state.cleared}` : ""),
  );
};

export const checkSpawnIntegrity = (
  force = false,
): { checked: number; missing: number; foreign: number; pinned: number } => {
  if (!force && builderOnline()) return { checked: 0, missing: state.missing, foreign: state.foreign, pinned: 0 };
  const blueprint = spawnBlueprint();
  const clearCells = spawnClearCells();
  const samp = Math.min(s.sampleCells, blueprint.length);
  const str2 = Math.max(1, Math.floor(blueprint.length / samp));
  const shift = Math.floor(Date.now() / 1000) % str2;
  const seen = new Set<number>();
  for (let index = 0; index < samp; index += 1) {
    seen.add((index * str2 + shift) % blueprint.length);
  }
  for (const cell of spawnCriticalCells()) {
    const posi = blueprint.indexOf(cell);
    if (posi >= 0) seen.add(posi);
  }
  const pins: blue[] = [];
  let missing = 0;
  for (const posi of seen) {
    const cell = blueprint[posi];
    if (sameBlock(cell)) continue;
    missing += 1;
    pins.push(cell);
  }
    const clearSamples = Math.min(s.sampleCells, clearCells.length);
  const clrs = Math.max(1, Math.floor(clearCells.length / clearSamples));
  const cs3 = Math.floor(Date.now() / 1000) % clrs;
  const chec = new Set<number>();
  for (let index = 0; index < clearSamples; index += 1) {
    chec.add((index * clrs + cs3) % Math.max(1, clearCells.length));
  }
  for (const cell of spawnCriticalClearCells()) {
    chec.add(clearCells.findIndex((row) => row.x === cell.x && row.y === cell.y && row.z === cell.z));
  }
  let foreign = 0;
  for (const posi of chec) {
    const cell = clearCells[posi];
    if (!cell || sameBlock(cell)) continue;
    foreign += 1;
    pins.push(cell);
  }
  state.missing = missing + foreign;
  state.foreign = foreign;
  state.lastCheckAt = Date.now();
  dirty = true;
  pers();
  if (force) return { checked: seen.size + chec.size, missing, foreign, pinned: pins.length };
  if (state.running || pins.length === 0) return { checked: seen.size + chec.size, missing, foreign, pinned: 0 };
  const sweep = missing + foreign >= s.repairAfterMissing;
  log.warn(
    "spawn",
    `проверка нашла расхождений: ${missing} плана + ${foreign} чужих блоков, чиню точечно${sweep ? " и запускаю уборку" : ""}`,
  );
  startSpawnBuild("spawn-watch", "repair", { pins, sweep });
  return { checked: seen.size + chec.size, missing, foreign, pinned: pins.length };
};

export const spawnCriticalCells = (): blue[] => {
  const ltr = spawnMenuBlockLocation();
  const ns = (cell: blue): boolean => Math.abs(cell.x - lobby.x) <= 1 && Math.abs(cell.z - lobby.z) <= 1;
  return spawnBlueprint().filter(
    (cell) => (cell.y === fy && ns(cell)) || (cell.x === ltr.x && cell.y === ltr.y && cell.z === ltr.z),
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
  pinned: pendingPins.length,
});

export const spl = (): string[] => {
  const blueprint = spawnBlueprint();
  const cnts = new Map<string, number>();
  for (const cell of blueprint) cnts.set(cell.typeId, (cnts.get(cell.typeId) ?? 0) + 1);
  const lines = [`площадь ${s.size}×${s.size} на y=${fy}, алтарь меню в (${spawnMenuBlockLocation().x}, ${spawnMenuBlockLocation().y}, ${spawnMenuBlockLocation().z})`, `ячеек всего: ${blueprint.length}, за проход ≤ ${s.blocksPerRun}`];
  for (const [typeId, count] of [...cnts.entries()].sort((left, righ) => righ[1] - left[1])) {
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

export const isb = (ssnn: number): void => {
  lsb();
  const blueprint = spawnBlueprint();
  if (state.season !== ssnn) {
        state.cursor = 0;
    state.written = 0;
    state.running = true;
    state.mode = "build";
    state.season = ssnn;
    state.sweep = false;
    state.clearCursor = 0;
    state.cleared = 0;
    state.foreign = 0;
    pendingPins = [];
    dirty = true;
    pers();
    log.info("spawn", `сезон ${ssnn}: спавн пересобирается с нуля (${blueprint.length} ячеек)`);
  }
  ssp();
  regi("spawn-build", s.everyTicks, 3, () => spawnBuildTick());
  regi("spawn-watch", s.checkEveryTicks, 2, () => checkSpawnIntegrity());
  log.info("spawn", `blueprint: ${blueprint.length} ячеек, проверка каждые ${s.checkEveryTicks} тиков`);
};
