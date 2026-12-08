import { Player, Vector3, world } from "@minecraft/server";
import { t } from "../kernel/i18n";
import { log } from "../kernel/logger";
import { dstn } from "../kernel/util";
import { eps, getp } from "../meta/profiles";
import { audit } from "../security/audit";
import { re } from "../meta/progress";
import { EVENT_SCHEDULE } from "./config";
import { gs, rllt } from "./loot";
import type { acti, lttb } from "./types";

export const ann3 = (key: string, params?: Record<string, string | number>): void => {
  for (const player of world.getAllPlayers()) {
    try {
      player.sendMessage(t(player, key, params));
    } catch {
      continue;
    }
  }
};

export const nnnc = (player: Player, key: string, params?: Record<string, string | number>): void => {
  try {
    player.sendMessage(t(player, key, params));
  } catch {
    return;
  }
};

export const ta = (key: string, params?: Record<string, string | number>, sk?: string): void => {
  for (const player of world.getAllPlayers()) {
    try {
      player.onScreenDisplay.setTitle(t(player, key, params), {
        subtitle: sk ? t(player, sk, params) : undefined,
        fadeInDuration: 10,
        stayDuration: 50,
        fadeOutDuration: 15,
      });
    } catch {
      continue;
    }
  }
};

export const tan = (tk: string, nk: string): void => {
  for (const player of world.getAllPlayers()) {
    try {
      player.onScreenDisplay.setTitle(t(player, tk, { name: t(player, nk) }), {
        subtitle: t(player, nk),
        fadeInDuration: 10,
        stayDuration: 60,
        fadeOutDuration: 15,
      });
    } catch {
      continue;
    }
  }
};

export const soun = (sndd: string, pitch = 1): void => {
  for (const player of world.getAllPlayers()) {
    try {
      player.playSound(sndd, { pitch });
    } catch {
      continue;
    }
  }
};

export const aba = (key: string, params?: Record<string, string | number>): void => {
  for (const player of world.getAllPlayers()) {
    try {
      player.onScreenDisplay.setActionBar(t(player, key, params));
    } catch {
      continue;
    }
  }
};

export const efr = (player: Player): boolean => {
  const pro2 = getp(player);
  if (pro2.banned) return false;
  if (Date.now() - pro2.joinedAt < EVENT_SCHEDULE.minAccountAgeMs) return false;
  return eps(player) >= EVENT_SCHEDULE.minPlaySecondsForRewards;
};

export const ma = (active: acti, playerId: string): boolean => {
  const map = (active.data.awarded as Record<string, boolean> | undefined) ?? {};
  if (map[playerId]) return true;
  map[playerId] = true;
  active.data.awarded = map;
  return false;
};

export const gran = (
  active: acti,
  player: Player,
  tbl: lttb,
  reason: string,
): boolean => {
  if (ma(active, player.id)) return false;
  if (!efr(player)) {
    nnnc(player, "ev.reward.ineligible", { minutes: Math.floor(EVENT_SCHEDULE.minPlaySecondsForRewards / 60) });
    audit("events", "reward-denied", player.name, `${active.id}: ${reason}, мало времени в мире`);
    return false;
  }
  const stacks = rllt(tbl);
  gs(player, stacks);
  re(player);
  audit("events", "reward", player.name, `${active.id}: ${reason}, ${stacks.length} предметов`);
  return true;
};

export const pir = (center: Vector3, radius: number, dimensionId: string): Player[] =>
  world
    .getAllPlayers()
    .filter((player) => {
      if (player.dimension.id !== dimensionId) return false;
      return dstn(player.location, center) <= radius;
    });

export const pr2 = <T>(items: readonly T[]): T => items[Math.floor(Math.random() * items.length)];

export const rp2 = (): Player | undefined => {
  const players = world.getAllPlayers();
  if (players.length === 0) return undefined;
  return players[Math.floor(Math.random() * players.length)];
};

export const numd = (active: acti, key: string, fall = 0): number => {
  const value = active.data[key];
  return typeof value === "number" ? value : fall;
};

export const sd2 = (active: acti, key: string): string => {
  const value = active.data[key];
  return typeof value === "string" ? value : "";
};

export const mapd = <T>(active: acti, key: string): Record<string, T> => {
  const value = active.data[key];
  if (value && typeof value === "object") return value as Record<string, T>;
  const crtd: Record<string, T> = {};
  active.data[key] = crtd;
  return crtd;
};

export const safe = (scope: string, fn: () => void): void => {
  try {
    fn();
  } catch (error) {
    log.error(`events:${scope}`, String(error));
  }
};

export const ret = (tag: string): void => {
  for (const player of world.getAllPlayers()) {
    try {
      const entities = player.dimension.getEntities({ tags: [tag] });
      for (const entity of entities) entity.removeTag(tag);
    } catch {
      continue;
    }
  }
};
