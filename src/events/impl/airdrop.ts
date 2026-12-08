import { BlockPermutation, world } from "@minecraft/server";
import { log } from "../../kernel/logger";
import { distance2d, rpir } from "../../kernel/util";
import { bord } from "../../world/border";
import { ann3, numd, soun, ta } from "../api";
import { EVENTS } from "../config";
import { fllc, rllt } from "../loot";
import type { acti, eh, fini } from "../types";

const CONFIG = EVENTS.airdrop;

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

const sc2 = (active: acti): boolean => {
  const x = numd(active, "x");
  const y = numd(active, "y");
  const z = numd(active, "z");
  try {
    const dimension = world.getDimension("overworld");
    const block = dimension.getBlock({ x, y, z });
    if (!block) return false;
    block.setPermutation(BlockPermutation.resolve("minecraft:chest"));
    const container = block.getComponent("minecraft:inventory")?.container;
    if (container) {
      fllc(container, CONFIG.loot);
    } else {
      for (const stack of rllt(CONFIG.loot)) {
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

const beam = (active: acti, progress: number): void => {
  const x = numd(active, "x");
  const y = numd(active, "y");
  const z = numd(active, "z");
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
  minPlayers: CONFIG.minPlayers,
  defaultDurationMs: CONFIG.durationMs,

  start(active: acti): void {
    const border = Math.max(CONFIG.minRadius + 60, bord() - 80);
    const maxRadius = Math.min(CONFIG.maxRadius, border);
    let poin: { x: number; z: number } = rpir(CONFIG.minRadius, Math.max(CONFIG.minRadius + 20, maxRadius));
    let y = fs(poin.x, poin.z);
    for (let atte = 0; atte < 12 && y === undefined; atte += 1) {
      poin = rpir(CONFIG.minRadius, Math.max(CONFIG.minRadius + 20, maxRadius));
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
    soun("mob.enderdragon.growl", 1.2);
    ann3("ev.airdrop.coords", { x: poin.x, y, z: poin.z, dist: Math.round(distance2d({ x: poin.x, y, z: poin.z }, { x: 0, y: 0, z: 0 })) });
  },

  tick(active: acti, now: number): void {
    const elapsed = now - active.startedAt;
    const progress = Math.min(1, elapsed / CONFIG.fallMs);
    if (progress < 1) {
      beam(active, progress);
      return;
    }
    if (active.data.spawned === true) return;
    const ok = sc2(active);
    active.data.landedAt = now;
    if (!ok) return;
    ta("ev.airdrop.landed", undefined);
    soun("random.anvil_land", 0.8);
    ann3("ev.airdrop.open", {
      x: Math.round(numd(active, "x")),
      y: Math.round(numd(active, "y")),
      z: Math.round(numd(active, "z")),
    });
  },

  finish(active: acti, reason: fini): void {
    if (active.data.spawned !== true && reason !== "manual") {
      sc2(active);
    }
    if (active.data.spawned === true && reason === "timeout") {
      ann3("ev.airdrop.timeout", {});
    }
  },
};
