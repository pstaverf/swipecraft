import { ItemStack, Player, world } from "@minecraft/server";
import { t } from "../kernel/i18n";
import { log } from "../kernel/logger";
import { lwj, saveWorldJson } from "../kernel/store";
import { clmp } from "../kernel/util";
import { audit } from "../security/audit";
import { CASE_ECONOMY, css, mtk, rari, rrt } from "./config";
import { burn, getTunables, metaOf, pk } from "./economy";
import { markDirty } from "./balances";
import { di } from "./market";
import "./messages";
import type { csnt, ci2, cle, rar2, seri } from "../types/domain";

export interface csst {
  pulls: number;
  byCase: Record<string, number>;
  byRarity: Record<string, number>;
  byItem: Record<string, number>;
}

export interface pnrs {
  ok: boolean;
  key: string;
  params?: Record<string, string | number>;
  lines?: string[];
}

let caseLog: cle[] = [];
let stats: csst = { pulls: 0, byCase: {}, byRarity: {}, byItem: {} };
let dirty = false;

const rndm = 5;

const wo = (entry: csnt): number => Math.max(0, entry.weight);

export const plwg = (pool: csnt[]): number => pool.reduce((sum, entry) => sum + wo(entry), 0);

export const ddsf = (caseId: ci2): { entry: csnt; percent: number }[] => {
  const def = css[caseId];
  const total = plwg(def.pool);
  if (total <= 0) return [];
  return def.pool.map((entry) => ({ entry, percent: (wo(entry) / total) * 100 }));
};

export const ro = (caseId: ci2): { rarity: rar2; percent: number }[] => {
  const total = plwg(css[caseId].pool);
  const mrgd = new Map<rar2, number>();
  if (total <= 0) return [];
  for (const entry of css[caseId].pool) {
    mrgd.set(entry.rarity, (mrgd.get(entry.rarity) ?? 0) + wo(entry));
  }
  return [...mrgd.entries()]
    .map(([rarity, weight]) => ({ rarity, percent: (weight / total) * 100 }))
    .sort((left, righ) => righ.percent - left.percent);
};

export const cspr = (caseId: ci2): { coins: number; keys: number } => {
  const percent = getTunables().casePricePercent;
  return {
    coins: Math.round((css[caseId].priceCoins * clmp(percent, 10, 400)) / 100),
    keys: css[caseId].priceKeys,
  };
};

export const oddsLines = (vwr: Player, caseId: ci2): string[] => {
  const lines = [t(vwr, "case.odds.header", { case: css[caseId].label, rolls: css[caseId].rolls })];
  for (const row of ro(caseId)) {
    lines.push(t(vwr, "case.odds.rarity", { color: rari[row.rarity], rarity: rrt[row.rarity], percent: row.percent.toFixed(2) }));
  }
  for (const row of ddsf(caseId)) {
    lines.push(
      t(vwr, "case.odds.entry", {
        color: rari[row.entry.rarity],
        item: row.entry.item.replace("minecraft:", ""),
        min: row.entry.min,
        max: row.entry.max > row.entry.min ? `-${row.entry.max}` : "",
        percent: row.percent.toFixed(2),
        enchant: row.entry.enchant && row.entry.enchant.length > 0 ? t(vwr, "case.odds.enchant") : "",
      }),
    );
  }
  return lines;
};

const roll = (pool: csnt[]): csnt | undefined => {
  const total = plwg(pool);
  if (total <= 0) return undefined;
  let tckt = Math.random() * total;
  for (const entry of pool) {
    tckt -= wo(entry);
    if (tckt > 0) continue;
    return entry;
  }
  return pool[pool.length - 1];
};

const buil = (entry: csnt): ItemStack | undefined => {
  const amount = entry.max > entry.min ? entry.min + Math.floor(Math.random() * (entry.max - entry.min + 1)) : entry.min;
  const data: seri = { typeId: entry.item, amount };
  if (entry.enchant && entry.enchant.length > 0) data.enchant = entry.enchant;
  return di(data);
};

