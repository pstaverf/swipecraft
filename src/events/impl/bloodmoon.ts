import { Block, Dimension, Entity, Player, Vector3, world } from "@minecraft/server";
import { log } from "../../kernel/logger";
import { dstn } from "../../kernel/util";
import { ann3, numd, pr2, rp2, ret, soun, ta } from "../api";
import { EVENTS } from "../config";
import { gs, rllt } from "../loot";
import type { acti, eh, fini } from "../types";

const CONFIG = EVENTS.bloodmoon;
const TAG = "sw:bloodmoon";

const hb = ["lava", "water", "powder_snow", "fire", "cactus", "vine", "cobweb", "sculk_vein"];

const ial = (block: Block | undefined): boolean => {
  if (!block) return false;
  try {
    return block.isAir;
  } catch {
    return false;
  }
};

const ih = (block: Block | undefined): boolean => {
  if (!block) return true;
  try {
    if (block.isLiquid) return true;
    const id = block.typeId;
    return hb.some((part) => id.includes(part));
  } catch {
    return true;
  }
};

const tg = (dimension: Dimension, x: number, z: number, ny: number): Block | undefined => {
  try {
    const top = dimension.getTopmostBlock({ x, z }, Math.max(-60, ny - 16));
    if (top) return top;
  } catch (error) {
    log.debug("events:bloodmoon", `getTopmostBlock: ${String(error)}`);
  }
  for (let depth = 0; depth <= 10; depth += 1) {
    let block: Block | undefined;
    try {
      block = dimension.getBlock({ x, y: ny - depth, z });
    } catch {
      return undefined;
    }
    if (!block) continue;
    if (ial(block) || ih(block)) continue;
    return block;
  }
  return undefined;
};

export const sss = (dimension: Dimension, rgn: Vector3): Vector3 | undefined => {
  for (let atte = 0; atte < CONFIG.spawnAttempts; atte += 1) {
    const angl = Math.random() * Math.PI * 2;
    const distance = CONFIG.spawnMinRadius + Math.random() * (CONFIG.spawnMaxRadius - CONFIG.spawnMinRadius);
    const x = Math.round(rgn.x + Math.cos(angl) * distance);
    const z = Math.round(rgn.z + Math.sin(angl) * distance);
    const grou = tg(dimension, x, z, Math.round(rgn.y));
    if (!grou) continue;
    const feet = { x, y: grou.y + 1, z };
    let blck = false;
    for (let step = 0; step < CONFIG.headroom; step += 1) {
      let air: Block | undefined;
      try {
        air = dimension.getBlock({ x: feet.x, y: feet.y + step, z: feet.z });
      } catch {
        blck = true;
        break;
      }
      if (!ial(air) || ih(air)) {
        blck = true;
        break;
      }
    }
    if (blck) continue;
    const below = dimension.getBlock({ x, y: grou.y, z });
    if (!below || ial(below) || ih(below)) continue;
    return { x: x + 0.5, y: feet.y, z: z + 0.5 };
  }
  return undefined;
};

const coun = (anch: Player): number => {
  try {
    return anch.dimension.getEntities({ tags: [TAG], location: anch.location, maxDistance: 64 }).length;
  } catch {
    return 0;
  }
};

const dama = (mob: Entity): void => {
  try {
    const block = mob.dimension.getBlock(mob.location);
    if (block && !ial(block)) mob.applyDamage(1);
  } catch {
    return;
  }
};

