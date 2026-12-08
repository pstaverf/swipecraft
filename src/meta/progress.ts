import { Player, world } from "@minecraft/server";
import { t } from "../kernel/i18n";
import { log } from "../kernel/logger";
import { lwj, saveWorldJson } from "../kernel/store";
import { clmp } from "../kernel/util";
import { audit } from "../security/audit";
import { dai2, lead, mtk, ore, qsts, stre } from "./config";
import { getMeta, markDirty } from "./balances";
import { grantKeys, metaOf, mint } from "./economy";
import type { qk } from "./config";
import "./messages";
import type { tprw } from "../types/domain";

const DAY_MS = 86_400_000;

export interface prog {
  ok: boolean;
  key: string;
  params?: Record<string, string | number>;
}

let top: Record<string, tprw> = {};
let ores: Set<string> = new Set(ore);
let dirty = false;

const dayi = (): number => Math.floor(Date.now() / DAY_MS);

export const loadProgress = (): void => {
  const sto2 = lwj<Record<string, tprw> | undefined>(mtk.top, undefined);
  if (sto2 && typeof sto2 === "object") top = sto2;
  ores = new Set(ore);
};

const pt = (): void => {
  if (!dirty) return;
  saveWorldJson(mtk.top, top);
  dirty = false;
};

const so = (row: tprw): number => row.kills * 3 + row.points + Math.floor(row.coins / 1000);

export const utr = (player: Player): void => {
  const meta = metaOf(player);
  const previous = top[player.id];
  const row: tprw = {
    id: player.id,
    name: player.name,
    kills: meta.pvpKills,
    deaths: meta.pvpDeaths,
    coins: meta.coins,
    points: meta.streakBest,
    streak: meta.streak,
    clan: previous?.clan ?? "",
  };
  top[player.id] = row;
  const entries = Object.values(top);
  if (entries.length > lead.keepRows) {
    const keep = new Set(
      entries
        .slice()
        .sort((left, righ) => so(righ) - so(left))
        .slice(0, lead.keepRows)
        .map((item) => item.id),
    );
    for (const id of Object.keys(top)) {
      if (!keep.has(id)) delete top[id];
    }
  }
  dirty = true;
};

export const sct = (playerId: string, cn2: string): void => {
  const row = top[playerId];
  if (!row) return;
  if (row.clan === cn2) return;
  row.clan = cn2;
  dirty = true;
};

export const rk = (killer: Player, victim: Player): void => {
  const kill = metaOf(killer);
  const vm = getMeta(victim.id, victim.name);
  kill.streak += 1;
  kill.streakAt = Date.now();
  kill.streakBest = Math.max(kill.streakBest, kill.streak);
  kill.quests.pvp = (kill.quests.pvp ?? 0) + 1;
  kill.pvpKills += 1;
  kill.updatedAt = Date.now();
  markDirty(killer.id);
  vm.streak = 0;
  vm.pvpDeaths += 1;
  vm.updatedAt = Date.now();
  markDirty(victim.id);
  const rewa = stre.find((row) => row.kills === kill.streak);
  if (rewa) {
    mint(killer, rewa.coins, `streak ${rewa.kills}`);
    if ("keys" in rewa && rewa.keys) grantKeys(killer, rewa.keys, `streak ${rewa.kills}`);
    try {
      killer.sendMessage(
        t(killer, "streak.award", {
          kills: rewa.kills,
          coins: rewa.coins,
          keys: "keys" in rewa && rewa.keys ? t(killer, "daily.keys", { keys: rewa.keys }) : "",
        }),
      );
      for (const player of world.getAllPlayers()) {
        if (player.id === killer.id) continue;
        try {
          player.sendMessage(t(player, "streak.broadcast", { player: killer.name, kills: rewa.kills }));
        } catch {
          continue;
        }
      }
    } catch (error) {
      log.debug("meta", `streak msg: ${String(error)}`);
    }
    audit("meta", "streak", killer.name, `${rewa.kills} убийств подряд`);
  }
  utr(killer);
};

