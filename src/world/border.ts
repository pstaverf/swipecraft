import { Player, Vector3, world } from "@minecraft/server";
import { conf3, sk2 } from "../config";
import { t } from "../kernel/i18n";
import { log } from "../kernel/logger";
import { lwj, swj } from "../kernel/store";
import { rt2 } from "../kernel/ticker";
import { clam2, d2 } from "../kernel/util";
import { gg } from "../security/anticheat";
import { audit } from "../security/audit";
import { rp2 } from "./blocks";
import type { bs2 } from "../types/domain";
import { ssa } from "./season";

const wm2 = 7 * 24 * 60 * 60 * 1000;

let state: bs2 = {
  radius: conf3.border.startRadius,
  updatedAt: 0,
  week: 0,
};

const warn2 = new Map<string, number>();
const pw = new Map<string, number>();

export const br3 = (): number => state.radius;

export const bi3 = (): bs2 => state;

const cw = (): number => {
  const elap = Math.max(0, Date.now() - ssa());
  return Math.floor(elap / wm2);
};

const cr2 = (week: number): number =>
  clam2(conf3.border.startRadius - week * conf3.border.weeklyShrink, conf3.border.minRadius, conf3.border.startRadius);

const pers = (): void => {
  try {
    swj(sk2.border, state);
  } catch (error) {
    log.error("border", `не удалось сохранить состояние: ${String(error)}`);
  }
};

const pi3 = (player: Player): void => {
  const cent2 = { x: 0, z: 0 };
  const location = player.location;
  const dx = location.x - cent2.x;
  const dz = location.z - cent2.z;
  const length = Math.hypot(dx, dz) || 1;
  const target: Vector3 = {
    x: cent2.x + (dx / length) * (state.radius - 12),
    y: location.y,
    z: cent2.z + (dz / length) * (state.radius - 12),
  };
  try {
    player.teleport(target, { dimension: player.dimension });
    gg(player.id, 2500);
    player.sendMessage(t(player, "border.push"));
  } catch {
    return;
  }
};

export const iob = (location: Vector3): boolean => d2(location, { x: 0, y: 0, z: 0 }) > state.radius;

let init = false;

export const ib2 = (): void => {
  if (init) return;
  init = true;

  const stor = lwj<bs2 | undefined>(sk2.border, undefined);
  if (stor) {
    state = stor;
  } else {
    state = { radius: conf3.border.startRadius, updatedAt: Date.now(), week: cw() };
    pers();
  }

  world.afterEvents.playerPlaceBlock.subscribe((event) => {
    if (!iob(event.block.location)) return;
    rp2(event.player, event.block);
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

  rt2("border-watch", conf3.border.checkEveryTicks, 6, () => {
    const week = cw();
    if (week !== state.week) {
      state.week = week;
      state.radius = cr2(week);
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
    const divi = Math.max(1, conf3.border.sampleDivisor);
    const start = (Date.now() / 1000) % divi;
    const index = Math.floor(start) % divi;
    for (let offs = index; offs < players.length; offs += divi) {
      const player = players[offs];
      const distance = d2(player.location, { x: 0, y: 0, z: 0 });
      if (distance > state.radius) {
        pi3(player);
        continue;
      }
      const rema = state.radius - distance;
      if (rema < conf3.border.warnDistance) {
        const now = Date.now();
        const last = warn2.get(player.id) ?? 0;
        if (now - last > 15_000) {
          warn2.set(player.id, now);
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
