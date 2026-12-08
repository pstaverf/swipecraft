import { BlockPermutation, ItemStack, Player, world } from "@minecraft/server";
import { conf3, sk2 } from "../config";
import { t } from "../kernel/i18n";
import { log } from "../kernel/logger";
import { lwj, swj } from "../kernel/store";
import { rt2 } from "../kernel/ticker";
import { d2 } from "../kernel/util";
import { audit, na } from "../security/audit";
import { burn, getTunables, metaOf } from "../meta/economy";
import { br3 } from "./border";
import { gg } from "../security/anticheat";
import { iil } from "./spawn";
import type { Vector3 } from "@minecraft/server";
import type { qd, qr2 } from "../types/domain";
import "./messages";

const q = conf3.quarry;
const AIR = "minecraft:air";

export const QUARRY_MINABLE: Record<string, qd> = {
  "minecraft:stone": { typeId: "minecraft:cobblestone", amount: 1 },
  "minecraft:cobblestone": { typeId: "minecraft:cobblestone", amount: 1 },
  "minecraft:andesite": { typeId: "minecraft:andesite", amount: 1 },
  "minecraft:diorite": { typeId: "minecraft:diorite", amount: 1 },
  "minecraft:granite": { typeId: "minecraft:granite", amount: 1 },
  "minecraft:tuff": { typeId: "minecraft:tuff", amount: 1 },
  "minecraft:calcite": { typeId: "minecraft:calcite", amount: 1 },
  "minecraft:dripstone_block": { typeId: "minecraft:dripstone_block", amount: 1 },
  "minecraft:deepslate": { typeId: "minecraft:cobbled_deepslate", amount: 1 },
  "minecraft:cobbled_deepslate": { typeId: "minecraft:cobbled_deepslate", amount: 1 },
  "minecraft:polished_deepslate": { typeId: "minecraft:cobbled_deepslate", amount: 1 },
  "minecraft:clay": { typeId: "minecraft:clay_ball", amount: 4 },
  "minecraft:dirt": { typeId: "minecraft:dirt", amount: 1 },
  "minecraft:coarse_dirt": { typeId: "minecraft:dirt", amount: 1 },
  "minecraft:grass_block": { typeId: "minecraft:dirt", amount: 1 },
  "minecraft:sand": { typeId: "minecraft:sand", amount: 1 },
  "minecraft:red_sand": { typeId: "minecraft:red_sand", amount: 1 },
  "minecraft:gravel": { typeId: "minecraft:gravel", amount: 1 },
  "minecraft:sandstone": { typeId: "minecraft:sandstone", amount: 1 },
  "minecraft:red_sandstone": { typeId: "minecraft:red_sandstone", amount: 1 },
  "minecraft:netherrack": { typeId: "minecraft:netherrack", amount: 1 },
  "minecraft:soul_sand": { typeId: "minecraft:soul_sand", amount: 1 },
  "minecraft:soul_soil": { typeId: "minecraft:soul_soil", amount: 1 },
  "minecraft:end_stone": { typeId: "minecraft:end_stone", amount: 1 },
  "minecraft:obsidian": { typeId: "minecraft:obsidian", amount: 1 },
  "minecraft:coal_ore": { typeId: "minecraft:coal", amount: 1 },
  "minecraft:deepslate_coal_ore": { typeId: "minecraft:coal", amount: 1 },
  "minecraft:iron_ore": { typeId: "minecraft:raw_iron", amount: 1 },
  "minecraft:deepslate_iron_ore": { typeId: "minecraft:raw_iron", amount: 1 },
  "minecraft:copper_ore": { typeId: "minecraft:raw_copper", amount: 3 },
  "minecraft:deepslate_copper_ore": { typeId: "minecraft:raw_copper", amount: 3 },
  "minecraft:gold_ore": { typeId: "minecraft:raw_gold", amount: 1 },
  "minecraft:deepslate_gold_ore": { typeId: "minecraft:raw_gold", amount: 1 },
  "minecraft:redstone_ore": { typeId: "minecraft:redstone", amount: 4 },
  "minecraft:deepslate_redstone_ore": { typeId: "minecraft:redstone", amount: 4 },
  "minecraft:lapis_ore": { typeId: "minecraft:lapis_lazuli", amount: 8 },
  "minecraft:deepslate_lapis_ore": { typeId: "minecraft:lapis_lazuli", amount: 8 },
  "minecraft:diamond_ore": { typeId: "minecraft:diamond", amount: 1 },
  "minecraft:deepslate_diamond_ore": { typeId: "minecraft:diamond", amount: 1 },
  "minecraft:emerald_ore": { typeId: "minecraft:emerald", amount: 1 },
  "minecraft:deepslate_emerald_ore": { typeId: "minecraft:emerald", amount: 1 },
  "minecraft:quartz_ore": { typeId: "minecraft:quartz", amount: 1 },
  "minecraft:glowstone": { typeId: "minecraft:glowstone_dust", amount: 4 },
  "minecraft:ancient_debris": { typeId: "minecraft:ancient_debris", amount: 1 },
};

