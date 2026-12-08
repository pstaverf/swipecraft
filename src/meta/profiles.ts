import { Player, world } from "@minecraft/server";
import { CONFIG, STORE_KEYS } from "../config";
import { setl } from "../kernel/i18n";
import { log } from "../kernel/logger";
import { lpj, spj } from "../kernel/store";
import { DAY_MS, dayi, ismo } from "../kernel/util";
import type { pro3 } from "../types/domain";

const cch = new Map<string, pro3>();
const sess = new Map<string, number>();

const crea = (player: Player): pro3 => ({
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
  mobile: ismo(player),
  playToday: 0,
  playDay: dayi(),
});

export const getp = (player: Player): pro3 => {
  const cchd = cch.get(player.id);
  if (cchd) return cchd;
  const sto2 = lpj<pro3 | undefined>(player, `${STORE_KEYS.profilePrefix}${player.id}`, undefined);
  const pro2 = sto2 ? { ...crea(player), ...sto2 } : crea(player);
  pro2.name = player.name;
  pro2.mobile = ismo(player);
  cch.set(player.id, pro2);
  sess.set(player.id, Date.now());
  setl(player.id, pro2.lang);
  return pro2;
};

export const lss = (player: Player): number => {
  const started = sess.get(player.id);
  if (!started) return 0;
    return Math.max(0, Math.floor((Date.now() - started) / 1000));
};

const accumulate = (pro2: pro3, from: number, to: number): void => {
  if (to <= from) return;
      if (to - from > 30 * 86_400_000) {
    const day = dayi(to);
    if (pro2.playDay !== day) {
      pro2.playDay = day;
      pro2.playToday = 0;
    }
    pro2.playToday += Math.floor((to - from) / 1000);
    return;
  }
  let cursor = from;
  while (cursor < to) {
    const day = dayi(cursor);
    const daye = (day + 1) * 86_400_000;
    const slice = Math.min(to, daye);
    if (pro2.playDay !== day) {
      pro2.playDay = day;
      pro2.playToday = 0;
    }
    pro2.playToday += Math.floor((slice - cursor) / 1000);
    cursor = slice;
  }
};

export const saveProfile = (player: Player): void => {
  const pro2 = cch.get(player.id);
  if (!pro2) return;
  const now = Date.now();
  const spent = lss(player);
  if (spent > 0) {
    pro2.playSeconds += spent;
            const started = sess.get(player.id) ?? now - spent * 1000;
    accumulate(pro2, started, now);
  }
  sess.set(player.id, Date.now());
  pro2.lastSeen = Date.now();
  spj(player, `${STORE_KEYS.profilePrefix}${player.id}`, pro2);
};

export const fp = (): void => {
  for (const player of world.getAllPlayers()) saveProfile(player);
};

export const forg = (playerId: string): void => {
  cch.delete(playerId);
  sess.delete(playerId);
};

export const playStats = (player: Player): { todaySeconds: number; totalSeconds: number } => {
  const pro2 = getp(player);
  const day = dayi();
  const carr = pro2.playDay === day ? pro2.playToday : 0;
  const live = lss(player);
  const started = sess.get(player.id);
  if (!started) return { todaySeconds: carr, totalSeconds: pro2.playSeconds + live };
      const from = Math.max(started, day * DAY_MS);
  const lt = Math.max(0, Math.floor((Date.now() - from) / 1000));
  return { todaySeconds: carr + lt, totalSeconds: pro2.playSeconds + live };
};

export const acp = (): [string, pro3][] => [...cch.entries()];

export const fpbn = (name: string): pro3 | undefined => {
  const lowe = name.toLowerCase();
  for (const pro2 of cch.values()) {
    if (pro2.name.toLowerCase() === lowe) return pro2;
  }
  return undefined;
};

export const setb = (player: Player, reason: string, until: number): void => {
  const pro2 = getp(player);
  pro2.banned = true;
  pro2.banReason = reason;
  pro2.banUntil = until;
  saveProfile(player);
};

export const clrb = (player: Player): void => {
  const pro2 = getp(player);
  pro2.banned = false;
  pro2.banReason = "";
  pro2.banUntil = 0;
  saveProfile(player);
};

export const ibn = (player: Player): boolean => {
  const pro2 = getp(player);
  if (!pro2.banned) return false;
  if (pro2.banUntil > 0 && pro2.banUntil < Date.now()) {
    pro2.banned = false;
    pro2.banReason = "";
    pro2.banUntil = 0;
    return false;
  }
  return true;
};

export const pfit = CONFIG.profiles.flushTicks;

export const eps = (player: Player): number => {
  const pro2 = getp(player);
  return pro2.playSeconds + lss(player);
};

export const rpt = (register: (name: string, ticks: number, budget: number, fn: () => void) => void): void => {
  register("profiles-flush", CONFIG.profiles.flushTicks, 20, () => {
    fp();
    log.debug("profiles", `сохранено профилей: ${cch.size}`);
  });
};
