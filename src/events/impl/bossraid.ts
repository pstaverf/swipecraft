import { Entity, Dimension, Player, Vector3, world } from "@minecraft/server";
import { log } from "../../kernel/logger";
import { dstn } from "../../kernel/util";
import {
  ann3,
  gran,
  mapd,
  ma,
  numd,
  pr2,
  rp2,
  soun,
  sd2,
  ta,
} from "../api";
import { EVENTS } from "../config";
import { qpbi } from "../pending";
import type { acti, eh, fini } from "../types";

const CONFIG = EVENTS.bossraid;
const TAG = "sw:boss";

type bk = "custom" | "fallback" | "none";

const fndb = (dimensionId: string, center: Vector3): Entity | undefined => {
  try {
    const dimension = world.getDimension(dimensionId);
    const entities = dimension.getEntities({ tags: [TAG], location: center, maxDistance: CONFIG.searchRadius });
    if (entities.length === 0) return undefined;
    let best = entities[0];
    let bd = dstn(best.location, center);
    for (const entity of entities) {
      const current = dstn(entity.location, center);
      if (current < bd) {
        best = entity;
        bd = current;
      }
    }
    return best;
  } catch (error) {
    log.debug("events:boss", `поиск: ${String(error)}`);
    return undefined;
  }
};

const fbe = (dimension: Dimension, event: string): boolean => {
  try {
    return dimension.runCommand(`event entity @e[tag=${TAG},limit=4] ${event}`).successCount > 0;
  } catch (error) {
    log.warn("events:boss", `событие ${event}: ${String(error)}`);
    return false;
  }
};

const sb2 = (dimension: Dimension, spot: Vector3): { entity: Entity; kind: bk } | undefined => {
  try {
    const entity = dimension.spawnEntity(CONFIG.entityId, spot);
    entity.addTag(TAG);
    return { entity, kind: "custom" };
  } catch (error) {
    log.warn("events:boss", `кастомный босс недоступен: ${String(error)}`);
  }
  try {
    const entity = dimension.spawnEntity(CONFIG.fallbackEntityId, spot);
    entity.addTag(TAG);
    const seconds = Math.round(CONFIG.durationMs / 1000);
    entity.addEffect("health_boost", seconds, { amplifier: CONFIG.healthBoostAmplifier, showParticles: false });
    entity.addEffect("resistance", seconds, { amplifier: 2, showParticles: false });
    return { entity, kind: "fallback" };
  } catch (error) {
    log.error("events:boss", `спавн босса: ${String(error)}`);
    return undefined;
  }
};

const abn = (entity: Entity, kind: bk): void => {
  try {
    entity.nameTag = kind === "custom" ? CONFIG.nameTag : `${CONFIG.nameTag} (§8${kind}§r)`;
  } catch (error) {
    log.debug("events:boss", `имя: ${String(error)}`);
  }
};

const spaw = (boss: Entity): void => {
  for (let index = 0; index < CONFIG.minionCount; index += 1) {
    const angl = (Math.PI * 2 * index) / CONFIG.minionCount;
    try {
      const mini = boss.dimension.spawnEntity(pr2(CONFIG.minions), {
        x: boss.location.x + Math.cos(angl) * 4,
        y: boss.location.y + 1,
        z: boss.location.z + Math.sin(angl) * 4,
      });
      mini.addEffect("speed", 600, { amplifier: 1, showParticles: false });
    } catch (error) {
      log.error("events:boss", `миньон: ${String(error)}`);
    }
  }
};

const hr = (boss: Entity): number => {
  try {
    const health = boss.getComponent("minecraft:health");
    if (!health || health.effectiveMax <= 0) return 0;
    return Math.max(0, Math.min(1, health.currentValue / health.effectiveMax));
  } catch {
    return 0;
  }
};

const bssp = (boss: Entity): void => {
  const spot = { x: boss.location.x, y: boss.location.y + 1.2, z: boss.location.z };
  try {
    boss.dimension.spawnParticle(CONFIG.particle, spot);
  } catch {
    try {
      boss.dimension.spawnParticle("minecraft:endrod", spot);
    } catch {
      return;
    }
  }
};

const rbd = (active: acti, reason: string): void => {
  const damage = mapd<number>(active, "damage");
  const participation = mapd<number>(active, "participation");
  const names = mapd<string>(active, "names");
  const total = Object.values(damage).reduce((sum, value) => sum + value, 0);
  if (total <= 0) return;
  const rows = Object.entries(damage)
    .map(([playerId, value]) => ({ playerId, share: value / total }))
    .filter((row) => row.share >= CONFIG.minDamageShare)
    .sort((left, righ) => righ.share - left.share);

  for (const row of rows) {
    if ((participation[row.playerId] ?? 0) < CONFIG.minParticipationSeconds) continue;
    const player = world.getAllPlayers().find((cndd) => cndd.id === row.playerId);
    if (!player) {
      if (!ma(active, row.playerId)) {
        qpbi(row.playerId, names[row.playerId] ?? row.playerId, "bossraid", `${reason} share=${Math.round(row.share * 100)}%`);
      }
      continue;
    }
    const granted = gran(active, player, CONFIG.loot, `${reason} share=${(row.share * 100).toFixed(0)}%`);
    if (granted) ann3("ev.boss.reward", { player: player.name, share: Math.round(row.share * 100) });
  }
};