export const reco = (player: Player): void => {
  const meta = metaOf(player);
  if (meta.streak > 0) {
    meta.streak = 0;
    markDirty(player.id);
  }
  utr(player);
};

export const isor = (typeId: string): boolean => ores.has(typeId);

export const bq = (player: Player, kind: qk, amount: number): void => {
  const meta = metaOf(player);
  let ann2 = 0;
  for (const qst of qsts) {
    if (qst.kind !== kind) continue;
    if (meta.claimedQuests[qst.id] !== undefined) continue;
    const before = meta.quests[qst.id] ?? 0;
    if (before >= qst.target) continue;
    const after = Math.min(qst.target, before + amount);
    if (after === before) continue;
    meta.quests[qst.id] = after;
    meta.updatedAt = Date.now();
    markDirty(player.id);
    if (before < qst.target && after >= qst.target) ann2 += 1;
  }
  if (ann2 > 0) {
    try {
      player.sendMessage(t(player, "quest.done.short"));
    } catch {
      return;
    }
  }
};

export const ro2 = (player: Player, typeId: string, amount: number): void => {
  if (!isor(typeId)) return;
  bq(player, "mine", amount);
};

export const rmk = (player: Player): void => {
  bq(player, "mob", 1);
};

export const rcrd = (player: Player): void => {
  bq(player, "trade", 1);
};

export const re = (player: Player): void => {
  bq(player, "event", 1);
};

export const dail = (player: Player): { ready: boolean; index: number; streak: number } => {
  const meta = metaOf(player);
  const day = dayi();
  const gap = day - meta.dailyDay;
  const ni = meta.dailyDay === 0 ? 0 : gap <= 1 ? (meta.dailyStreak + 1) % dai2.rewards.length : 0;
  return { ready: gap >= 1 || meta.dailyDay === 0, index: ni, streak: meta.dailyStreak };
};

export const clai = (player: Player): prog => {
  const meta = metaOf(player);
  const day = dayi();
  if (meta.dailyDay === day) {
    return { ok: false, key: "daily.already", params: { hoursLeft: Math.max(0, 24 - new Date().getHours()) } };
  }
  const gap = meta.dailyDay === 0 ? 1 : day - meta.dailyDay;
  const streak = gap <= 1 ? meta.dailyStreak + 1 : 0;
  const index = streak % dai2.rewards.length;
  const rewa = dai2.rewards[index];
  const bonus = Math.min(streak, dai2.streakMax) * dai2.streakBonus;
  const total = rewa.coins + bonus;
  const result = mint(player, total, `daily ${index + 1}`);
  if (!result.ok) return { ok: false, key: result.key, params: result.params };
  if (rewa.keys > 0) grantKeys(player, rewa.keys, "daily keys");
  meta.dailyDay = day;
  meta.dailyStreak = streak;
  meta.updatedAt = Date.now();
  markDirty(player.id);
  audit("meta", "daily", player.name, `день ${streak + 1}: ${total}${rewa.keys > 0 ? ` +${rewa.keys} ключей` : ""}`);
  return {
    ok: true,
    key: "daily.claimed",
    params: { day: streak + 1, coins: total, bonus, keysText: rewa.keys > 0 ? t(player, "daily.keys", { keys: rewa.keys }) : "" },
  };
};

export const ques = (player: Player): string[] => {
  const meta = metaOf(player);
  const lines: string[] = [];
  for (const qst of qsts) {
    const progress = clmp(meta.quests[qst.id] ?? 0, 0, qst.target);
    const clmd = meta.claimedQuests[qst.id] !== undefined;
    lines.push(
      t(player, "quest.line", {
        mark: clmd ? "✓" : progress >= qst.target ? "→" : "•",
        label: qst.label,
        progress,
        target: qst.target,
        coins: qst.coins,
        keys: qst.keys > 0 ? `+${qst.keys}` : "",
      }),
    );
  }
  return lines;
};

