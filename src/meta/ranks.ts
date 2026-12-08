import { Player, world } from "@minecraft/server";
import { t } from "../kernel/i18n";
import { audit } from "../security/audit";
import { RANKS, RANK_CASE } from "./config";
import { burn, getTunables, metaOf, refundBurn } from "./economy";
import { markDirty } from "./balances";
import { applyIdentity } from "./cosmetics";
import { frmt } from "../kernel/util";
import type { RankDef } from "../types/domain";
import "./messages";

const byId = new Map<string, RankDef>(RANKS.map((row) => [row.id, row]));

let issued: Record<string, number> = {};
let compensated = 0;

const ownedOf = (player: Player): string[] => {
  const meta = metaOf(player);
  if (!Array.isArray(meta.rankOwned)) {
    meta.rankOwned = [];
    markDirty(player.id);
  }
  const cln = meta.rankOwned.filter((id) => byId.has(id));
  if (cln.length !== meta.rankOwned.length) {
    meta.rankOwned = cln;
    markDirty(player.id);
  }
  return meta.rankOwned;
};

export const bestRankOf = (player: Player): RankDef | undefined => {
  let best: RankDef | undefined;
  for (const id of ownedOf(player)) {
    const row = byId.get(id);
    if (row && (best === undefined || row.order > best.order)) best = row;
  }
  const meta = metaOf(player);
  const want = best?.id ?? "";
  if (meta.rank !== want) {
    meta.rank = want;
    meta.rankAt = best ? Date.now() : 0;
    markDirty(player.id);
  }
  return best;
};

export const activeRankTag = (player: Player): string => {
  if (!getTunables().ranksEnabled) return "";
  return bestRankOf(player)?.tag ?? "";
};

export const syncRankTags = (): number => {
  const players = world.getAllPlayers();
  let changed = 0;
  for (const player of players) {
    const meta = metaOf(player);
    const want = activeRankTag(player);
    if (meta.rankTag === want) continue;
    meta.rankTag = want;
    markDirty(player.id);
    applyIdentity(player);
    changed += 1;
  }
  return changed;
};

export const srtf = (player: Player): void => {
  const meta = metaOf(player);
  const want = activeRankTag(player);
  if (meta.rankTag === want) return;
  meta.rankTag = want;
  markDirty(player.id);
  applyIdentity(player);
};

export interface rgr {
  ok: boolean;
  key: string;
  params?: Record<string, string | number>;
    rank?: RankDef;
    refund?: number;
}