interface qs3 {
  claims: qr2[];
  season: number;
}

const state: qs3 = { claims: [], season: 0 };

let dirty = false;

const md3 = (): void => {
  dirty = true;
};

export const qc2 = (): number => {
  const side = q.radius * 2 + 1;
  return side * side * q.depth;
};

export const quarryCellAt = (clai2: Pick<qr2, "x" | "z" | "topY">, index: number): Vector3 => {
  const side = q.radius * 2 + 1;
  const laye = Math.floor(index / (side * side));
  const il4 = index % (side * side);
  const row = Math.floor(il4 / side);
  const colu = row % 2 === 0 ? il4 % side : side - 1 - (il4 % side);
  return { x: clai2.x - q.radius + colu, y: clai2.topY - laye, z: clai2.z - q.radius + row };
};

export const qi = (clai2: Pick<qr2, "buffer">): number => clai2.buffer.reduce((sum, row) => sum + row.amount, 0);

export const qs = (clai2: Pick<qr2, "buffer">): number => Math.ceil(qi(clai2) / 64);

const atb = (clai2: qr2, drop: qd): void => {
  const row = clai2.buffer.find((entry) => entry.typeId === drop.typeId);
  if (row) row.amount += drop.amount;
  else clai2.buffer.push({ typeId: drop.typeId, amount: drop.amount });
};

export const findQuarry = (playerId: string): qr2 | undefined => state.claims.find((row) => row.ownerId === playerId);

export const lq = (): qr2[] => state.claims.slice();

export const qa = (id: string): qr2 | undefined => state.claims.find((row) => row.id === id);

export const lq2 = (): number => {
  const stor = lwj<Partial<qs3>>(sk2.quarry, {});
  const claims = Array.isArray(stor.claims) ? stor.claims : [];
  state.claims = claims
    .filter((row) => row && typeof row.ownerId === "string" && typeof row.x === "number" && typeof row.topY === "number")
    .map((row) => ({
      ...row,
      scan: Number.isFinite(row.scan) ? Math.max(0, Math.floor(row.scan)) : 0,
      mined: Number.isFinite(row.mined) ? Math.max(0, Math.floor(row.mined)) : 0,
      skipped: Number.isFinite(row.skipped) ? Math.max(0, Math.floor(row.skipped)) : 0,
      full: row.full === true,
      buffer: Array.isArray(row.buffer) ? row.buffer.filter((drop) => drop && typeof drop.typeId === "string" && Number.isFinite(drop.amount) && drop.amount > 0) : [],
    }));
  state.season = Number.isFinite(stor.season) ? (stor.season as number) : 0;
  return state.claims.length;
};

export const fq = (): void => {
  if (!dirty) return;
  dirty = false;
  swj(sk2.quarry, { claims: state.claims, season: state.season });
};

export const qc3 = (): number => q.setupCost;

export const quarryShape = (): { side: number; cells: number; depth: number } => {
  const side = q.radius * 2 + 1;
  return { side, cells: side * side * q.depth, depth: q.depth };
};

const result = (ok: boolean, key: string, params?: Record<string, string | number>): { ok: boolean; key: string; params?: Record<string, string | number> } => ({
  ok,
  key,
  params,
});

