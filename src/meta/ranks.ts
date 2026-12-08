import { Player, world } from "@minecraft/server";
import { t } from "../kernel/i18n";
import { audit } from "../security/audit";
import { RANKS, rc7 } from "./config";
import { burn, getTunables, metaOf, rb3 } from "./economy";
import { md3 } from "./balances";
import { ai } from "./cosmetics";
import { fd2 } from "../kernel/util";
import type { rd5 } from "../types/domain";
import "./messages";

const byId = new Map<string, rd5>(RANKS.map((row) => [row.id, row]));

let issued: Record<string, number> = {};
let compensated = 0;

const oo3 = (player: Player): string[] => {
  const meta = metaOf(player);
  if (!Array.isArray(meta.rankOwned)) {
    meta.rankOwned = [];
    md3(player.id);
  }
  const clea2 = meta.rankOwned.filter((id) => byId.has(id));
  if (clea2.length !== meta.rankOwned.length) {
    meta.rankOwned = clea2;
    md3(player.id);
  }
  return meta.rankOwned;
};

export const bro = (player: Player): rd5 | undefined => {
  let best: rd5 | undefined;
  for (const id of oo3(player)) {
    const row = byId.get(id);
    if (row && (best === undefined || row.order > best.order)) best = row;
  }
  const meta = metaOf(player);
  const want = best?.id ?? "";
  if (meta.rank !== want) {
    meta.rank = want;
    meta.rankAt = best ? Date.now() : 0;
    md3(player.id);
  }
  return best;
};

export const art = (player: Player): string => {
  if (!getTunables().ranksEnabled) return "";
  return bro(player)?.tag ?? "";
};

export const syncRankTags = (): number => {
  const players = world.getAllPlayers();
  let chan = 0;
  for (const player of players) {
    const meta = metaOf(player);
    const want = art(player);
    if (meta.rankTag === want) continue;
    meta.rankTag = want;
    md3(player.id);
    ai(player);
    chan += 1;
  }
  return chan;
};

export const srtf = (player: Player): void => {
  const meta = metaOf(player);
  const want = art(player);
  if (meta.rankTag === want) return;
  meta.rankTag = want;
  md3(player.id);
  ai(player);
};

export interface rgr {
  ok: boolean;
  key: string;
  params?: Record<string, string | number>;
    rank?: rd5;
    refund?: number;
}

export const grantRank = (player: Player, id: string, opts: { actor?: string; paid?: number } = {}): rgr => {
  const def = byId.get(id);
  if (!def) return { ok: false, key: "rank.err.unknown", params: { id } };
  const meta = metaOf(player);
  const owned = oo3(player);
  const paid = Math.max(0, Math.floor(opts.paid ?? 0));
  if (owned.includes(def.id)) {
    const refund = comp(paid);
    compensated += 1;
    if (refund > 0) rb3(player, refund, `дубликат ранга ${def.id}`);
    meta.updatedAt = Date.now();
    md3(player.id);
    audit("ranks", "duplicate", player.name, `${def.id} → компенсация ${refund} ₡`);
    return { ok: true, key: refund > 0 ? "rank.dup.refund" : "rank.dup", params: { label: def.label, refund }, rank: def, refund };
  }
  const best = bro(player);
  owned.push(def.id);
  meta.updatedAt = Date.now();
  md3(player.id);
  issued[def.id] = (issued[def.id] ?? 0) + 1;
  audit("ranks", "grant", opts.actor && opts.actor.length > 0 ? opts.actor : player.name, `${def.id} через ${paid > 0 ? `кейс (${paid} ₡)` : "выдачу"}`);
  const befo = best?.order ?? 0;
  srtf(player);
  if (def.order > befo) {
    const lines = [`§6★ ${player.name} ${t(player, "rank.up", { rank: def.label })}`];
    for (const target of world.getAllPlayers()) {
      try {
        target.sendMessage(lines[0]);
      } catch {
        continue;
      }
    }
    return { ok: true, key: "rank.upgraded", params: { label: def.label, paid }, rank: def };
  }
    const refund = comp(paid);
  compensated += 1;
  if (refund > 0) rb3(player, refund, `ранг ниже текущего ${def.id}`);
  return {
    ok: true,
    key: refund > 0 ? "rank.below.refund" : "rank.below",
    params: { label: def.label, refund, best: best?.label ?? "" },
    rank: def,
    refund,
  };
};

const comp = (paid: number): number => Math.round((paid * rc7.duplicateRefundPercent) / 100);

export const ro3 = (): { def: rd5; percent: number }[] => {
  const total = RANKS.reduce((sum, row) => sum + Math.max(0, row.weight), 0);
  if (total <= 0) return [];
  return RANKS.filter((row) => row.weight > 0).map((row) => ({ def: row, percent: (row.weight / total) * 100 }));
};

export interface rrr {
  ok: boolean;
  key: string;
  params?: Record<string, string | number>;
  lines?: string[];
  paid: number;
}