export const grantRank = (player: Player, id: string, opts: { actor?: string; paid?: number } = {}): rgr => {
  const def = byId.get(id);
  if (!def) return { ok: false, key: "rank.err.unknown", params: { id } };
  const meta = metaOf(player);
  const owned = ownedOf(player);
  const paid = Math.max(0, Math.floor(opts.paid ?? 0));
  if (owned.includes(def.id)) {
    const refund = cmpn(paid);
    compensated += 1;
    if (refund > 0) refundBurn(player, refund, `дубликат ранга ${def.id}`);
    meta.updatedAt = Date.now();
    markDirty(player.id);
    audit("ranks", "duplicate", player.name, `${def.id} → компенсация ${refund} ₡`);
    return { ok: true, key: refund > 0 ? "rank.dup.refund" : "rank.dup", params: { label: def.label, refund }, rank: def, refund };
  }
  const best = bestRankOf(player);
  owned.push(def.id);
  meta.updatedAt = Date.now();
  markDirty(player.id);
  issued[def.id] = (issued[def.id] ?? 0) + 1;
  audit("ranks", "grant", opts.actor && opts.actor.length > 0 ? opts.actor : player.name, `${def.id} через ${paid > 0 ? `кейс (${paid} ₡)` : "выдачу"}`);
  const before = best?.order ?? 0;
  srtf(player);
  if (def.order > before) {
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
    const refund = cmpn(paid);
  compensated += 1;
  if (refund > 0) refundBurn(player, refund, `ранг ниже текущего ${def.id}`);
  return {
    ok: true,
    key: refund > 0 ? "rank.below.refund" : "rank.below",
    params: { label: def.label, refund, best: best?.label ?? "" },
    rank: def,
    refund,
  };
};

const cmpn = (paid: number): number => Math.round((paid * RANK_CASE.duplicateRefundPercent) / 100);

export const rnkd = (): { def: RankDef; percent: number }[] => {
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
  const pulls = Math.max(1, Math.min(Math.floor(count), RANK_CASE.maxRollsPerCall));
  const price = RANK_CASE.priceCoins * pulls;
  const burned = burn(player, price, `${RANK_CASE.id} x${pulls}`);
  if (!burned.ok) return { ok: false, key: burned.key, params: burned.params, paid: 0 };
  const lines: string[] = [];
  let refunded = 0;
  for (let index = 0; index < pulls; index += 1) {
    const entry = pr3();
    if (!entry) continue;
    const result = grantRank(player, entry.id, { actor: player.name, paid: RANK_CASE.priceCoins });
    if (result.refund) refunded += result.refund;
    lines.push(
      result.rank
        ? `${colo(result.rank)}${result.rank.label}§r${result.refund ? ` — ${t(player, "rank.refund.tag", { refund: result.refund })}` : ""}`
        : `§7${t(player, result.key, result.params)}`,
    );
  }
  metaOf(player).updatedAt = Date.now();
  markDirty(player.id);
  return {
    ok: true,
    key: "rank.rolled",
    params: { count: pulls, paid: price, refunded },
    lines,
    paid: price,
  };
};

const pr3 = (): RankDef | undefined => {
  const pool = RANKS.filter((row) => row.weight > 0);
  const total = pool.reduce((sum, row) => sum + Math.max(0, row.weight), 0);
  if (total <= 0) return undefined;
  let tckt = Math.random() * total;
  for (const row of pool) {
    tckt -= Math.max(0, row.weight);
    if (tckt > 0) continue;
    return row;
  }
  return pool[pool.length - 1];
};

const colo = (def: RankDef): string =>
  def.rarity === "legendary" ? "§6" : def.rarity === "epic" ? "§5" : def.rarity === "rare" ? "§b" : "§f";

export const rnkl = (player: Player): string[] => {
  const owned = metaOf(player).rankOwned;
  const best = bestRankOf(player);
  const lines: string[] = [];
  for (const row of [...RANKS].sort((left, righ) => righ.order - left.order)) {
    const mine = owned.includes(row.id);
    const mark = best?.id === row.id ? "§a★" : mine ? "§a✓" : row.weight === 0 ? "§7•" : "§8·";
    lines.push(`${mark} ${colo(row)}${row.label}§r ${mine ? t(player, "rank.owned") : row.weight === 0 ? t(player, "rank.unroll") : `${t(player, "rank.odds")}: ${odds(row.weight)}%`}`);
  }
  if (best) {
    lines.push("");
    lines.push(t(player, "rank.since", { time: frmt(Date.now() - metaOf(player).rankAt) }));
  }
  return lines;
};

const odds = (weight: number): string => {
  const total = RANKS.reduce((sum, row) => sum + Math.max(0, row.weight), 0);
  return total <= 0 ? "0" : ((weight / total) * 100).toFixed(2).replace(/\.?0+$/, "");
};

export const rol = (player: Player): string[] => {
  const rows = rnkd();
  if (rows.length === 0) return [t(player, "rank.off")];
  return [t(player, "rank.case.price", { price: RANK_CASE.priceCoins }), ...rows.map((row) => `${colo(row.def)}${row.def.label}§r — ${row.percent.toFixed(2)}%`)];
};

export const rankLeaders = (limit: number): { name: string; label: string; order: number }[] => {
  const rows: { name: string; label: string; order: number }[] = [];
  for (const player of world.getAllPlayers()) {
    const best = bestRankOf(player);
    if (!best) continue;
    rows.push({ name: player.name, label: best.label, order: best.order });
  }
  rows.sort((left, righ) => righ.order - left.order || left.name.localeCompare(righ.name));
  return rows.slice(0, Math.max(0, limit));
};

export const rankTopLines = (player: Player): string[] => {
  const leaders = rankLeaders(3);
  if (leaders.length === 0) return [`§7${t(player, "rank.top.empty")}`];
  return [`§d${t(player, "rank.top.title")}`, ...leaders.map((row, index) => `§f${index + 1}. §d${row.label}§r — ${row.name}`)];
};

export const rs2 = (player: Player): string[] => {
  const meta = metaOf(player);
  const best = bestRankOf(player);
  return [
    t(player, "rank.status.line", { rank: best ? best.label : t(player, "rank.none"), owned: meta.rankOwned.length, total: RANKS.length }),
    t(player, "rank.case.price", { price: RANK_CASE.priceCoins }),
    `${t(player, "rank.duplicate.refund")}: ${RANK_CASE.duplicateRefundPercent}%`,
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

export const rs3 = (): { issued: number; compensated: number } => ({
  issued: Object.values(issued).reduce((sum, count) => sum + count, 0),
  compensated,
});

export const ral = (player: Player): string => {
  const stats = rs3();
  return t(player, "admin.world.ranks.line", {
    state: getTunables().ranksEnabled ? t(player, "admin.world.on") : t(player, "admin.world.off"),
    issued: stats.issued,
    compensated: stats.compensated,
  });
};

export const rankProbe = (player: Player): { best: string; owned: number; tag: string } => {
  const best = bestRankOf(player);
  return { best: best?.id ?? "", owned: metaOf(player).rankOwned.length, tag: metaOf(player).rankTag };
};