export const ql = (player: Player): string[] => {
  const clai2 = findQuarry(player.id);
  if (!clai2) return [t(player, "quarry.status.none")];
  const total = qc2();
  const status = clai2.full ? t(player, "quarry.state.full") : clai2.scan >= total ? t(player, "quarry.state.done") : t(player, "quarry.state.works");
  return [
    t(player, "quarry.progress", {
      mined: clai2.mined,
      total,
      items: qi(clai2),
      stacks: qs(clai2),
      limit: q.bufferStacks,
      skipped: clai2.skipped,
      status,
    }),
    t(player, "quarry.where", { x: clai2.x, z: clai2.z, top: clai2.topY, bottom: clai2.topY - q.depth + 1 }),
  ];
};

const cf2 = (player: Player): qr2 => {
  const cent2 = player.location;
  return { x: Math.floor(cent2.x), z: Math.floor(cent2.z), topY: Math.floor(cent2.y) - 1 } as qr2;
};

export const cpq = (player: Player): { ok: boolean; key: string; params?: Record<string, string | number> } => {
  if (!getTunables().quarryEnabled) return result(false, "quarry.err.disabled");
  if (findQuarry(player.id)) return result(false, "quarry.err.exists");
  if (state.claims.length >= q.maxClaims) return result(false, "quarry.err.full", { max: q.maxClaims });
  const site = cf2(player);
  if (iil({ x: site.x, y: 0, z: site.z })) return result(false, "quarry.err.lobby", { distance: conf3.lobby.radius + q.radius + 2 });
  if (site.topY > q.maxY) return result(false, "quarry.err.height", { y: q.maxY });
  if (site.topY - q.depth + 1 < q.minY) return result(false, "quarry.err.depth", { y: q.minY });
  const radius = Math.round(br3());
  const span = q.radius + 1;
  if (Math.hypot(site.x, site.z) + span > radius) return result(false, "quarry.err.border", { radius });
  for (const othe of state.claims) {
    if (d2({ x: site.x, y: 0, z: site.z }, { x: othe.x, y: 0, z: othe.z }) < q.minDistance) {
      return result(false, "quarry.err.near", { distance: q.minDistance });
    }
  }
  const bala = metaOf(player).coins;
  if (bala < q.setupCost) return result(false, "eco.balance.low", { need: q.setupCost, have: bala });
  return result(true, "quarry.ready", {
    cost: q.setupCost,
    symbol: "₡",
    top: site.topY,
    bottom: site.topY - q.depth + 1,
    cells: qc2(),
  });
};

export const cq3 = (player: Player): { ok: boolean; key: string; params?: Record<string, string | number> } => {
  const chec = cpq(player);
  if (!chec.ok) return chec;
  const site = cf2(player);
  const clai2: qr2 = {
    id: `${Date.now().toString(36)}${Math.floor(Math.random() * 1296)
      .toString(36)
      .padStart(2, "0")}`,
    ownerId: player.id,
    ownerName: player.name,
    x: site.x,
    z: site.z,
    topY: site.topY,
    createdAt: Date.now(),
    season: state.season,
    scan: 0,
    mined: 0,
    skipped: 0,
    full: false,
    buffer: [],
  };
  const paid = burn(player, q.setupCost, `quarry #${clai2.id}`);
  if (!paid.ok) return paid;
  state.claims.push(clai2);
  md3();
  fq();
  audit(player.name, "quarry", "create", `#${clai2.id} (${clai2.x},${clai2.z}) y${clai2.topY}, −${q.setupCost}`);
  return result(true, "quarry.created", { id: clai2.id, cells: qc2(), cost: q.setupCost, symbol: "₡" });
};

export const cq4 = (player: Player): { ok: boolean; key: string; params?: Record<string, string | number> } => {
  const clai2 = findQuarry(player.id);
  if (!clai2) return result(false, "quarry.err.none");
  const left = qi(clai2);
  state.claims = state.claims.filter((row) => row.id !== clai2.id);
  md3();
  fq();
  audit(player.name, "quarry", "close", `#${clai2.id} добыто ${clai2.mined}, буфер ${left}`);
  return result(true, "quarry.closed", { mined: clai2.mined, left });
};