export const rollRanks = (player: Player, count: number): rrr => {
  if (!getTunables().ranksEnabled) return { ok: false, key: "rank.off", params: {}, paid: 0 };
  const pulls = Math.max(1, Math.min(Math.floor(count), rc7.maxRollsPerCall));
  const price = rc7.priceCoins * pulls;
  const burned = burn(player, price, `${rc7.id} x${pulls}`);
  if (!burned.ok) return { ok: false, key: burned.key, params: burned.params, paid: 0 };
  const lines: string[] = [];
  let refunded = 0;
  for (let index = 0; index < pulls; index += 1) {
    const entry = pr7();
    if (!entry) continue;
    const result = grantRank(player, entry.id, { actor: player.name, paid: rc7.priceCoins });
    if (result.refund) refunded += result.refund;
    lines.push(
      result.rank
        ? `${co6(result.rank)}${result.rank.label}§r${result.refund ? ` — ${t(player, "rank.refund.tag", { refund: result.refund })}` : ""}`
        : `§7${t(player, result.key, result.params)}`,
    );
  }
  metaOf(player).updatedAt = Date.now();
  md3(player.id);
  return {
    ok: true,
    key: "rank.rolled",
    params: { count: pulls, paid: price, refunded },
    lines,
    paid: price,
  };
};

const pr7 = (): rd5 | undefined => {
  const pool = RANKS.filter((row) => row.weight > 0);
  const total = pool.reduce((sum, row) => sum + Math.max(0, row.weight), 0);
  if (total <= 0) return undefined;
  let tick2 = Math.random() * total;
  for (const row of pool) {
    tick2 -= Math.max(0, row.weight);
    if (tick2 > 0) continue;
    return row;
  }
  return pool[pool.length - 1];
};

const co6 = (def: rd5): string =>
  def.rarity === "legendary" ? "§6" : def.rarity === "epic" ? "§5" : def.rarity === "rare" ? "§b" : "§f";

export const rl6 = (player: Player): string[] => {
  const owned = metaOf(player).rankOwned;
  const best = bro(player);
  const lines: string[] = [];
  for (const row of [...RANKS].sort((left, righ) => righ.order - left.order)) {
    const mine = owned.includes(row.id);
    const mark = best?.id === row.id ? "§a★" : mine ? "§a✓" : row.weight === 0 ? "§7•" : "§8·";
    lines.push(`${mark} ${co6(row)}${row.label}§r ${mine ? t(player, "rank.owned") : row.weight === 0 ? t(player, "rank.unroll") : `${t(player, "rank.odds")}: ${op4(row.weight)}%`}`);
  }
  if (best) {
    lines.push("");
    lines.push(t(player, "rank.since", { time: fd2(Date.now() - metaOf(player).rankAt) }));
  }
  return lines;
};

const op4 = (weight: number): string => {
  const total = RANKS.reduce((sum, row) => sum + Math.max(0, row.weight), 0);
  return total <= 0 ? "0" : ((weight / total) * 100).toFixed(2).replace(/\.?0+$/, "");
};

export const rol = (player: Player): string[] => {
  const rows = ro3();
  if (rows.length === 0) return [t(player, "rank.off")];
  return [t(player, "rank.case.price", { price: rc7.priceCoins }), ...rows.map((row) => `${co6(row.def)}${row.def.label}§r — ${row.percent.toFixed(2)}%`)];
};

export const rankLeaders = (limit: number): { name: string; label: string; order: number }[] => {
  const rows: { name: string; label: string; order: number }[] = [];
  for (const player of world.getAllPlayers()) {
    const best = bro(player);
    if (!best) continue;
    rows.push({ name: player.name, label: best.label, order: best.order });
  }
  rows.sort((left, righ) => righ.order - left.order || left.name.localeCompare(righ.name));
  return rows.slice(0, Math.max(0, limit));
};

export const rankTopLines = (player: Player): string[] => {
  const lead2 = rankLeaders(3);
  if (lead2.length === 0) return [`§7${t(player, "rank.top.empty")}`];
  return [`§d${t(player, "rank.top.title")}`, ...lead2.map((row, index) => `§f${index + 1}. §d${row.label}§r — ${row.name}`)];
};

export const rs4 = (player: Player): string[] => {
  const meta = metaOf(player);
  const best = bro(player);
  return [
    t(player, "rank.status.line", { rank: best ? best.label : t(player, "rank.none"), owned: meta.rankOwned.length, total: RANKS.length }),
    t(player, "rank.case.price", { price: rc7.priceCoins }),
    `${t(player, "rank.duplicate.refund")}: ${rc7.duplicateRefundPercent}%`,
    best ? t(player, "rank.tag.line", { tag: best.tag.trim() }) : t(player, "rank.tag.none"),
  ];
};

export const rankReport = (): string[] => {
  const rows = Object.entries(issued).sort((left, righ) => righ[1] - left[1]);
  const total = rows.reduce((sum, [, count]) => sum + count, 0);
  return [
    `рангов роздано: ${total}, компенсировано дублей: ${compensated}`,
    ...(rows.length === 0 ? ["выдач с запуска не было"] : rows.map(([id, count]) => `${byId.get(id)?.label ?? id}: ${count}`)),
    `кран: ${getTunables().ranksEnabled ? "вкл" : "выкл (префиксы сняты, кейс закрыт)"}`,
  ];
};

export const rs5 = (): { issued: number; compensated: number } => ({
  issued: Object.values(issued).reduce((sum, count) => sum + count, 0),
  compensated,
});

export const ral = (player: Player): string => {
  const stat3 = rs5();
  return t(player, "admin.world.ranks.line", {
    state: getTunables().ranksEnabled ? t(player, "admin.world.on") : t(player, "admin.world.off"),
    issued: stat3.issued,
    compensated: stat3.compensated,
  });
};

export const rankProbe = (player: Player): { best: string; owned: number; tag: string } => {
  const best = bro(player);
  return { best: best?.id ?? "", owned: metaOf(player).rankOwned.length, tag: metaOf(player).rankTag };
};
