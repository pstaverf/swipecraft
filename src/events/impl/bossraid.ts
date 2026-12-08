import { Entity, Dimension, Player, Vector3, world } from "@minecraft/server";
import { log } from "../../kernel/logger";
import { d3 } from "../../kernel/util";
import {
  anno2,
  gl3,
  md4,
  ma,
  nd2,
  pr5,
  rp4,
  sa2,
  sd5,
  ta,
} from "../api";
import { even } from "../config";
import { qpbi } from "../pending";
import type { ae2, eh, fr2 } from "../types";

const conf3 = even.bossraid;
const TAG = "sw:boss";

type bk = "custom" | "fallback" | "none";

const fb3 = (dimensionId: string, cent2: Vector3): Entity | undefined => {
  try {
    const dimension = world.getDimension(dimensionId);
    const entities = dimension.getEntities({ tags: [TAG], location: cent2, maxDistance: conf3.searchRadius });
    if (entities.length === 0) return undefined;
    let best = entities[0];
    let bd = d3(best.location, cent2);
    for (const entity of entities) {
      const curr2 = d3(entity.location, cent2);
      if (curr2 < bd) {
        best = entity;
        bd = curr2;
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

const sb5 = (dimension: Dimension, spot: Vector3): { entity: Entity; kind: bk } | undefined => {
  try {
    const entity = dimension.spawnEntity(conf3.entityId, spot);
    entity.addTag(TAG);
    return { entity, kind: "custom" };
  } catch (error) {
    log.warn("events:boss", `кастомный босс недоступен: ${String(error)}`);
  }
  try {
    const entity = dimension.spawnEntity(conf3.fallbackEntityId, spot);
    entity.addTag(TAG);
    const seconds = Math.round(conf3.durationMs / 1000);
    entity.addEffect("health_boost", seconds, { amplifier: conf3.healthBoostAmplifier, showParticles: false });
    entity.addEffect("resistance", seconds, { amplifier: 2, showParticles: false });
    return { entity, kind: "fallback" };
  } catch (error) {
    log.error("events:boss", `спавн босса: ${String(error)}`);
    return undefined;
  }
};

const abn = (entity: Entity, kind: bk): void => {
  try {
    entity.nameTag = kind === "custom" ? conf3.nameTag : `${conf3.nameTag} (§8${kind}§r)`;
  } catch (error) {
    log.debug("events:boss", `имя: ${String(error)}`);
  }
};

const sm2 = (boss: Entity): void => {
  for (let index = 0; index < conf3.minionCount; index += 1) {
    const angl = (Math.PI * 2 * index) / conf3.minionCount;
    try {
      const mini = boss.dimension.spawnEntity(pr5(conf3.minions), {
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
    const heal2 = boss.getComponent("minecraft:health");
    if (!heal2 || heal2.effectiveMax <= 0) return 0;
    return Math.max(0, Math.min(1, heal2.currentValue / heal2.effectiveMax));
  } catch {
    return 0;
  }
};

const bp3 = (boss: Entity): void => {
  const spot = { x: boss.location.x, y: boss.location.y + 1.2, z: boss.location.z };
  try {
    boss.dimension.spawnParticle(conf3.particle, spot);
  } catch {
    try {
      boss.dimension.spawnParticle("minecraft:endrod", spot);
    } catch {
      return;
    }
  }
};

const rbd = (active: ae2, reason: string): void => {
  const damage = md4<number>(active, "damage");
  const participation = md4<number>(active, "participation");
  const names = md4<string>(active, "names");
  const total = Object.values(damage).reduce((sum, value) => sum + value, 0);
  if (total <= 0) return;
  const rows = Object.entries(damage)
    .map(([playerId, value]) => ({ playerId, share: value / total }))
    .filter((row) => row.share >= conf3.minDamageShare)
    .sort((left, righ) => righ.share - left.share);

  for (const row of rows) {
    if ((participation[row.playerId] ?? 0) < conf3.minParticipationSeconds) continue;
    const player = world.getAllPlayers().find((cand3) => cand3.id === row.playerId);
    if (!player) {
      if (!ma(active, row.playerId)) {
        qpbi(row.playerId, names[row.playerId] ?? row.playerId, "bossraid", `${reason} share=${Math.round(row.share * 100)}%`);
      }
      continue;
    }
    const granted = gl3(active, player, conf3.loot, `${reason} share=${(row.share * 100).toFixed(0)}%`);
    if (granted) anno2("ev.boss.reward", { player: player.name, share: Math.round(row.share * 100) });
  }
};

const lbs = (active: ae2): Vector3 => ({
  x: nd2(active, "x"),
  y: nd2(active, "y"),
  z: nd2(active, "z"),
});

export const be3: eh = {
  id: "bossraid",
  minPlayers: conf3.minPlayers,
  defaultDurationMs: conf3.durationMs,

  start(active: ae2): void {
    const anchor = rp4();
    const base = anchor?.location ?? { x: 0, y: 80, z: 0 };
    const dimension = anchor?.dimension ?? world.getDimension("overworld");
    const angl = Math.random() * Math.PI * 2;
    const spot = {
      x: base.x + Math.cos(angl) * conf3.spawnRadius,
      y: base.y + 1,
      z: base.z + Math.sin(angl) * conf3.spawnRadius,
    };
    const spawned = sb5(dimension, spot);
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
      const heal2 = spawned.entity.getComponent("minecraft:health");
      anno2("ev.boss.coords", {
        x: Math.round(spot.x),
        y: Math.round(spot.y),
        z: Math.round(spot.z),
        hp: heal2 ? Math.round(heal2.effectiveMax) : "320",
        kind: spawned.kind,
      });
    } else {
      anno2("ev.boss.failed", {});
    }
    ta("ev.boss.title", undefined, "ev.boss.subtitle");
    sa2(conf3.soundSpawn, 0.6);
  },

  resume(active: ae2): void {
    const dimensionId = sd5(active, "dimensionId") || "overworld";
    const bossId = sd5(active, "bossId");
    const know = bossId ? world.getEntity(bossId) : undefined;
    if (know) return;
    const foun2 = fb3(dimensionId, lbs(active));
    if (!foun2) return;
    active.data.bossId = foun2.id;
    abn(foun2, "custom");
    anno2("ev.boss.resume", {});
  },

  tick(active: ae2, now: number): void {
    const bossId = sd5(active, "bossId");
    if (!bossId) return;
    const boss = world.getEntity(bossId);
    if (!boss) {
      if (nd2(active, "reported", 0) === 0) {
        active.data.reported = 1;
        anno2("ev.boss.lost", {});
        rbd(active, "lost");
      }
      return;
    }

    const participation = md4<number>(active, "participation");
    const names = md4<string>(active, "names");
    for (const player of world.getAllPlayers()) {
      names[player.id] = player.name;
      if (player.dimension.id !== boss.dimension.id) continue;
      if (d3(player.location, boss.location) <= conf3.nearRadius) {
        participation[player.id] = (participation[player.id] ?? 0) + 1;
      }
    }

    const rati = hr(boss);
    const phase = nd2(active, "phase");
    const thre = conf3.phaseThresholds;
    if (phase < thre.length && rati <= thre[phase]) {
      active.data.phase = phase + 1;
      const event = conf3.phaseEvents[phase];
      const appl = event ? fbe(boss.dimension, event) : false;
      sm2(boss);
      boss.addEffect("strength", 900, { amplifier: phase + 1, showParticles: false });
      boss.addEffect("speed", 900, { amplifier: phase, showParticles: false });
      anno2("ev.boss.phase", { phase: phase + 2, percent: Math.round(rati * 100), mode: appl ? "entity" : "effects" });
      sa2(conf3.soundPhase, 1);
      return;
    }

    if (now - nd2(active, "lastPulseAt") > conf3.particleEveryMs) {
      active.data.lastPulseAt = now;
      bp3(boss);
    }

    if (now - nd2(active, "lastAnnounceAt") > conf3.announceEveryMs) {
      active.data.lastAnnounceAt = now;
      anno2("ev.boss.live", { percent: Math.round(rati * 100), x: Math.round(boss.location.x), z: Math.round(boss.location.z) });
    }
  },

  onEntityHurt(active: ae2, entity: Entity, atta: Player, damage: number): void {
    if (entity.id !== sd5(active, "bossId")) return;
    const dm = md4<number>(active, "damage");
    dm[atta.id] = (dm[atta.id] ?? 0) + Math.max(0, damage);
  },

  onEntityDie(active: ae2, entity: Entity, killer: Player | undefined): void {
    if (entity.id !== sd5(active, "bossId")) return;
    ta("ev.boss.defeated", undefined);
    sa2(conf3.soundKill, 0.9);
    if (killer) anno2("ev.boss.killer", { player: killer.name });
    rbd(active, "defeated");
    active.data.bossId = "";
  },

  finish(active: ae2, reason: fr2): void {
    const bossId = sd5(active, "bossId");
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
    if (reason === "manual" || reason === "timeout") anno2("ev.boss.end", {});
  },
};
