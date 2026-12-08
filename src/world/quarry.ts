import { BlockPermutation, ItemStack, Player, world } from "@minecraft/server";
import { CONFIG, STORE_KEYS } from "../config";
import { t } from "../kernel/i18n";
import { log } from "../kernel/logger";
import { lwj, saveWorldJson } from "../kernel/store";
import { regi } from "../kernel/ticker";
import { distance2d } from "../kernel/util";
import { audit, notifyAdmins } from "../security/audit";
import { burn, getTunables, metaOf } from "../meta/economy";
import { bord } from "./border";
import { grantGrace } from "../security/anticheat";
import { isInsideLobby } from "./spawn";
import type { Vector3 } from "@minecraft/server";
import type { qd, qr } from "../types/domain";
import "./messages";

const q = CONFIG.quarry;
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

interface qrrs {
  claims: qr[];
  season: number;
}

const state: qrrs = { claims: [], season: 0 };

let dirty = false;

const markDirty = (): void => {
  dirty = true;
};

export const qrrc = (): number => {
  const side = q.radius * 2 + 1;
  return side * side * q.depth;
};

export const quarryCellAt = (clm: Pick<qr, "x" | "z" | "topY">, index: number): Vector3 => {
  const side = q.radius * 2 + 1;
  const laye = Math.floor(index / (side * side));
  const inla = index % (side * side);
  const row = Math.floor(inla / side);
  const colu = row % 2 === 0 ? inla % side : side - 1 - (inla % side);
  return { x: clm.x - q.radius + colu, y: clm.topY - laye, z: clm.z - q.radius + row };
};

export const qi = (clm: Pick<qr, "buffer">): number => clm.buffer.reduce((sum, row) => sum + row.amount, 0);

export const qs = (clm: Pick<qr, "buffer">): number => Math.ceil(qi(clm) / 64);

const atb = (clm: qr, drop: qd): void => {
  const row = clm.buffer.find((entry) => entry.typeId === drop.typeId);
  if (row) row.amount += drop.amount;
  else clm.buffer.push({ typeId: drop.typeId, amount: drop.amount });
};

export const findQuarry = (playerId: string): qr | undefined => state.claims.find((row) => row.ownerId === playerId);

export const lq = (): qr[] => state.claims.slice();

export const qa = (id: string): qr | undefined => state.claims.find((row) => row.id === id);

export const ldqr = (): number => {
  const sto2 = lwj<Partial<qrrs>>(STORE_KEYS.quarry, {});
  const claims = Array.isArray(sto2.claims) ? sto2.claims : [];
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
  state.season = Number.isFinite(sto2.season) ? (sto2.season as number) : 0;
  return state.claims.length;
};

export const fq = (): void => {
  if (!dirty) return;
  dirty = false;
  saveWorldJson(STORE_KEYS.quarry, { claims: state.claims, season: state.season });
};

export const qc2 = (): number => q.setupCost;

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
  const clm = findQuarry(player.id);
  if (!clm) return [t(player, "quarry.status.none")];
  const total = qrrc();
  const status = clm.full ? t(player, "quarry.state.full") : clm.scan >= total ? t(player, "quarry.state.done") : t(player, "quarry.state.works");
  return [
    t(player, "quarry.progress", {
      mined: clm.mined,
      total,
      items: qi(clm),
      stacks: qs(clm),
      limit: q.bufferStacks,
      skipped: clm.skipped,
      status,
    }),
    t(player, "quarry.where", { x: clm.x, z: clm.z, top: clm.topY, bottom: clm.topY - q.depth + 1 }),
  ];
};

const clmf = (player: Player): qr => {
  const center = player.location;
  return { x: Math.floor(center.x), z: Math.floor(center.z), topY: Math.floor(center.y) - 1 } as qr;
};

export const cpq = (player: Player): { ok: boolean; key: string; params?: Record<string, string | number> } => {
  if (!getTunables().quarryEnabled) return result(false, "quarry.err.disabled");
  if (findQuarry(player.id)) return result(false, "quarry.err.exists");
  if (state.claims.length >= q.maxClaims) return result(false, "quarry.err.full", { max: q.maxClaims });
  const site = clmf(player);
  if (isInsideLobby({ x: site.x, y: 0, z: site.z })) return result(false, "quarry.err.lobby", { distance: CONFIG.lobby.radius + q.radius + 2 });
  if (site.topY > q.maxY) return result(false, "quarry.err.height", { y: q.maxY });
  if (site.topY - q.depth + 1 < q.minY) return result(false, "quarry.err.depth", { y: q.minY });
  const radius = Math.round(bord());
  const span = q.radius + 1;
  if (Math.hypot(site.x, site.z) + span > radius) return result(false, "quarry.err.border", { radius });
  for (const othe of state.claims) {
    if (distance2d({ x: site.x, y: 0, z: site.z }, { x: othe.x, y: 0, z: othe.z }) < q.minDistance) {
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
    cells: qrrc(),
  });
};