export const clmq = (player: Player, qstd: string): prog => {
  const qst = qsts.find((row) => row.id === qstd);
  if (!qst) return { ok: false, key: "quest.unknown" };
  const meta = metaOf(player);
  if (meta.claimedQuests[qst.id] !== undefined) return { ok: false, key: "quest.claimed" };
  if ((meta.quests[qst.id] ?? 0) < qst.target) {
    return { ok: false, key: "quest.progress", params: { have: meta.quests[qst.id] ?? 0, need: qst.target } };
  }
  const result = mint(player, qst.coins, `quest ${qst.id}`);
  if (!result.ok) return { ok: false, key: result.key, params: result.params };
  if (qst.keys > 0) grantKeys(player, qst.keys, `quest ${qst.id}`);
  meta.claimedQuests[qst.id] = Date.now();
  meta.updatedAt = Date.now();
  markDirty(player.id);
  audit("meta", "quest", player.name, `${qst.id}: ${qst.coins}${qst.keys > 0 ? ` +${qst.keys}` : ""}`);
  return {
    ok: true,
    key: "quest.done",
    params: { label: qst.label, coins: qst.coins, keysText: qst.keys > 0 ? t(player, "daily.keys", { keys: qst.keys }) : "" },
  };
};

export const sd = (): void => {
  const now = Date.now();
  let changed = false;
  for (const player of world.getAllPlayers()) {
    const meta = metaOf(player);
    if (meta.streak <= 0) continue;
    if (now - meta.streakAt < 30 * 60 * 1000) continue;
    meta.streak = 0;
    meta.updatedAt = now;
    markDirty(player.id);
    utr(player);
    changed = true;
  }
  if (changed) pt();
};

export const ll = (player: Player, kind: "kills" | "coins" | "points"): string[] => {
  const rows = Object.values(top);
  for (const online of world.getAllPlayers()) {
    const meta = metaOf(online);
    const exis = rows.find((row) => row.id === online.id);
    if (exis) {
      exis.coins = meta.coins;
      exis.name = online.name;
    } else {
      rows.push({ id: online.id, name: online.name, kills: meta.pvpKills, deaths: meta.pvpDeaths, coins: meta.coins, points: meta.streakBest, streak: meta.streak, clan: "" });
    }
  }
  const srtd = rows
    .slice()
    .filter((row) => (kind === "coins" ? row.coins > 0 : true))
    .sort((left, righ) => (kind === "coins" ? righ.coins - left.coins : kind === "points" ? righ.points - left.points : righ.kills - left.kills))
    .slice(0, lead.rows);
  if (srtd.length === 0) return ["пусто"];
  const self = player ? player.id : "";
  return srtd.map((row, posi) => {
    const value = kind === "coins" ? row.coins : kind === "points" ? row.points : row.kills;
    const clan = row.clan.length > 0 ? ` [${row.clan}]` : "";
    return `${posi + 1}. ${row.name === self ? "§e" : "§f"}${row.name}${clan}: ${value}${row.name === self ? " §7(ты)" : ""}`;
  });
};

export const ps = (player: Player): string[] => {
  const meta = metaOf(player);
  const state = dail(player);
  const lines = [
    t(player, "prog.summary", { pulls: meta.casePulls, streak: meta.streak, best: meta.streakBest, kills: meta.pvpKills }),
    t(player, "daily.line", {
      state: t(player, state.ready ? "daily.ready" : "daily.done"),
      streak: meta.dailyStreak,
      bonus: Math.min(state.streak, dai2.streakMax) * dai2.streakBonus,
    }),
  ];
  lines.push(...ques(player));
  return lines;
};

export const flus = (): void => {
  for (const player of world.getAllPlayers()) utr(player);
  pt();
};
