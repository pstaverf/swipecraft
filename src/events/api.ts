import { Player, Vector3, world } from "@minecraft/server";
import { t } from "../kernel/i18n";
import { log } from "../kernel/logger";
import { d3 } from "../kernel/util";
import { eps, gp2 } from "../meta/profiles";
import { audit } from "../security/audit";
import { re } from "../meta/progress";
import { es } from "./config";
import { gs, rt5 } from "./loot";
import type { ae2, lt2 } from "./types";

export const anno2 = (key: string, params?: Record<string, string | number>): void => {
  for (const player of world.getAllPlayers()) {
    try {
      player.sendMessage(t(player, key, params));
    } catch {
      continue;
    }
  }
};

export const at2 = (player: Player, key: string, params?: Record<string, string | number>): void => {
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

export const sa2 = (si7: string, pitch = 1): void => {
  for (const player of world.getAllPlayers()) {
    try {
      player.playSound(si7, { pitch });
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
  const prof = gp2(player);
  if (prof.banned) return false;
  if (Date.now() - prof.joinedAt < es.minAccountAgeMs) return false;
  return eps(player) >= es.minPlaySecondsForRewards;
};

export const ma = (active: ae2, playerId: string): boolean => {
  const map = (active.data.awarded as Record<string, boolean> | undefined) ?? {};
  if (map[playerId]) return true;
  map[playerId] = true;
  active.data.awarded = map;
  return false;
};

export const gl3 = (
  active: ae2,
  player: Player,
  tabl2: lt2,
  reason: string,
): boolean => {
  if (ma(active, player.id)) return false;
  if (!efr(player)) {
    at2(player, "ev.reward.ineligible", { minutes: Math.floor(es.minPlaySecondsForRewards / 60) });
    audit("events", "reward-denied", player.name, `${active.id}: ${reason}, мало времени в мире`);
    return false;
  }
  const stacks = rt5(tabl2);
  gs(player, stacks);
  re(player);
  audit("events", "reward", player.name, `${active.id}: ${reason}, ${stacks.length} предметов`);
  return true;
};

export const pir = (cent2: Vector3, radius: number, dimensionId: string): Player[] =>
  world
    .getAllPlayers()
    .filter((player) => {
      if (player.dimension.id !== dimensionId) return false;
      return d3(player.location, cent2) <= radius;
    });

export const pr5 = <T>(items: readonly T[]): T => items[Math.floor(Math.random() * items.length)];

export const rp4 = (): Player | undefined => {
  const players = world.getAllPlayers();
  if (players.length === 0) return undefined;
  return players[Math.floor(Math.random() * players.length)];
};

export const nd2 = (active: ae2, key: string, fall = 0): number => {
  const value = active.data[key];
  return typeof value === "number" ? value : fall;
};

export const sd5 = (active: ae2, key: string): string => {
  const value = active.data[key];
  return typeof value === "string" ? value : "";
};

export const md4 = <T>(active: ae2, key: string): Record<string, T> => {
  const value = active.data[key];
  if (value && typeof value === "object") return value as Record<string, T>;
  const crea: Record<string, T> = {};
  active.data[key] = crea;
  return crea;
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
