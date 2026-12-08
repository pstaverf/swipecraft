import { ItemStack, Player, world } from "@minecraft/server";
import { t } from "../kernel/i18n";
import { log } from "../kernel/logger";
import { lwj, swj } from "../kernel/store";
import { clam2 } from "../kernel/util";
import { audit } from "../security/audit";
import { ce2, case2, mk2, rc4, rl3 } from "./config";
import { burn, getTunables, metaOf, pk } from "./economy";
import { md3 } from "./balances";
import { di } from "./market";
import "./messages";
import type { ce5, ci7, cle, rari, si2 } from "../types/domain";

export interface cs10 {
  pulls: number;
  byCase: Record<string, number>;
  byRarity: Record<string, number>;
  byItem: Record<string, number>;
}

export interface or4 {
  ok: boolean;
  key: string;
  params?: Record<string, string | number>;
  lines?: string[];
}

let caseLog: cle[] = [];
let stat3: cs10 = { pulls: 0, byCase: {}, byRarity: {}, byItem: {} };
let dirty = false;

const rl2 = 5;

const wo2 = (entry: ce5): number => Math.max(0, entry.weight);

export const pw2 = (pool: ce5[]): number => pool.reduce((sum, entry) => sum + wo2(entry), 0);

export const oo4 = (caseId: ci7): { entry: ce5; percent: number }[] => {
  const def = case2[caseId];
  const total = pw2(def.pool);
  if (total <= 0) return [];
  return def.pool.map((entry) => ({ entry, percent: (wo2(entry) / total) * 100 }));
};

export const ro = (caseId: ci7): { rarity: rari; percent: number }[] => {
  const total = pw2(case2[caseId].pool);
  const merg = new Map<rari, number>();
  if (total <= 0) return [];
  for (const entry of case2[caseId].pool) {
    merg.set(entry.rarity, (merg.get(entry.rarity) ?? 0) + wo2(entry));
  }
  return [...merg.entries()]
    .map(([rarity, weight]) => ({ rarity, percent: (weight / total) * 100 }))
    .sort((left, righ) => righ.percent - left.percent);
};

export const cp4 = (caseId: ci7): { coins: number; keys: number } => {
  const percent = getTunables().casePricePercent;
  return {
    coins: Math.round((case2[caseId].priceCoins * clam2(percent, 10, 400)) / 100),
    keys: case2[caseId].priceKeys,
  };
};

export const ol2 = (view2: Player, caseId: ci7): string[] => {
  const lines = [t(view2, "case.odds.header", { case: case2[caseId].label, rolls: case2[caseId].rolls })];
  for (const row of ro(caseId)) {
    lines.push(t(view2, "case.odds.rarity", { color: rc4[row.rarity], rarity: rl3[row.rarity], percent: row.percent.toFixed(2) }));
  }
  for (const row of oo4(caseId)) {
    lines.push(
      t(view2, "case.odds.entry", {
        color: rc4[row.entry.rarity],
        item: row.entry.item.replace("minecraft:", ""),
        min: row.entry.min,
        max: row.entry.max > row.entry.min ? `-${row.entry.max}` : "",
        percent: row.percent.toFixed(2),
        enchant: row.entry.enchant && row.entry.enchant.length > 0 ? t(view2, "case.odds.enchant") : "",
      }),
    );
  }
  return lines;
};

const roll = (pool: ce5[]): ce5 | undefined => {
  const total = pw2(pool);
  if (total <= 0) return undefined;
  let tick2 = Math.random() * total;
  for (const entry of pool) {
    tick2 -= wo2(entry);
    if (tick2 > 0) continue;
    return entry;
  }
  return pool[pool.length - 1];
};

const bi4 = (entry: ce5): ItemStack | undefined => {
  const amount = entry.max > entry.min ? entry.min + Math.floor(Math.random() * (entry.max - entry.min + 1)) : entry.min;
  const data: si2 = { typeId: entry.item, amount };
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
    const left3 = container.addItem(stack);
    if (left3) player.dimension.spawnItem(left3, player.location);
  } catch (error) {
    log.error("cases", `выдача ${stack.typeId}: ${String(error)}`);
    try {
      player.dimension.spawnItem(stack, player.location);
    } catch {
      return;
    }
  }
};

const pl4 = (entry: cle): void => {
  caseLog.push(entry);
  if (caseLog.length > ce2.maxLogEntries) caseLog = caseLog.slice(-ce2.maxLogEntries);
  dirty = true;
};

const bump = (tabl2: Record<string, number>, key: string): void => {
  tabl2[key] = (tabl2[key] ?? 0) + 1;
};

const pers = (force = false): void => {
  if (!dirty && !force) return;
  swj(mk2.caseLog, caseLog);
  swj(mk2.caseStats, stat3);
  dirty = false;
};

export const lc3 = (): void => {
  const sl = lwj<cle[] | undefined>(mk2.caseLog, undefined);
  if (Array.isArray(sl)) {
    caseLog = sl.filter((row): row is cle => !!row && typeof row.item === "string" && typeof row.t === "number");
  }
  const ss8 = lwj<cs10 | undefined>(mk2.caseStats, undefined);
  if (ss8 && typeof ss8 === "object") {
    stat3 = {
      pulls: Number(ss8.pulls) || 0,
      byCase: ss8.byCase ?? {},
      byRarity: ss8.byRarity ?? {},
      byItem: ss8.byItem ?? {},
    };
  }
};