const lbs = (active: acti): Vector3 => ({
  x: numd(active, "x"),
  y: numd(active, "y"),
  z: numd(active, "z"),
});

export const bssr: eh = {
  id: "bossraid",
  minPlayers: CONFIG.minPlayers,
  defaultDurationMs: CONFIG.durationMs,

  start(active: acti): void {
    const anch = rp2();
    const base = anch?.location ?? { x: 0, y: 80, z: 0 };
    const dimension = anch?.dimension ?? world.getDimension("overworld");
    const angl = Math.random() * Math.PI * 2;
    const spot = {
      x: base.x + Math.cos(angl) * CONFIG.spawnRadius,
      y: base.y + 1,
      z: base.z + Math.sin(angl) * CONFIG.spawnRadius,
    };
    const spawned = sb2(dimension, spot);
    active.data.bossId = spawned?.entity.id ?? "";
        active.data.dimensionId = dimension.id;
    active.data.damage = {};
    active.data.participation = {};
    active.data.names = {};
    active.data.phase = 0;
    active.data.x = spot.x;
    active.data.y = spot.y;
    active.data.z = spot.z;
    if (spawned) {
      abn(spawned.entity, spawned.kind);
      const health = spawned.entity.getComponent("minecraft:health");
      ann3("ev.boss.coords", {
        x: Math.round(spot.x),
        y: Math.round(spot.y),
        z: Math.round(spot.z),
        hp: health ? Math.round(health.effectiveMax) : "320",
        kind: spawned.kind,
      });
    } else {
      ann3("ev.boss.failed", {});
    }
    ta("ev.boss.title", undefined, "ev.boss.subtitle");
    soun(CONFIG.soundSpawn, 0.6);
  },

  resume(active: acti): void {
    const dimensionId = sd2(active, "dimensionId") || "overworld";
    const bossId = sd2(active, "bossId");
    const known = bossId ? world.getEntity(bossId) : undefined;
    if (known) return;
    const foun = fndb(dimensionId, lbs(active));
    if (!foun) return;
    active.data.bossId = foun.id;
    abn(foun, "custom");
    ann3("ev.boss.resume", {});
  },

  tick(active: acti, now: number): void {
    const bossId = sd2(active, "bossId");
    if (!bossId) return;
    const boss = world.getEntity(bossId);
    if (!boss) {
      if (numd(active, "reported", 0) === 0) {
        active.data.reported = 1;
        ann3("ev.boss.lost", {});
        rbd(active, "lost");
      }
      return;
    }

    const participation = mapd<number>(active, "participation");
    const names = mapd<string>(active, "names");
    for (const player of world.getAllPlayers()) {
      names[player.id] = player.name;
      if (player.dimension.id !== boss.dimension.id) continue;
      if (dstn(player.location, boss.location) <= CONFIG.nearRadius) {
        participation[player.id] = (participation[player.id] ?? 0) + 1;
      }
    }

    const rati = hr(boss);
    const phase = numd(active, "phase");
    const thre = CONFIG.phaseThresholds;
    if (phase < thre.length && rati <= thre[phase]) {
      active.data.phase = phase + 1;
      const event = CONFIG.phaseEvents[phase];
      const appl = event ? fbe(boss.dimension, event) : false;
      spaw(boss);
      boss.addEffect("strength", 900, { amplifier: phase + 1, showParticles: false });
      boss.addEffect("speed", 900, { amplifier: phase, showParticles: false });
      ann3("ev.boss.phase", { phase: phase + 2, percent: Math.round(rati * 100), mode: appl ? "entity" : "effects" });
      soun(CONFIG.soundPhase, 1);
      return;
    }

    if (now - numd(active, "lastPulseAt") > CONFIG.particleEveryMs) {
      active.data.lastPulseAt = now;
      bssp(boss);
    }

    if (now - numd(active, "lastAnnounceAt") > CONFIG.announceEveryMs) {
      active.data.lastAnnounceAt = now;
      ann3("ev.boss.live", { percent: Math.round(rati * 100), x: Math.round(boss.location.x), z: Math.round(boss.location.z) });
    }
  },

  onEntityHurt(active: acti, entity: Entity, atta: Player, damage: number): void {
    if (entity.id !== sd2(active, "bossId")) return;
    const dm = mapd<number>(active, "damage");
    dm[atta.id] = (dm[atta.id] ?? 0) + Math.max(0, damage);
  },

  onEntityDie(active: acti, entity: Entity, killer: Player | undefined): void {
    if (entity.id !== sd2(active, "bossId")) return;
    ta("ev.boss.defeated", undefined);
    soun(CONFIG.soundKill, 0.9);
    if (killer) ann3("ev.boss.killer", { player: killer.name });
    rbd(active, "defeated");
    active.data.bossId = "";
  },

  finish(active: acti, reason: fini): void {
    const bossId = sd2(active, "bossId");
    if (bossId) {
      const boss = world.getEntity(bossId);
      if (boss) {
        try {
          boss.remove();
        } catch (error) {
          log.error("events:boss", `удаление: ${String(error)}`);
        }
      }
      rbd(active, reason === "manual" ? "cancelled" : "timeout");
    }
    active.data.bossId = "";
    if (reason === "manual" || reason === "timeout") ann3("ev.boss.end", {});
  },
};
