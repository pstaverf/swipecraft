import { Block, Dimension, Entity, Player, Vector3, world } from "@minecraft/server";
import { log } from "../../kernel/logger";
import { d3 } from "../../kernel/util";
import { anno2, nd2, pr5, rp4, ret, sa2, ta } from "../api";
import { even } from "../config";
import { gs, rt5 } from "../loot";
import type { ae2, eh, fr2 } from "../types";

const conf3 = even.bloodmoon;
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

const ih2 = (block: Block | undefined): boolean => {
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
    if (ial(block) || ih2(block)) continue;
    return block;
  }
  return undefined;
};

export const sss = (dimension: Dimension, orig: Vector3): Vector3 | undefined => {
  for (let atte = 0; atte < conf3.spawnAttempts; atte += 1) {
    const angl = Math.random() * Math.PI * 2;
    const distance = conf3.spawnMinRadius + Math.random() * (conf3.spawnMaxRadius - conf3.spawnMinRadius);
    const x = Math.round(orig.x + Math.cos(angl) * distance);
    const z = Math.round(orig.z + Math.sin(angl) * distance);
    const grou = tg(dimension, x, z, Math.round(orig.y));
    if (!grou) continue;
    const feet = { x, y: grou.y + 1, z };
    let bloc = false;
    for (let step = 0; step < conf3.headroom; step += 1) {
      let air: Block | undefined;
      try {
        air = dimension.getBlock({ x: feet.x, y: feet.y + step, z: feet.z });
      } catch {
        bloc = true;
        break;
      }
      if (!ial(air) || ih2(air)) {
        bloc = true;
        break;
      }
    }
    if (bloc) continue;
    const below = dimension.getBlock({ x, y: grou.y, z });
    if (!below || ial(below) || ih2(below)) continue;
    return { x: x + 0.5, y: feet.y, z: z + 0.5 };
  }
  return undefined;
};

const ca3 = (anchor: Player): number => {
  try {
    return anchor.dimension.getEntities({ tags: [TAG], location: anchor.location, maxDistance: 64 }).length;
  } catch {
    return 0;
  }
};

const ds2 = (mob: Entity): void => {
  try {
    const block = mob.dimension.getBlock(mob.location);
    if (block && !ial(block)) mob.applyDamage(1);
  } catch {
    return;
  }
};

const sw2 = (active: ae2): void => {
  const players = world.getAllPlayers().filter((player) => player.dimension.id === "overworld");
  if (players.length === 0) return;
  let spawned = 0;
  let skipped = 0;
  for (let index = 0; index < conf3.waveSize; index += 1) {
    const anchor = pr5(players);
    if (ca3(anchor) >= conf3.maxMobsAlive) {
      skipped += 1;
      continue;
    }
    const spot = sss(anchor.dimension, anchor.location);
    if (!spot) {
      skipped += 1;
      continue;
    }
    try {
      const mob = anchor.dimension.spawnEntity(pr5(conf3.mobs), spot);
      mob.addTag(TAG);
      mob.addEffect("strength", conf3.effectDurationSec, { amplifier: 1, showParticles: false });
      mob.addEffect("speed", conf3.effectDurationSec, { amplifier: 0, showParticles: false });
      mob.addEffect("resistance", conf3.effectDurationSec, { amplifier: 0, showParticles: false });
      spawned += 1;
    } catch (error) {
      log.error("events:bloodmoon", `спавн: ${String(error)}`);
      skipped += 1;
    }
  }
  active.data.lastWaveAt = Date.now();
  active.data.spawned = nd2(active, "spawned") + spawned;
  active.data.skipped = nd2(active, "skipped") + skipped;
  if (spawned === 0 && skipped > 0) {
    anno2("ev.bloodmoon.noPlace", {});
  }
};

const ru2 = (player: Player): number => {
  let remo = 0;
  try {
    const near2 = player.dimension.getEntities({ tags: [TAG], location: player.location, maxDistance: 48 });
    for (const entity of near2) {
      if (d3(entity.location, player.location) > 48) continue;
      const block = player.dimension.getBlock(entity.location);
      if (block && !ial(block)) {
        entity.remove();
        remo += 1;
      } else {
        ds2(entity);
      }
    }
  } catch {
    return remo;
  }
  return remo;
};

export const be2: eh = {
  id: "bloodmoon",
  minPlayers: conf3.minPlayers,
  defaultDurationMs: conf3.durationMs,

  start(active: ae2): void {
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
    sa2("mob.wither.spawn", 0.7);
    anno2("ev.bloodmoon.announce", { minutes: Math.round(conf3.durationMs / 60_000) });
    sw2(active);
  },

  resume(): void {
    try {
      world.setTimeOfDay(18000);
    } catch (error) {
      log.error("events:bloodmoon", `время: ${String(error)}`);
    }
  },

  tick(active: ae2, now: number): void {
    const last = nd2(active, "lastWaveAt", now);
    if (now - last < conf3.waveEveryMs) return;
    active.data.waves = nd2(active, "waves") + 1;
    sw2(active);
    for (const player of world.getAllPlayers()) ru2(player);
    if (Math.random() < 0.2) {
      sa2("ambient.cave", 0.6);
    }
  },

  onEntityDie(active: ae2, entity: Entity, killer: Player | undefined): void {
    if (!entity.hasTag(TAG)) return;
    if (!killer) return;
    if (Math.random() > conf3.bonusChance) return;
    const stacks = rt5(conf3.bonusLoot);
    gs(killer, stacks);
    active.data.bonus = nd2(active, "bonus") + stacks.length;
    anno2("ev.bloodmoon.bonus", { player: killer.name, item: stacks.map((stack) => stack.typeId.replace("minecraft:", "")).join(", ") });
  },

  finish(active: ae2, reason: fr2): void {
    ret(TAG);
    if (reason === "timeout" || reason === "completed") {
      ta("ev.bloodmoon.end", undefined);
      sa2("random.levelup", 0.8);
      anno2("ev.bloodmoon.summary", {
        waves: nd2(active, "waves"),
        spawned: nd2(active, "spawned"),
        skipped: nd2(active, "skipped"),
        bonus: nd2(active, "bonus"),
      });
    }
    active.data.lastWaveAt = 0;
    for (const player of world.getAllPlayers()) {
      try {
        const near2 = player.dimension
          .getEntities({ tags: [TAG], location: player.location, maxDistance: 48 })
          .filter((entity) => d3(entity.location, player.location) < 48);
        for (const entity of near2) entity.remove();
      } catch {
        continue;
      }
    }
  },
};