export const cq2 = (player: Player): { ok: boolean; key: string; params?: Record<string, string | number> } => {
  const clai2 = findQuarry(player.id);
  if (!clai2) return result(false, "quarry.err.none");
  if (clai2.buffer.length === 0) return result(false, "quarry.err.empty");
  let container;
  try {
    container = player.getComponent("minecraft:inventory")?.container;
  } catch (error) {
    log.error("quarry", `инвентарь ${player.name}: ${String(error)}`);
    return result(false, "quarry.err.inventory");
  }
  if (!container) return result(false, "quarry.err.inventory");
  let take2 = 0;
  for (const row of [...clai2.buffer]) {
    let rema = row.amount;
    while (rema > 0) {
      const chun2 = Math.min(rema, slo(row.typeId));
      let placed = 0;
      try {
        const left3 = container.addItem(new ItemStack(row.typeId, chun2));
        placed = left3 ? chun2 - left3.amount : chun2;
      } catch (error) {
        log.error("quarry", `addItem ${row.typeId} для ${player.name}: ${String(error)}`);
        placed = 0;
      }
      if (placed <= 0) break;
      take2 += placed;
      rema -= placed;
    }
    if (rema <= 0) clai2.buffer = clai2.buffer.filter((cand3) => cand3.typeId !== row.typeId);
    else {
      const entry = clai2.buffer.find((cand3) => cand3.typeId === row.typeId);
      if (entry) entry.amount = rema;
    }
    if (rema > 0) break;
  }
  clai2.full = false;
  md3();
  fq();
  const left = qi(clai2);
  audit(player.name, "quarry", "collect", `#${clai2.id} +${take2}, в буфере ${left}`);
  if (take2 === 0) return result(false, "quarry.err.space", { left });
  return result(true, "quarry.collected", { count: take2, left });
};

const slo = (typeId: string): number => {
  try {
    const max = new ItemStack(typeId, 1).maxAmount;
    return Number.isFinite(max) && max > 0 ? Math.min(max, 64) : 64;
  } catch {
    return 64;
  }
};

const do2 = (): ReturnType<typeof world.getDimension> => world.getDimension(conf3.lobby.dimension);

const do3 = (clai2: qr2, dimension: ReturnType<typeof world.getDimension>, budget: { advances: number }): boolean => {
  const total = qc2();
  while (clai2.scan < total && budget.advances > 0) {
    budget.advances -= 1;
    const spot = quarryCellAt(clai2, clai2.scan);
    clai2.scan += 1;
    let block;
    try {
      block = dimension.getBlock(spot);
    } catch {
      clai2.skipped += 1;
      continue;
    }
    if (!block || block.isAir) {
      clai2.skipped += 1;
      continue;
    }
    const drop = QUARRY_MINABLE[block.typeId];
    if (!drop) {
      clai2.skipped += 1;
      continue;
    }
    try {
      dimension.setBlockPermutation(spot, BlockPermutation.resolve(AIR));
    } catch (error) {
            log.debug("quarry", `setBlockPermutation ${spot.x},${spot.y},${spot.z}: ${String(error)}`);
      clai2.skipped += 1;
      continue;
    }
    clai2.mined += 1;
    atb(clai2, drop);
    return true;
  }
  return false;
};

const oo = (): Map<string, Player> => new Map(world.getAllPlayers().map((player) => [player.id, player]));

const whisper = (owner: Player | undefined, key: string, params?: Record<string, string | number>): void => {
  if (!owner) return;
  try {
    owner.sendMessage(t(owner, key, params));
  } catch (error) {
    log.debug("quarry", `notify ${owner.name}: ${String(error)}`);
  }
};

const me = (clai2: qr2, owner: Player | undefined): void => {
  audit(clai2.ownerName, "quarry", "exhausted", `#${clai2.id} добыто ${clai2.mined}, пропущено ${clai2.skipped}`);
  na(`[quarry] #${clai2.id} вычерпан: ${clai2.mined} ячеек (${clai2.ownerName}), в буфере ${qi(clai2)}`);
  whisper(owner, "quarry.notify.done", { mined: clai2.mined, skipped: clai2.skipped });
};

