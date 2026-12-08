import { Player, world } from "@minecraft/server";
import { t } from "../kernel/i18n";
import { log } from "../kernel/logger";
import { lwj, swj } from "../kernel/store";
import { clam2 } from "../kernel/util";
import { audit } from "../security/audit";
import { dail, lead, mk2, ob3, ques, stre } from "./config";
import { gm2, md3 } from "./balances";
import { gk, metaOf, mint } from "./economy";
import type { qk } from "./config";
import "./messages";
import type { tr10 } from "../types/domain";

const dm2 = 86_400_000;

export interface pr2 {
  ok: boolean;
  key: string;
  params?: Record<string, string | number>;
}

let top: Record<string, tr10> = {};
let os7: Set<string> = new Set(ob3);
let dirty = false;

const di4 = (): number => Math.floor(Date.now() / dm2);

export const lp = (): void => {
  const stor = lwj<Record<string, tr10> | undefined>(mk2.top, undefined);
  if (stor && typeof stor === "object") top = stor;
  os7 = new Set(ob3);
};

const pt = (): void => {
  if (!dirty) return;
  swj(mk2.top, top);
  dirty = false;
};

const so = (row: tr10): number => row.kills * 3 + row.points + Math.floor(row.coins / 1000);

export const utr = (player: Player): void => {
  const meta = metaOf(player);
  const prev = top[player.id];
  const row: tr10 = {
    id: player.id,
    name: player.name,
    kills: meta.pvpKills,
    deaths: meta.pvpDeaths,
    coins: meta.coins,
    points: meta.streakBest,
    streak: meta.streak,
    clan: prev?.clan ?? "",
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

export const sct = (playerId: string, cn4: string): void => {
  const row = top[playerId];
  if (!row) return;
  if (row.clan === cn4) return;
  row.clan = cn4;
  dirty = true;
};

export const rk = (killer: Player, victim: Player): void => {
  const km2 = metaOf(killer);
  const vm2 = gm2(victim.id, victim.name);
  km2.streak += 1;
  km2.streakAt = Date.now();
  km2.streakBest = Math.max(km2.streakBest, km2.streak);
  km2.quests.pvp = (km2.quests.pvp ?? 0) + 1;
  km2.pvpKills += 1;
  km2.updatedAt = Date.now();
  md3(killer.id);
  vm2.streak = 0;
  vm2.pvpDeaths += 1;
  vm2.updatedAt = Date.now();
  md3(victim.id);
  const rewa = stre.find((row) => row.kills === km2.streak);
  if (rewa) {
    mint(killer, rewa.coins, `streak ${rewa.kills}`);
    if ("keys" in rewa && rewa.keys) gk(killer, rewa.keys, `streak ${rewa.kills}`);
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

export const rd3 = (player: Player): void => {
  const meta = metaOf(player);
  if (meta.streak > 0) {
    meta.streak = 0;
    md3(player.id);
  }
  utr(player);
};

export const io3 = (typeId: string): boolean => os7.has(typeId);

export const bq = (player: Player, kind: qk, amount: number): void => {
  const meta = metaOf(player);
  let anno = 0;
  for (const ques2 of ques) {
    if (ques2.kind !== kind) continue;
    if (meta.claimedQuests[ques2.id] !== undefined) continue;
    const befo = meta.quests[ques2.id] ?? 0;
    if (befo >= ques2.target) continue;
    const afte = Math.min(ques2.target, befo + amount);
    if (afte === befo) continue;
    meta.quests[ques2.id] = afte;
    meta.updatedAt = Date.now();
    md3(player.id);
    if (befo < ques2.target && afte >= ques2.target) anno += 1;
  }
  if (anno > 0) {
    try {
      player.sendMessage(t(player, "quest.done.short"));
    } catch {
      return;
    }
  }
};

export const ro2 = (player: Player, typeId: string, amount: number): void => {
  if (!io3(typeId)) return;
  bq(player, "mine", amount);
};

export const rmk = (player: Player): void => {
  bq(player, "mob", 1);
};

export const rt3 = (player: Player): void => {
  bq(player, "trade", 1);
};

export const re = (player: Player): void => {
  bq(player, "event", 1);
};

export const ds3 = (player: Player): { ready: boolean; index: number; streak: number } => {
  const meta = metaOf(player);
  const day = di4();
  const gap = day - meta.dailyDay;
  const ni = meta.dailyDay === 0 ? 0 : gap <= 1 ? (meta.dailyStreak + 1) % dail.rewards.length : 0;
  return { ready: gap >= 1 || meta.dailyDay === 0, index: ni, streak: meta.dailyStreak };
};

export const cd5 = (player: Player): pr2 => {
  const meta = metaOf(player);
  const day = di4();
  if (meta.dailyDay === day) {
    return { ok: false, key: "daily.already", params: { hoursLeft: Math.max(0, 24 - new Date().getHours()) } };
  }
  const gap = meta.dailyDay === 0 ? 1 : day - meta.dailyDay;
  const streak = gap <= 1 ? meta.dailyStreak + 1 : 0;
  const index = streak % dail.rewards.length;
  const rewa = dail.rewards[index];
  const bonus = Math.min(streak, dail.streakMax) * dail.streakBonus;
  const total = rewa.coins + bonus;
  const result = mint(player, total, `daily ${index + 1}`);
  if (!result.ok) return { ok: false, key: result.key, params: result.params };
  if (rewa.keys > 0) gk(player, rewa.keys, "daily keys");
  meta.dailyDay = day;
  meta.dailyStreak = streak;
  meta.updatedAt = Date.now();
  md3(player.id);
  audit("meta", "daily", player.name, `день ${streak + 1}: ${total}${rewa.keys > 0 ? ` +${rewa.keys} ключей` : ""}`);
  return {
    ok: true,
    key: "daily.claimed",
    params: { day: streak + 1, coins: total, bonus, keysText: rewa.keys > 0 ? t(player, "daily.keys", { keys: rewa.keys }) : "" },
  };
};

export const ql2 = (player: Player): string[] => {
  const meta = metaOf(player);
  const lines: string[] = [];
  for (const ques2 of ques) {
    const progress = clam2(meta.quests[ques2.id] ?? 0, 0, ques2.target);
    const clai = meta.claimedQuests[ques2.id] !== undefined;
    lines.push(
      t(player, "quest.line", {
        mark: clai ? "✓" : progress >= ques2.target ? "→" : "•",
        label: ques2.label,
        progress,
        target: ques2.target,
        coins: ques2.coins,
        keys: ques2.keys > 0 ? `+${ques2.keys}` : "",
      }),
    );
  }
  return lines;
};

export const cq5 = (player: Player, qi2: string): pr2 => {
  const ques2 = ques.find((row) => row.id === qi2);
  if (!ques2) return { ok: false, key: "quest.unknown" };
  const meta = metaOf(player);
  if (meta.claimedQuests[ques2.id] !== undefined) return { ok: false, key: "quest.claimed" };
  if ((meta.quests[ques2.id] ?? 0) < ques2.target) {
    return { ok: false, key: "quest.progress", params: { have: meta.quests[ques2.id] ?? 0, need: ques2.target } };
  }
  const result = mint(player, ques2.coins, `quest ${ques2.id}`);
  if (!result.ok) return { ok: false, key: result.key, params: result.params };
  if (ques2.keys > 0) gk(player, ques2.keys, `quest ${ques2.id}`);
  meta.claimedQuests[ques2.id] = Date.now();
  meta.updatedAt = Date.now();
  md3(player.id);
  audit("meta", "quest", player.name, `${ques2.id}: ${ques2.coins}${ques2.keys > 0 ? ` +${ques2.keys}` : ""}`);
  return {
    ok: true,
    key: "quest.done",
    params: { label: ques2.label, coins: ques2.coins, keysText: ques2.keys > 0 ? t(player, "daily.keys", { keys: ques2.keys }) : "" },
  };
};

export const sd = (): void => {
  const now = Date.now();
  let chan = false;
  for (const player of world.getAllPlayers()) {
    const meta = metaOf(player);
    if (meta.streak <= 0) continue;
    if (now - meta.streakAt < 30 * 60 * 1000) continue;
    meta.streak = 0;
    meta.updatedAt = now;
    md3(player.id);
    utr(player);
    chan = true;
  }
  if (chan) pt();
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
  const sort2 = rows
    .slice()
    .filter((row) => (kind === "coins" ? row.coins > 0 : true))
    .sort((left, righ) => (kind === "coins" ? righ.coins - left.coins : kind === "points" ? righ.points - left.points : righ.kills - left.kills))
    .slice(0, lead.rows);
  if (sort2.length === 0) return ["пусто"];
  const self = player ? player.id : "";
  return sort2.map((row, posi) => {
    const value = kind === "coins" ? row.coins : kind === "points" ? row.points : row.kills;
    const clan = row.clan.length > 0 ? ` [${row.clan}]` : "";
    return `${posi + 1}. ${row.name === self ? "§e" : "§f"}${row.name}${clan}: ${value}${row.name === self ? " §7(ты)" : ""}`;
  });
};

export const ps = (player: Player): string[] => {
  const meta = metaOf(player);
  const state = ds3(player);
  const lines = [
    t(player, "prog.summary", { pulls: meta.casePulls, streak: meta.streak, best: meta.streakBest, kills: meta.pvpKills }),
    t(player, "daily.line", {
      state: t(player, state.ready ? "daily.ready" : "daily.done"),
      streak: meta.dailyStreak,
      bonus: Math.min(state.streak, dail.streakMax) * dail.streakBonus,
    }),
  ];
  lines.push(...ql2(player));
  return lines;
};

export const fp2 = (): void => {
  for (const player of world.getAllPlayers()) utr(player);
  pt();
};
