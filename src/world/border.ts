import { Player, Vector3, world } from "@minecraft/server";
import { CONFIG, STORE_KEYS } from "../config";
import { t } from "../kernel/i18n";
import { log } from "../kernel/logger";
import { lwj, saveWorldJson } from "../kernel/store";
import { regi } from "../kernel/ticker";
import { clmp, distance2d } from "../kernel/util";
import { grantGrace } from "../security/anticheat";
import { audit } from "../security/audit";
import { revertPlacement } from "./blocks";
import type { brdr } from "../types/domain";
import { ssa } from "./season";

const wm = 7 * 24 * 60 * 60 * 1000;

let state: brdr = {
  radius: CONFIG.border.startRadius,
  updatedAt: 0,
  week: 0,
};

const wrnd = new Map<string, number>();
const pw = new Map<string, number>();

export const bord = (): number => state.radius;

export const bi2 = (): brdr => state;

const cw = (): number => {
  const elapsed = Math.max(0, Date.now() - ssa());
  return Math.floor(elapsed / wm);
};

const comp = (week: number): number =>
  clmp(CONFIG.border.startRadius - week * CONFIG.border.weeklyShrink, CONFIG.border.minRadius, CONFIG.border.startRadius);

const pers = (): void => {
  try {
    saveWorldJson(STORE_KEYS.border, state);
  } catch (error) {
    log.error("border", `не удалось сохранить состояние: ${String(error)}`);
  }
};

const pshn = (player: Player): void => {
  const center = { x: 0, z: 0 };
  const location = player.location;
  const dx = location.x - center.x;
  const dz = location.z - center.z;
  const length = Math.hypot(dx, dz) || 1;
  const target: Vector3 = {
    x: center.x + (dx / length) * (state.radius - 12),
    y: location.y,
    z: center.z + (dz / length) * (state.radius - 12),
  };
  try {
    player.teleport(target, { dimension: player.dimension });
    grantGrace(player.id, 2500);
    player.sendMessage(t(player, "border.push"));
  } catch {
    return;
  }
};

export const iob = (location: Vector3): boolean => distance2d(location, { x: 0, y: 0, z: 0 }) > state.radius;

let init = false;

export const ntbr = (): void => {
  if (init) return;
  init = true;

  const sto2 = lwj<brdr | undefined>(STORE_KEYS.border, undefined);
  if (sto2) {
    state = sto2;
  } else {
    state = { radius: CONFIG.border.startRadius, updatedAt: Date.now(), week: cw() };
    pers();
  }

  world.afterEvents.playerPlaceBlock.subscribe((event) => {
    if (!iob(event.block.location)) return;
    revertPlacement(event.player, event.block);
    const now = Date.now();
    const last = pw.get(event.player.id) ?? 0;
    if (now - last > 10_000) {
      pw.set(event.player.id, now);
      try {
        event.player.onScreenDisplay.setActionBar(t(event.player, "border.blocked"));
      } catch {
        return;
      }
    }
  });

  regi("border-watch", CONFIG.border.checkEveryTicks, 6, () => {
    const week = cw();
    if (week !== state.week) {
      state.week = week;
      state.radius = comp(week);
      state.updatedAt = Date.now();
      pers();
      audit("border", "shrink", "world", `неделя ${week}, радиус ${state.radius}`);
      for (const player of world.getAllPlayers()) {
        try {
          player.sendMessage(t(player, "border.info", { radius: state.radius, week }));
        } catch {
          continue;
        }
      }
    }

    const players = world.getAllPlayers();
    if (players.length === 0) return;
    const divi = Math.max(1, CONFIG.border.sampleDivisor);
    const start = (Date.now() / 1000) % divi;
    const index = Math.floor(start) % divi;
    for (let offs = index; offs < players.length; offs += divi) {
      const player = players[offs];
      const distance = distance2d(player.location, { x: 0, y: 0, z: 0 });
      if (distance > state.radius) {
        pshn(player);
        continue;
      }
      const rema = state.radius - distance;
      if (rema < CONFIG.border.warnDistance) {
        const now = Date.now();
        const last = wrnd.get(player.id) ?? 0;
        if (now - last > 15_000) {
          wrnd.set(player.id, now);
          try {
            player.onScreenDisplay.setActionBar(t(player, "border.warn", { blocks: Math.round(rema) }));
          } catch {
            continue;
          }
        }
      }
    }
  });
};