export const qt = (): void => {
  if (state.claims.length === 0 || !getTunables().quarryEnabled) return;
  const dimension = do2();
  const owne = oo();
  const total = qc2();
  const work = state.claims.filter((clai2) => !clai2.full && clai2.scan < total && owne.has(clai2.ownerId));
  if (work.length === 0) return;
  const writ = work.length * q.cellsPerClaim + q.extraCells;
  const budget = { advances: writ * q.maxSkipPerCell };
  let spen2 = 0;
  for (const clai2 of work) {
    while (spen2 < writ) {
      if (clai2.full || clai2.scan >= total) break;
      if (!do3(clai2, dimension, budget)) break;
      spen2 += 1;
      if (qs(clai2) >= q.bufferStacks) {
        clai2.full = true;
        whisper(owne.get(clai2.ownerId), "quarry.notify.full", { stacks: q.bufferStacks });
        break;
      }
    }
    if (clai2.scan >= total) me(clai2, owne.get(clai2.ownerId));
  }
  if (spen2 > 0) md3();
};

const pl = (clai2: qr2, dimension: ReturnType<typeof world.getDimension>): Vector3 | undefined => {
  for (let y = clai2.topY; y >= clai2.topY - q.depth + 1; y -= 1) {
    try {
      const cell = dimension.getBlock({ x: clai2.x, y, z: clai2.z });
      if (!cell || !cell.isAir) continue;
      const below = dimension.getBlock({ x: clai2.x, y: y - 1, z: clai2.z });
      if (!below || below.isAir) continue;
      return { x: clai2.x + 0.5, y, z: clai2.z + 0.5 };
    } catch {
      continue;
    }
  }
  return undefined;
};

export const ttq = (player: Player): { ok: boolean; key: string; params?: Record<string, string | number> } => {
  const clai2 = findQuarry(player.id);
  if (!clai2) return result(false, "quarry.err.none");
  const spot = pl(clai2, do2());
    if (!spot) return result(false, "quarry.err.land");
  try {
    player.teleport(spot, { dimension: do2() });
  } catch (error) {
    log.debug("quarry", `teleport ${player.name}: ${String(error)}`);
    return result(false, "quarry.err.none");
  }
  gg(player.id, 3000);
  audit(player.name, "quarry", "teleport", `#${clai2.id} y${spot.y}`);
  return result(true, "quarry.go.done", { id: clai2.id, y: spot.y });
};

export const qal = (): string[] =>
  state.claims.map((clai2) => {
    const total = qc2();
    const status = clai2.full ? "буфер полон" : clai2.scan >= total ? "вычерпан" : "роет";
    return `#${clai2.id} · ${clai2.ownerName} · (${clai2.x},${clai2.z}) y${clai2.topY} · ${clai2.mined}/${total} · буфер ${qi(clai2)} шт. (${qs(clai2)}/${q.bufferStacks}) · ${status}`;
  });

export const rq = (actor: string, id: string): { ok: boolean; key: string; params?: Record<string, string | number> } => {
  const clai2 = qa(id);
  if (!clai2) return result(false, "quarry.err.id", { id });
  const lost = qi(clai2);
  state.claims = state.claims.filter((row) => row.id !== id);
  md3();
  fq();
  const owner = world.getAllPlayers().find((player) => player.id === clai2.ownerId);
  if (owner) whisper(owner, "quarry.released", { id, lost });
  audit(actor, "quarry", "release", `#${id} владельца ${clai2.ownerName}, буфер ${lost} предметов`);
  na(`[quarry] ${actor} освободил #${id} (в буфере было ${lost} предметов — игрок их не получил)`);
  return result(true, "quarry.released", { id, lost });
};

export const quarrySummary = (): { claims: number; mined: number; items: number; online: number; enabled: boolean } => {
  const owne = oo();
  return {
    claims: state.claims.length,
    mined: state.claims.reduce((sum, clai2) => sum + clai2.mined, 0),
    items: state.claims.reduce((sum, clai2) => sum + qi(clai2), 0),
    online: state.claims.filter((clai2) => owne.has(clai2.ownerId)).length,
    enabled: getTunables().quarryEnabled,
  };
};

export const iq = (si3: number): void => {
  const load = lq2();
  const stal = state.claims.filter((clai2) => clai2.season !== si3);
  if (stal.length > 0) {
    state.claims = state.claims.filter((clai2) => clai2.season === si3);
    log.info("quarry", `списано карьеров прошлого сезона: ${stal.length}`);
  }
  state.season = si3;
  md3();
  fq();
  rt2("quarry-dig", q.everyTicks, 4, () => {
    qt();
    fq();
  });
  log.info("quarry", `задача quarry-dig каждые ${q.everyTicks} тиков; карьеров загружено ${state.claims.length} (в мире было ${load})`);
};
