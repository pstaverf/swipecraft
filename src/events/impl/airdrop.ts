import { BlockPermutation, world } from "@minecraft/server";
import { log } from "../../kernel/logger";
import { d2, rpir } from "../../kernel/util";
import { br3 } from "../../world/border";
import { anno2, nd2, sa2, ta } from "../api";
import { even } from "../config";
import { fc2, rt5 } from "../loot";
import type { ae2, eh, fr2 } from "../types";

const conf3 = even.airdrop;

const fs = (x: number, z: number): number | undefined => {
  try {
    const dimension = world.getDimension("overworld");
    const top = dimension.getTopmostBlock({ x, z });
    if (!top) return undefined;
    return Math.floor(top.location.y) + 1;
  } catch {
    return undefined;
  }
};

const sc3 = (active: ae2): boolean => {
  const x = nd2(active, "x");
  const y = nd2(active, "y");
  const z = nd2(active, "z");
  try {
    const dimension = world.getDimension("overworld");
    const block = dimension.getBlock({ x, y, z });
    if (!block) return false;
    block.setPermutation(BlockPermutation.resolve("minecraft:chest"));
    const container = block.getComponent("minecraft:inventory")?.container;
    if (container) {
      fc2(container, conf3.loot);
    } else {
      for (const stack of rt5(conf3.loot)) {
        dimension.spawnItem(stack, { x: x + 0.5, y: y + 0.5, z: z + 0.5 });
      }
    }
    active.data.spawned = true;
    return true;
  } catch (error) {
    log.error("events:airdrop", `сундук: ${String(error)}`);
    return false;
  }
};

const beam = (active: ae2, progress: number): void => {
  const x = nd2(active, "x");
  const y = nd2(active, "y");
  const z = nd2(active, "z");
  try {
    const dimension = world.getDimension("overworld");
    const height = 40 - Math.floor(40 * progress);
    for (let offs = 0; offs < height; offs += 4) {
      dimension.spawnParticle("minecraft:endrod", { x: x + 0.5, y: y + offs, z: z + 0.5 });
    }
  } catch {
    return;
  }
};

export const ae: eh = {
  id: "airdrop",
  minPlayers: conf3.minPlayers,
  defaultDurationMs: conf3.durationMs,

  start(active: ae2): void {
    const border = Math.max(conf3.minRadius + 60, br3() - 80);
    const maxRadius = Math.min(conf3.maxRadius, border);
    let poin: { x: number; z: number } = rpir(conf3.minRadius, Math.max(conf3.minRadius + 20, maxRadius));
    let y = fs(poin.x, poin.z);
    for (let atte = 0; atte < 12 && y === undefined; atte += 1) {
      poin = rpir(conf3.minRadius, Math.max(conf3.minRadius + 20, maxRadius));
      y = fs(poin.x, poin.z);
    }
    if (y === undefined) {
      const fall = world.getDimension("overworld").getTopmostBlock({ x: 0, z: 0 });
      y = fall ? Math.floor(fall.location.y) + 1 : 80;
      poin = { x: 0, z: 0 };
    }
    active.data.x = poin.x;
    active.data.y = y;
    active.data.z = poin.z;
    active.data.spawned = false;
    active.data.landedAt = 0;

    ta("ev.airdrop.title", undefined, "ev.airdrop.subtitle");
    sa2("mob.enderdragon.growl", 1.2);
    anno2("ev.airdrop.coords", { x: poin.x, y, z: poin.z, dist: Math.round(d2({ x: poin.x, y, z: poin.z }, { x: 0, y: 0, z: 0 })) });
  },

  tick(active: ae2, now: number): void {
    const elap = now - active.startedAt;
    const progress = Math.min(1, elap / conf3.fallMs);
    if (progress < 1) {
      beam(active, progress);
      return;
    }
    if (active.data.spawned === true) return;
    const ok = sc3(active);
    active.data.landedAt = now;
    if (!ok) return;
    ta("ev.airdrop.landed", undefined);
    sa2("random.anvil_land", 0.8);
    anno2("ev.airdrop.open", {
      x: Math.round(nd2(active, "x")),
      y: Math.round(nd2(active, "y")),
      z: Math.round(nd2(active, "z")),
    });
  },

  finish(active: ae2, reason: fr2): void {
    if (active.data.spawned !== true && reason !== "manual") {
      sc3(active);
    }
    if (active.data.spawned === true && reason === "timeout") {
      anno2("ev.airdrop.timeout", {});
    }
  },
};