export const crtq = (player: Player): { ok: boolean; key: string; params?: Record<string, string | number> } => {
  const check = cpq(player);
  if (!check.ok) return check;
  const site = clmf(player);
  const clm: qr = {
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
  const paid = burn(player, q.setupCost, `quarry #${clm.id}`);
  if (!paid.ok) return paid;
  state.claims.push(clm);
  markDirty();
  fq();
  audit(player.name, "quarry", "create", `#${clm.id} (${clm.x},${clm.z}) y${clm.topY}, −${q.setupCost}`);
  return result(true, "quarry.created", { id: clm.id, cells: qrrc(), cost: q.setupCost, symbol: "₡" });
};

export const clsq = (player: Player): { ok: boolean; key: string; params?: Record<string, string | number> } => {
  const clm = findQuarry(player.id);
  if (!clm) return result(false, "quarry.err.none");
  const left = qi(clm);
  state.claims = state.claims.filter((row) => row.id !== clm.id);
  markDirty();
  fq();
  audit(player.name, "quarry", "close", `#${clm.id} добыто ${clm.mined}, буфер ${left}`);
  return result(true, "quarry.closed", { mined: clm.mined, left });
};

export const collectQuarry = (player: Player): { ok: boolean; key: string; params?: Record<string, string | number> } => {
  const clm = findQuarry(player.id);
  if (!clm) return result(false, "quarry.err.none");
  if (clm.buffer.length === 0) return result(false, "quarry.err.empty");
  let container;
  try {
    container = player.getComponent("minecraft:inventory")?.container;
  } catch (error) {
    log.error("quarry", `инвентарь ${player.name}: ${String(error)}`);
    return result(false, "quarry.err.inventory");
  }
  if (!container) return result(false, "quarry.err.inventory");
  let tkn = 0;
  for (const row of [...clm.buffer]) {
    let rema = row.amount;
    while (rema > 0) {
      const chu3 = Math.min(rema, slo(row.typeId));
      let placed = 0;
      try {
        const lef2 = container.addItem(new ItemStack(row.typeId, chu3));
        placed = lef2 ? chu3 - lef2.amount : chu3;
      } catch (error) {
        log.error("quarry", `addItem ${row.typeId} для ${player.name}: ${String(error)}`);
        placed = 0;
      }
      if (placed <= 0) break;
      tkn += placed;
      rema -= placed;
    }
    if (rema <= 0) clm.buffer = clm.buffer.filter((cndd) => cndd.typeId !== row.typeId);
    else {
      const entry = clm.buffer.find((cndd) => cndd.typeId === row.typeId);
      if (entry) entry.amount = rema;
    }
    if (rema > 0) break;
  }
  clm.full = false;
  markDirty();
  fq();
  const left = qi(clm);
  audit(player.name, "quarry", "collect", `#${clm.id} +${tkn}, в буфере ${left}`);
  if (tkn === 0) return result(false, "quarry.err.space", { left });
  return result(true, "quarry.collected", { count: tkn, left });
};

const slo = (typeId: string): number => {
  try {
    const max = new ItemStack(typeId, 1).maxAmount;
    return Number.isFinite(max) && max > 0 ? Math.min(max, 64) : 64;
  } catch {
    return 64;
  }
};

const dime = (): ReturnType<typeof world.getDimension> => world.getDimension(CONFIG.lobby.dimension);

const digOne = (clm: qr, dimension: ReturnType<typeof world.getDimension>, budget: { advances: number }): boolean => {
  const total = qrrc();
  while (clm.scan < total && budget.advances > 0) {
    budget.advances -= 1;
    const spot = quarryCellAt(clm, clm.scan);
    clm.scan += 1;
    let block;
    try {
      block = dimension.getBlock(spot);
    } catch {
      clm.skipped += 1;
      continue;
    }
    if (!block || block.isAir) {
      clm.skipped += 1;
      continue;
    }
    const drop = QUARRY_MINABLE[block.typeId];
    if (!drop) {
      clm.skipped += 1;
      continue;
    }
    try {
      dimension.setBlockPermutation(spot, BlockPermutation.resolve(AIR));
    } catch (error) {
            log.debug("quarry", `setBlockPermutation ${spot.x},${spot.y},${spot.z}: ${String(error)}`);
      clm.skipped += 1;
      continue;
    }
    clm.mined += 1;
    atb(clm, drop);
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

const markExhausted = (clm: qr, owner: Player | undefined): void => {
  audit(clm.ownerName, "quarry", "exhausted", `#${clm.id} добыто ${clm.mined}, пропущено ${clm.skipped}`);
  notifyAdmins(`[quarry] #${clm.id} вычерпан: ${clm.mined} ячеек (${clm.ownerName}), в буфере ${qi(clm)}`);
  whisper(owner, "quarry.notify.done", { mined: clm.mined, skipped: clm.skipped });
};

export const quarryTick = (): void => {
  if (state.claims.length === 0 || !getTunables().quarryEnabled) return;
  const dimension = dime();
  const owne = oo();
  const total = qrrc();
  const work = state.claims.filter((clm) => !clm.full && clm.scan < total && owne.has(clm.ownerId));
  if (work.length === 0) return;
  const wrts = work.length * q.cellsPerClaim + q.extraCells;
  const budget = { advances: wrts * q.maxSkipPerCell };
  let spent = 0;
  for (const clm of work) {
    while (spent < wrts) {
      if (clm.full || clm.scan >= total) break;
      if (!digOne(clm, dimension, budget)) break;
      spent += 1;
      if (qs(clm) >= q.bufferStacks) {
        clm.full = true;
        whisper(owne.get(clm.ownerId), "quarry.notify.full", { stacks: q.bufferStacks });
        break;
      }
    }
    if (clm.scan >= total) markExhausted(clm, owne.get(clm.ownerId));
  }
  if (spent > 0) markDirty();
};

const pickLanding = (clm: qr, dimension: ReturnType<typeof world.getDimension>): Vector3 | undefined => {
  for (let y = clm.topY; y >= clm.topY - q.depth + 1; y -= 1) {
    try {
      const cell = dimension.getBlock({ x: clm.x, y, z: clm.z });
      if (!cell || !cell.isAir) continue;
      const below = dimension.getBlock({ x: clm.x, y: y - 1, z: clm.z });
      if (!below || below.isAir) continue;
      return { x: clm.x + 0.5, y, z: clm.z + 0.5 };
    } catch {
      continue;
    }
  }
  return undefined;
};

export const teleportToQuarry = (player: Player): { ok: boolean; key: string; params?: Record<string, string | number> } => {
  const clm = findQuarry(player.id);
  if (!clm) return result(false, "quarry.err.none");
  const spot = pickLanding(clm, dime());
    if (!spot) return result(false, "quarry.err.land");
  try {
    player.teleport(spot, { dimension: dime() });
  } catch (error) {
    log.debug("quarry", `teleport ${player.name}: ${String(error)}`);
    return result(false, "quarry.err.none");
  }
  grantGrace(player.id, 3000);
  audit(player.name, "quarry", "teleport", `#${clm.id} y${spot.y}`);
  return result(true, "quarry.go.done", { id: clm.id, y: spot.y });
};

export const quarryAdminLines = (): string[] =>
  state.claims.map((clm) => {
    const total = qrrc();
    const status = clm.full ? "буфер полон" : clm.scan >= total ? "вычерпан" : "роет";
    return `#${clm.id} · ${clm.ownerName} · (${clm.x},${clm.z}) y${clm.topY} · ${clm.mined}/${total} · буфер ${qi(clm)} шт. (${qs(clm)}/${q.bufferStacks}) · ${status}`;
  });

export const rq = (actor: string, id: string): { ok: boolean; key: string; params?: Record<string, string | number> } => {
  const clm = qa(id);
  if (!clm) return result(false, "quarry.err.id", { id });
  const lost = qi(clm);
  state.claims = state.claims.filter((row) => row.id !== id);
  markDirty();
  fq();
  const owner = world.getAllPlayers().find((player) => player.id === clm.ownerId);
  if (owner) whisper(owner, "quarry.released", { id, lost });
  audit(actor, "quarry", "release", `#${id} владельца ${clm.ownerName}, буфер ${lost} предметов`);
  notifyAdmins(`[quarry] ${actor} освободил #${id} (в буфере было ${lost} предметов — игрок их не получил)`);
  return result(true, "quarry.released", { id, lost });
};

export const quarrySummary = (): { claims: number; mined: number; items: number; online: number; enabled: boolean } => {
  const owne = oo();
  return {
    claims: state.claims.length,
    mined: state.claims.reduce((sum, clm) => sum + clm.mined, 0),
    items: state.claims.reduce((sum, clm) => sum + qi(clm), 0),
    online: state.claims.filter((clm) => owne.has(clm.ownerId)).length,
    enabled: getTunables().quarryEnabled,
  };
};

export const initQuarry = (ssnn: number): void => {
  const ldd = ldqr();
  const stal = state.claims.filter((clm) => clm.season !== ssnn);
  if (stal.length > 0) {
    state.claims = state.claims.filter((clm) => clm.season === ssnn);
    log.info("quarry", `списано карьеров прошлого сезона: ${stal.length}`);
  }
  state.season = ssnn;
  markDirty();
  fq();
  regi("quarry-dig", q.everyTicks, 4, () => {
    quarryTick();
    fq();
  });
  log.info("quarry", `задача quarry-dig каждые ${q.everyTicks} тиков; карьеров загружено ${state.claims.length} (в мире было ${ldd})`);
};