const give = (player: Player, stack: ItemStack): void => {
  try {
    const container = player.getComponent("minecraft:inventory")?.container;
    if (!container) {
      player.dimension.spawnItem(stack, player.location);
      return;
    }
    const lef2 = container.addItem(stack);
    if (lef2) player.dimension.spawnItem(lef2, player.location);
  } catch (error) {
    log.error("cases", `выдача ${stack.typeId}: ${String(error)}`);
    try {
      player.dimension.spawnItem(stack, player.location);
    } catch {
      return;
    }
  }
};

const pshl = (entry: cle): void => {
  caseLog.push(entry);
  if (caseLog.length > CASE_ECONOMY.maxLogEntries) caseLog = caseLog.slice(-CASE_ECONOMY.maxLogEntries);
  dirty = true;
};

const bump = (tbl: Record<string, number>, key: string): void => {
  tbl[key] = (tbl[key] ?? 0) + 1;
};

const pers = (force = false): void => {
  if (!dirty && !force) return;
  saveWorldJson(mtk.caseLog, caseLog);
  saveWorldJson(mtk.caseStats, stats);
  dirty = false;
};

export const loadCases = (): void => {
  const sl = lwj<cle[] | undefined>(mtk.caseLog, undefined);
  if (Array.isArray(sl)) {
    caseLog = sl.filter((row): row is cle => !!row && typeof row.item === "string" && typeof row.t === "number");
  }
  const strd = lwj<csst | undefined>(mtk.caseStats, undefined);
  if (strd && typeof strd === "object") {
    stats = {
      pulls: Number(strd.pulls) || 0,
      byCase: strd.byCase ?? {},
      byRarity: strd.byRarity ?? {},
      byItem: strd.byItem ?? {},
    };
  }
};

export const cano = (player: Player, caseId: ci2, count: number, uk: boolean): pnrs => {
  const pulls = clmp(Math.floor(count), 1, rndm);
  if (!(caseId in css)) return { ok: false, key: "case.unknown" };
  const price = cspr(caseId);
  const meta = metaOf(player);
  if (uk) {
    const need = price.keys * pulls;
    if (need <= 0) return { ok: false, key: "case.keys.notNeeded" };
    if (meta.caseKeys < need) return { ok: false, key: "case.keys.missing", params: { need, have: meta.caseKeys } };
    return { ok: true, key: "case.ready", params: { count: pulls, price: 0, keys: need } };
  }
  const disc = pulls >= 5 ? (100 - CASE_ECONOMY.fivePullDiscountPercent) / 100 : 1;
  const total = Math.round(price.coins * pulls * disc);
  if (total <= 0) return { ok: false, key: "case.free.only" };
  if (meta.coins < total) return { ok: false, key: "eco.balance.low", params: { need: total, have: meta.coins } };
  return { ok: true, key: "case.ready", params: { count: pulls, price: total, keys: 0 } };
};

