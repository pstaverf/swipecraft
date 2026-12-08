import { Player, Vector3, world } from "@minecraft/server";
import { t } from "../../kernel/i18n";
import { log } from "../../kernel/logger";
import { d3, rpir } from "../../kernel/util";
import { br3 } from "../../world/border";
import { anno2, gl3, md4, ma, nd2, pir, sa2, sd5, ta } from "../api";
import { qpbi } from "../pending";
import { even } from "../config";
import type { ae2, eh, fr2 } from "../types";

const conf3 = even.koth;

const co4 = (active: ae2): Vector3 => ({
  x: nd2(active, "x"),
  y: nd2(active, "y"),
  z: nd2(active, "z"),
});

const rw2 = (active: ae2, player: Player, share: number, reason: string): void => {
  if (!gl3(active, player, conf3.loot, reason)) return;
  ta("ev.koth.won", { player: player.name });
  sa2("random.levelup", 1);
  anno2("ev.koth.wonAnnounce", { player: player.name, progress: Math.round(share * 100) });
};

export const ke: eh = {
  id: "koth",
  minPlayers: conf3.minPlayers,
  defaultDurationMs: conf3.durationMs,

  start(active: ae2): void {
    const border = Math.max(conf3.minRadius + 60, br3() - 100);
    const maxRadius = Math.min(conf3.maxRadius, border);
    const poin = rpir(conf3.minRadius, Math.max(conf3.minRadius + 20, maxRadius));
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
    active.data.radius = conf3.radius;
    active.data.progress = 0;
    active.data.holder = "";
    active.data.timeInside = {};
    active.data.contested = false;

        ta("ev.koth.title", { seconds: conf3.requiredSeconds }, "ev.koth.subtitle");
    sa2("random.orb", 0.9);
    anno2("ev.koth.coords", { x: poin.x, y, z: poin.z, r: conf3.radius, seconds: conf3.requiredSeconds });
  },

  tick(active: ae2, now: number): void {
    const cent2 = co4(active);
    const radius = nd2(active, "radius", conf3.radius);
    const insi = pir(cent2, radius, "minecraft:overworld");
    const progress = nd2(active, "progress");
    const timeInside = md4<number>(active, "timeInside");

    for (const player of insi) {
      timeInside[player.id] = (timeInside[player.id] ?? 0) + 1;
    }

    if (insi.length === 1) {
      const player = insi[0];
      active.data.holder = player.id;
      active.data.holderName = player.name;
      active.data.contested = false;
      const next = Math.min(1, progress + 1 / conf3.requiredSeconds);
      active.data.progress = next;
      try {
        player.onScreenDisplay.setActionBar(
          t(player, "ev.koth.progress", { percent: Math.round(next * 100), radius: Math.round(radius) }),
        );
      } catch {
        log.error("events:koth", "actionbar");
      }
      if (next >= 1) {
        const is2 = timeInside[player.id] ?? 0;
        if (is2 >= conf3.minInsideSeconds) {
          rw2(active, player, next, "hold");
        } else {
          anno2("ev.koth.tooFast", { player: player.name });
          active.data.progress = 0;
        }
        return;
      }
    } else if (insi.length > 1) {
      active.data.contested = true;
      for (const player of insi) {
        try {
          player.onScreenDisplay.setActionBar(t(player, "ev.koth.contested", { count: insi.length }));
        } catch {
          continue;
        }
      }
    } else {
      active.data.contested = false;
      active.data.holder = "";
      active.data.progress = Math.max(0, progress - conf3.decayPerSecond / conf3.requiredSeconds);
    }

    if (now % 5000 < 1000 && insi.length === 0) {
      const rema = active.endsAt - now;
      if (rema > 0) anno2("ev.koth.idle", { minutes: Math.ceil(rema / 60_000) });
    }
  },

  finish(active: ae2, reason: fr2): void {
    const hi2 = sd5(active, "holder");
    const progress = nd2(active, "progress");
    if (reason === "recover" && hi2 && progress >= 0.5) {
      const holder = world.getAllPlayers().find((player) => player.id === hi2);
      const percent = Math.round(progress * 100);
      if (holder) {
        if (!ma(active, holder.id)) {
          anno2("ev.koth.recover", { player: holder.name, percent });
          gl3(active, holder, conf3.loot, "recover");
        }
      } else if (!ma(active, hi2)) {
        qpbi(hi2, sd5(active, "holderName") || hi2, "koth", `recover ${percent}%`);
      }
    }
    if (reason === "manual") anno2("ev.koth.cancelled", {});
  },
};
