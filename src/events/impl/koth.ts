import { Player, Vector3, world } from "@minecraft/server";
import { t } from "../../kernel/i18n";
import { log } from "../../kernel/logger";
import { dstn, rpir } from "../../kernel/util";
import { bord } from "../../world/border";
import { ann3, gran, mapd, ma, numd, pir, soun, sd2, ta } from "../api";
import { qpbi } from "../pending";
import { EVENTS } from "../config";
import type { acti, eh, fini } from "../types";

const CONFIG = EVENTS.koth;

const co2 = (active: acti): Vector3 => ({
  x: numd(active, "x"),
  y: numd(active, "y"),
  z: numd(active, "z"),
});

const rw = (active: acti, player: Player, share: number, reason: string): void => {
  if (!gran(active, player, CONFIG.loot, reason)) return;
  ta("ev.koth.won", { player: player.name });
  soun("random.levelup", 1);
  ann3("ev.koth.wonAnnounce", { player: player.name, progress: Math.round(share * 100) });
};

export const ke: eh = {
  id: "koth",
  minPlayers: CONFIG.minPlayers,
  defaultDurationMs: CONFIG.durationMs,

  start(active: acti): void {
    const border = Math.max(CONFIG.minRadius + 60, bord() - 100);
    const maxRadius = Math.min(CONFIG.maxRadius, border);
    const poin = rpir(CONFIG.minRadius, Math.max(CONFIG.minRadius + 20, maxRadius));
    let y = 80;
    try {
      const top = world.getDimension("overworld").getTopmostBlock({ x: poin.x, z: poin.z });
      if (top) y = Math.floor(top.location.y) + 1;
    } catch {
      y = 80;
    }
    active.data.x = poin.x;
    active.data.y = y;
    active.data.z = poin.z;
    active.data.radius = CONFIG.radius;
    active.data.progress = 0;
    active.data.holder = "";
    active.data.timeInside = {};
    active.data.contested = false;

        ta("ev.koth.title", { seconds: CONFIG.requiredSeconds }, "ev.koth.subtitle");
    soun("random.orb", 0.9);
    ann3("ev.koth.coords", { x: poin.x, y, z: poin.z, r: CONFIG.radius, seconds: CONFIG.requiredSeconds });
  },

  tick(active: acti, now: number): void {
    const center = co2(active);
    const radius = numd(active, "radius", CONFIG.radius);
    const nsd = pir(center, radius, "minecraft:overworld");
    const progress = numd(active, "progress");
    const timeInside = mapd<number>(active, "timeInside");

    for (const player of nsd) {
      timeInside[player.id] = (timeInside[player.id] ?? 0) + 1;
    }

    if (nsd.length === 1) {
      const player = nsd[0];
      active.data.holder = player.id;
      active.data.holderName = player.name;
      active.data.contested = false;
      const next = Math.min(1, progress + 1 / CONFIG.requiredSeconds);
      active.data.progress = next;
      try {
        player.onScreenDisplay.setActionBar(
          t(player, "ev.koth.progress", { percent: Math.round(next * 100), radius: Math.round(radius) }),
        );
      } catch {
        log.error("events:koth", "actionbar");
      }
      if (next >= 1) {
        const insi = timeInside[player.id] ?? 0;
        if (insi >= CONFIG.minInsideSeconds) {
          rw(active, player, next, "hold");
        } else {
          ann3("ev.koth.tooFast", { player: player.name });
          active.data.progress = 0;
        }
        return;
      }
    } else if (nsd.length > 1) {
      active.data.contested = true;
      for (const player of nsd) {
        try {
          player.onScreenDisplay.setActionBar(t(player, "ev.koth.contested", { count: nsd.length }));
        } catch {
          continue;
        }
      }
    } else {
      active.data.contested = false;
      active.data.holder = "";
      active.data.progress = Math.max(0, progress - CONFIG.decayPerSecond / CONFIG.requiredSeconds);
    }

    if (now % 5000 < 1000 && nsd.length === 0) {
      const rema = active.endsAt - now;
      if (rema > 0) ann3("ev.koth.idle", { minutes: Math.ceil(rema / 60_000) });
    }
  },

  finish(active: acti, reason: fini): void {
    const hold = sd2(active, "holder");
    const progress = numd(active, "progress");
    if (reason === "recover" && hold && progress >= 0.5) {
      const holder = world.getAllPlayers().find((player) => player.id === hold);
      const percent = Math.round(progress * 100);
      if (holder) {
        if (!ma(active, holder.id)) {
          ann3("ev.koth.recover", { player: holder.name, percent });
          gran(active, holder, CONFIG.loot, "recover");
        }
      } else if (!ma(active, hold)) {
        qpbi(hold, sd2(active, "holderName") || hold, "koth", `recover ${percent}%`);
      }
    }
    if (reason === "manual") ann3("ev.koth.cancelled", {});
  },
};