export const oc2 = (player: Player, caseId: ci2, count: number, uk: boolean): pnrs => {
  const pulls = clmp(Math.floor(count), 1, rndm);
  const check = cano(player, caseId, pulls, uk);
  if (!check.ok) return check;
  const meta = metaOf(player);
  const price = cspr(caseId);
  let paid = 0;
  if (uk) {
    const need = price.keys * pulls;
    if (need > 0 && !pk(player, need)) return { ok: false, key: "case.keys.missing", params: { need, have: meta.caseKeys } };
  } else {
    const disc = pulls >= 5 ? (100 - CASE_ECONOMY.fivePullDiscountPercent) / 100 : 1;
    paid = Math.round(price.coins * pulls * disc);
    if (paid > 0) {
      const burned = burn(player, paid, `case ${caseId} x${pulls}`);
      if (!burned.ok) return { ok: false, key: burned.key, params: burned.params };
    }
  }
  const lines: string[] = [];
  for (let index = 0; index < pulls; index += 1) {
    const pa = meta.pity + 1 >= CASE_ECONOMY.pityPulls;
    const pool = css[caseId].pool;
    const filt = pa ? pool.filter((entry) => entry.rarity === "legendary") : pool;
    const entry = roll(filt.length > 0 ? filt : pool);
    if (!entry) continue;
    meta.pity = entry.rarity === "legendary" ? 0 : meta.pity + 1;
    const stack = buil(entry);
    if (!stack) continue;
    for (let rll2 = 0; rll2 < Math.max(1, css[caseId].rolls); rll2 += 1) {
      give(player, rll2 === 0 ? stack : stack.clone());
    }
    meta.casePulls += 1;
    stats.pulls += 1;
    bump(stats.byCase, caseId);
    bump(stats.byRarity, entry.rarity);
    bump(stats.byItem, entry.item);
    pshl({
      t: Date.now(),
      player: player.name,
      caseId,
      item: entry.item,
      amount: stack.amount,
      rarity: entry.rarity,
      paid: Math.round(paid / pulls),
      pity: pa,
    });
    lines.push(`${pa ? "§6[гарант] " : ""}${rari[entry.rarity]}${entry.item.replace("minecraft:", "")} x${stack.amount}`);
    if (entry.rarity === "legendary") {
      broa(t(player, "case.legendary", { player: player.name, item: entry.item.replace("minecraft:", ""), case: css[caseId].label }));
    }
  }
  meta.updatedAt = Date.now();
  markDirty(player.id);
  pers(true);
  audit("cases", "open", player.name, `${caseId} x${pulls} за ${uk ? `${price.keys * pulls} ключей` : `${paid} монет`}`);
  return { ok: true, key: "case.result", params: { count: pulls, paid: paid > 0 ? paid : price.keys * pulls }, lines };
};

export const clf = (playerName: string, count: number): string[] => {
  const rows = caseLog.filter((row) => row.player === playerName).slice(-count);
  if (rows.length === 0) return ["выпадений нет"];
  return rows.map((row) => {
    const time = new Date(row.t).toISOString().slice(0, 16).replace("T", " ");
    return `${time} ${row.caseId}: ${rari[row.rarity]}${row.item.replace("minecraft:", "")} x${row.amount}${row.pity ? " [гарант]" : ""} — ${row.paid}`;
  });
};

export const rcl = (count: number): string[] => {
  const rows = caseLog.slice(-count);
  if (rows.length === 0) return ["журнал кейсов пуст"];
  return rows.map((row) => {
    const time = new Date(row.t).toISOString().slice(11, 19);
    return `${time} ${row.player}: ${row.caseId} → ${row.item.replace("minecraft:", "")} x${row.amount} (${row.rarity}${row.pity ? ", гарант" : ""})`;
  });
};

export const csl = (): string[] => {
  const lines = [`всего вскрытий: ${stats.pulls}`];
  for (const [rarity, value] of Object.entries(stats.byRarity)) {
    const percent = stats.pulls > 0 ? (value / stats.pulls) * 100 : 0;
    lines.push(`${rarity}: ${value} (${percent.toFixed(2)}%)`);
  }
  const top = Object.entries(stats.byItem)
    .sort((left, righ) => righ[1] - left[1])
    .slice(0, CASE_ECONOMY.maxStatsEntries);
  if (top.length > 0) {
    lines.push("топ предметов:");
    for (const [item, value] of top.slice(0, 10)) lines.push(`  ${item.replace("minecraft:", "")}: ${value}`);
  }
  return lines;
};

export const caseStats = (): { pulls: number; byRarity: Record<string, number> } => ({
  pulls: stats.pulls,
  byRarity: { ...stats.byRarity },
});

export const ptf = (player: Player): { value: number; need: number } => ({
  value: metaOf(player).pity,
  need: CASE_ECONOMY.pityPulls,
});

export const fc3 = (): void => {
  pers();
};

const broa = (text: string): void => {
  for (const player of world.getAllPlayers()) {
    try {
      player.sendMessage(text);
    } catch {
      continue;
    }
  }
};
