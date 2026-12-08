import { Player, world } from "@minecraft/server";
import { conf3, sk2 } from "../config";
import { sl2 } from "../kernel/i18n";
import { log } from "../kernel/logger";
import { lpj, spj } from "../kernel/store";
import { dm2, di4, im2 } from "../kernel/util";
import type { prof2 } from "../types/domain";

const cach2 = new Map<string, prof2>();
const ss5 = new Map<string, number>();

const cp2 = (player: Player): prof2 => ({
  name: player.name,
  lang: "ru",
  kills: 0,
  deaths: 0,
  playSeconds: 0,
  joinedAt: Date.now(),
  lastSeen: Date.now(),
  banned: false,
  banReason: "",
  banUntil: 0,
  acScore: 0,
  flags: {},
  rtpReadyAt: 0,
  mobile: im2(player),
  playToday: 0,
  playDay: di4(),
});

export const gp2 = (player: Player): prof2 => {
  const cach = cach2.get(player.id);
  if (cach) return cach;
  const stor = lpj<prof2 | undefined>(player, `${sk2.profilePrefix}${player.id}`, undefined);
  const prof = stor ? { ...cp2(player), ...stor } : cp2(player);
  prof.name = player.name;
  prof.mobile = im2(player);
  cach2.set(player.id, prof);
  ss5.set(player.id, Date.now());
  sl2(player.id, prof.lang);
  return prof;
};

export const lss = (player: Player): number => {
  const star = ss5.get(player.id);
  if (!star) return 0;
    return Math.max(0, Math.floor((Date.now() - star) / 1000));
};

const accu = (prof: prof2, from: number, to: number): void => {
  if (to <= from) return;
      if (to - from > 30 * 86_400_000) {
    const day = di4(to);
    if (prof.playDay !== day) {
      prof.playDay = day;
      prof.playToday = 0;
    }
    prof.playToday += Math.floor((to - from) / 1000);
    return;
  }
  let cursor = from;
  while (cursor < to) {
    const day = di4(cursor);
    const de3 = (day + 1) * 86_400_000;
    const slice = Math.min(to, de3);
    if (prof.playDay !== day) {
      prof.playDay = day;
      prof.playToday = 0;
    }
    prof.playToday += Math.floor((slice - cursor) / 1000);
    cursor = slice;
  }
};

export const sp = (player: Player): void => {
  const prof = cach2.get(player.id);
  if (!prof) return;
  const now = Date.now();
  const spen2 = lss(player);
  if (spen2 > 0) {
    prof.playSeconds += spen2;
            const star = ss5.get(player.id) ?? now - spen2 * 1000;
    accu(prof, star, now);
  }
  ss5.set(player.id, Date.now());
  prof.lastSeen = Date.now();
  spj(player, `${sk2.profilePrefix}${player.id}`, prof);
};

export const fp = (): void => {
  for (const player of world.getAllPlayers()) sp(player);
};

export const fp3 = (playerId: string): void => {
  cach2.delete(playerId);
  ss5.delete(playerId);
};

export const ps3 = (player: Player): { todaySeconds: number; totalSeconds: number } => {
  const prof = gp2(player);
  const day = di4();
  const carr = prof.playDay === day ? prof.playToday : 0;
  const live = lss(player);
  const star = ss5.get(player.id);
  if (!star) return { todaySeconds: carr, totalSeconds: prof.playSeconds + live };
      const from = Math.max(star, day * dm2);
  const lt = Math.max(0, Math.floor((Date.now() - from) / 1000));
  return { todaySeconds: carr + lt, totalSeconds: prof.playSeconds + live };
};

export const acp = (): [string, prof2][] => [...cach2.entries()];

export const fpbn = (name: string): prof2 | undefined => {
  const lowe = name.toLowerCase();
  for (const prof of cach2.values()) {
    if (prof.name.toLowerCase() === lowe) return prof;
  }
  return undefined;
};

export const sb4 = (player: Player, reason: string, until: number): void => {
  const prof = gp2(player);
  prof.banned = true;
  prof.banReason = reason;
  prof.banUntil = until;
  sp(player);
};

export const cb4 = (player: Player): void => {
  const prof = gp2(player);
  prof.banned = false;
  prof.banReason = "";
  prof.banUntil = 0;
  sp(player);
};

export const ibn = (player: Player): boolean => {
  const prof = gp2(player);
  if (!prof.banned) return false;
  if (prof.banUntil > 0 && prof.banUntil < Date.now()) {
    prof.banned = false;
    prof.banReason = "";
    prof.banUntil = 0;
    return false;
  }
  return true;
};

export const pfit = conf3.profiles.flushTicks;

export const eps = (player: Player): number => {
  const prof = gp2(player);
  return prof.playSeconds + lss(player);
};

export const rpt = (regi: (name: string, ticks: number, budget: number, fn: () => void) => void): void => {
  regi("profiles-flush", conf3.profiles.flushTicks, 20, () => {
    fp();
    log.debug("profiles", `сохранено профилей: ${cach2.size}`);
  });
};