const sw2 = (active: acti): void => {
  const players = world.getAllPlayers().filter((player) => player.dimension.id === "overworld");
  if (players.length === 0) return;
  let spawned = 0;
  let skipped = 0;
  for (let index = 0; index < CONFIG.waveSize; index += 1) {
    const anch = pr2(players);
    if (coun(anch) >= CONFIG.maxMobsAlive) {
      skipped += 1;
      continue;
    }
    const spot = sss(anch.dimension, anch.location);
    if (!spot) {
      skipped += 1;
      continue;
    }
    try {
      const mob = anch.dimension.spawnEntity(pr2(CONFIG.mobs), spot);
      mob.addTag(TAG);
      mob.addEffect("strength", CONFIG.effectDurationSec, { amplifier: 1, showParticles: false });
      mob.addEffect("speed", CONFIG.effectDurationSec, { amplifier: 0, showParticles: false });
      mob.addEffect("resistance", CONFIG.effectDurationSec, { amplifier: 0, showParticles: false });
      spawned += 1;
    } catch (error) {
      log.error("events:bloodmoon", `спавн: ${String(error)}`);
      skipped += 1;
    }
  }
  active.data.lastWaveAt = Date.now();
  active.data.spawned = numd(active, "spawned") + spawned;
  active.data.skipped = numd(active, "skipped") + skipped;
  if (spawned === 0 && skipped > 0) {
    ann3("ev.bloodmoon.noPlace", {});
  }
};

const remo = (player: Player): number => {
  let rmvd = 0;
  try {
    const nrb = player.dimension.getEntities({ tags: [TAG], location: player.location, maxDistance: 48 });
    for (const entity of nrb) {
      if (dstn(entity.location, player.location) > 48) continue;
      const block = player.dimension.getBlock(entity.location);
      if (block && !ial(block)) {
        entity.remove();
        rmvd += 1;
      } else {
        dama(entity);
      }
    }
  } catch {
    return rmvd;
  }
  return rmvd;
};

export const bloo: eh = {
  id: "bloodmoon",
  minPlayers: CONFIG.minPlayers,
  defaultDurationMs: CONFIG.durationMs,

  start(active: acti): void {
    try {
      world.setTimeOfDay(18000);
    } catch (error) {
      log.error("events:bloodmoon", `время: ${String(error)}`);
    }
    active.data.lastWaveAt = Date.now();
    active.data.waves = 0;
    active.data.spawned = 0;
    active.data.skipped = 0;
    active.data.bonus = 0;
    ta("ev.bloodmoon.title", undefined, "ev.bloodmoon.subtitle");
    soun("mob.wither.spawn", 0.7);
    ann3("ev.bloodmoon.announce", { minutes: Math.round(CONFIG.durationMs / 60_000) });
    sw2(active);
  },

  resume(): void {
    try {
      world.setTimeOfDay(18000);
    } catch (error) {
      log.error("events:bloodmoon", `время: ${String(error)}`);
    }
  },

  tick(active: acti, now: number): void {
    const last = numd(active, "lastWaveAt", now);
    if (now - last < CONFIG.waveEveryMs) return;
    active.data.waves = numd(active, "waves") + 1;
    sw2(active);
    for (const player of world.getAllPlayers()) remo(player);
    if (Math.random() < 0.2) {
      soun("ambient.cave", 0.6);
    }
  },

  onEntityDie(active: acti, entity: Entity, killer: Player | undefined): void {
    if (!entity.hasTag(TAG)) return;
    if (!killer) return;
    if (Math.random() > CONFIG.bonusChance) return;
    const stacks = rllt(CONFIG.bonusLoot);
    gs(killer, stacks);
    active.data.bonus = numd(active, "bonus") + stacks.length;
    ann3("ev.bloodmoon.bonus", { player: killer.name, item: stacks.map((stack) => stack.typeId.replace("minecraft:", "")).join(", ") });
  },

  finish(active: acti, reason: fini): void {
    ret(TAG);
    if (reason === "timeout" || reason === "completed") {
      ta("ev.bloodmoon.end", undefined);
      soun("random.levelup", 0.8);
      ann3("ev.bloodmoon.summary", {
        waves: numd(active, "waves"),
        spawned: numd(active, "spawned"),
        skipped: numd(active, "skipped"),
        bonus: numd(active, "bonus"),
      });
    }
    active.data.lastWaveAt = 0;
    for (const player of world.getAllPlayers()) {
      try {
        const nrb = player.dimension
          .getEntities({ tags: [TAG], location: player.location, maxDistance: 48 })
          .filter((entity) => dstn(entity.location, player.location) < 48);
        for (const entity of nrb) entity.remove();
      } catch {
        continue;
      }
    }
  },
};