export const co5 = (player: Player, caseId: ci7, count: number, uk: boolean): or4 => {
  const pulls = clam2(Math.floor(count), 1, rl2);
  if (!(caseId in case2)) return { ok: false, key: "case.unknown" };
  const price = cp4(caseId);
  const meta = metaOf(player);
  if (uk) {
    const need = price.keys * pulls;
    if (need <= 0) return { ok: false, key: "case.keys.notNeeded" };
    if (meta.caseKeys < need) return { ok: false, key: "case.keys.missing", params: { need, have: meta.caseKeys } };
    return { ok: true, key: "case.ready", params: { count: pulls, price: 0, keys: need } };
  }
  const disc = pulls >= 5 ? (100 - ce2.fivePullDiscountPercent) / 100 : 1;
  const total = Math.round(price.coins * pulls * disc);
  if (total <= 0) return { ok: false, key: "case.free.only" };
  if (meta.coins < total) return { ok: false, key: "eco.balance.low", params: { need: total, have: meta.coins } };
  return { ok: true, key: "case.ready", params: { count: pulls, price: total, keys: 0 } };
};

export const oc6 = (player: Player, caseId: ci7, count: number, uk: boolean): or4 => {
  const pulls = clam2(Math.floor(count), 1, rl2);
  const chec = co5(player, caseId, pulls, uk);
  if (!chec.ok) return chec;
  const meta = metaOf(player);
  const price = cp4(caseId);
  let paid = 0;
  if (uk) {
    const need = price.keys * pulls;
    if (need > 0 && !pk(player, need)) return { ok: false, key: "case.keys.missing", params: { need, have: meta.caseKeys } };
  } else {
    const disc = pulls >= 5 ? (100 - ce2.fivePullDiscountPercent) / 100 : 1;
    paid = Math.round(price.coins * pulls * disc);
    if (paid > 0) {
      const burned = burn(player, paid, `case ${caseId} x${pulls}`);
      if (!burned.ok) return { ok: false, key: burned.key, params: burned.params };
    }
  }
  const lines: string[] = [];
  for (let index = 0; index < pulls; index += 1) {
    const pa = meta.pity + 1 >= ce2.pityPulls;
    const pool = case2[caseId].pool;
    const filt = pa ? pool.filter((entry) => entry.rarity === "legendary") : pool;
    const entry = roll(filt.length > 0 ? filt : pool);
    if (!entry) continue;
    meta.pity = entry.rarity === "legendary" ? 0 : meta.pity + 1;
    const stack = bi4(entry);
    if (!stack) continue;
    for (let r2 = 0; r2 < Math.max(1, case2[caseId].rolls); r2 += 1) {
      give(player, r2 === 0 ? stack : stack.clone());
    }
    meta.casePulls += 1;
    stat3.pulls += 1;
    bump(stat3.byCase, caseId);
    bump(stat3.byRarity, entry.rarity);
    bump(stat3.byItem, entry.item);
    pl4({
      t: Date.now(),
      player: player.name,
      caseId,
      item: entry.item,
      amount: stack.amount,
      rarity: entry.rarity,
      paid: Math.round(paid / pulls),
      pity: pa,
    });
    lines.push(`${pa ? "§6[гарант] " : ""}${rc4[entry.rarity]}${entry.item.replace("minecraft:", "")} x${stack.amount}`);
    if (entry.rarity === "legendary") {
      broa(t(player, "case.legendary", { player: player.name, item: entry.item.replace("minecraft:", ""), case: case2[caseId].label }));
    }
  }
  meta.updatedAt = Date.now();
  md3(player.id);
  pers(true);
  audit("cases", "open", player.name, `${caseId} x${pulls} за ${uk ? `${price.keys * pulls} ключей` : `${paid} монет`}`);
  return { ok: true, key: "case.result", params: { count: pulls, paid: paid > 0 ? paid : price.keys * pulls }, lines };
};

export const clf = (playerName: string, count: number): string[] => {
  const rows = caseLog.filter((row) => row.player === playerName).slice(-count);
  if (rows.length === 0) return ["выпадений нет"];
  return rows.map((row) => {
    const time = new Date(row.t).toISOString().slice(0, 16).replace("T", " ");
    return `${time} ${row.caseId}: ${rc4[row.rarity]}${row.item.replace("minecraft:", "")} x${row.amount}${row.pity ? " [гарант]" : ""} — ${row.paid}`;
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
  const lines = [`всего вскрытий: ${stat3.pulls}`];
  for (const [rarity, value] of Object.entries(stat3.byRarity)) {
    const percent = stat3.pulls > 0 ? (value / stat3.pulls) * 100 : 0;
    lines.push(`${rarity}: ${value} (${percent.toFixed(2)}%)`);
  }
  const top = Object.entries(stat3.byItem)
    .sort((left, righ) => righ[1] - left[1])
    .slice(0, ce2.maxStatsEntries);
  if (top.length > 0) {
    lines.push("топ предметов:");
    for (const [item, value] of top.slice(0, 10)) lines.push(`  ${item.replace("minecraft:", "")}: ${value}`);
  }
  return lines;
};

export const caseStats = (): { pulls: number; byRarity: Record<string, number> } => ({
  pulls: stat3.pulls,
  byRarity: { ...stat3.byRarity },
});

export const po5 = (player: Player): { value: number; need: number } => ({
  value: metaOf(player).pity,
  need: ce2.pityPulls,
});

export const fc5 = (): void => {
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
