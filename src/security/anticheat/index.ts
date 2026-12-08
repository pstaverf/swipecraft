import { Player, system, world } from "@minecraft/server";
import { gl5, t } from "../../kernel/i18n";
import { log } from "../../kernel/logger";
import { rt2 } from "../../kernel/ticker";
import { d3, sd6 } from "../../kernel/util";
import { gp2 } from "../../meta/profiles";
import type { di3 } from "../../types/domain";
import { ap, audit } from "../audit";
import { dc, getAcConfig, ld, lac, rac, sap } from "./config";

interface as3 {
  score: number;
  graceUntil: number;
  lastAlertAt: number;
  lastDecayAt: number;
  attackTimes: number[];
  breakTimes: number[];
  placeTimes: number[];
  containerTimes: number[];
  dropTimes: number[];
  reachHits: number;
  reachWindowStart: number;
  flySamples: number;
  speedHits: number;
  speedWindowStart: number;
  lastSample: { x: number; y: number; z: number } | undefined;
  lastSampleAt: number;
  lastDimension: string;
  scanOffset: number;
}

const stat2 = new Map<string, as3>();

const cs6 = (): as3 => ({
  score: 0,
  graceUntil: 0,
  lastAlertAt: 0,
  lastDecayAt: Date.now(),
  attackTimes: [],
  breakTimes: [],
  placeTimes: [],
  containerTimes: [],
  dropTimes: [],
  reachHits: 0,
  reachWindowStart: 0,
  flySamples: 0,
  speedHits: 0,
  speedWindowStart: 0,
  lastSample: undefined,
  lastSampleAt: 0,
  lastDimension: "",
  scanOffset: 0,
});

const so3 = (playerId: string): as3 => {
  const exis = stat2.get(playerId);
  if (exis) return exis;
  const crea = cs6();
  stat2.set(playerId, crea);
  return crea;
};

export const gg = (playerId: string, ms: number): void => {
        const know = stat2.get(playerId);
  if (!know && !world.getAllPlayers().some((player) => player.id === playerId)) return;
  const state = know ?? so3(playerId);
  state.graceUntil = Math.max(state.graceUntil, Date.now() + ms);
  state.reachHits = 0;
  state.speedHits = 0;
  state.flySamples = 0;
  state.lastSample = undefined;
  state.attackTimes = [];
  state.breakTimes = [];
  state.placeTimes = [];
};

export const resetState = (playerId: string): void => {
  stat2.delete(playerId);
};

export const playerScore = (playerId: string): number => so3(playerId).score;

export const acTrackedCount = (): number => stat2.size;

export const graceLeftMs = (playerId: string): number => Math.max(0, (stat2.get(playerId)?.graceUntil ?? 0) - Date.now());

const ig = (state: as3): boolean => Date.now() < state.graceUntil;

const prun = (times: number[], windowMs: number): void => {
  const limit = Date.now() - windowMs;
  while (times.length > 0 && times[0] < limit) times.shift();
};

const aa = (player: Player, detector: di3, weight: number, score: number, detail: string): void => {
  const config = getAcConfig();
  for (const admin of ap()) {
    try {
      admin.sendMessage(
        t(admin, "ac.alert", {
          player: player.name,
          detector,
          weight,
          score: Math.round(score),
          threshold: config.threshold,
        }),
      );
    } catch {
      continue;
    }
  }
  const lang = gl5(player.id);
  log.warn("anticheat", `${lang} ${player.name} ${detector} +${weight} score=${Math.round(score)} ${detail}`);
};

const addScore = (player: Player, detector: di3, detail: string, multiplier = 1): void => {
  const config = getAcConfig();
  const cfg = dc(detector);
  if (!cfg.enabled) return;
  const state = so3(player.id);
  if (ig(state)) return;
  const weight = cfg.weight * multiplier;
  state.score += weight;
  const prof = gp2(player);
  prof.acScore = Math.round(state.score);
  prof.flags[detector] = (prof.flags[detector] ?? 0) + 1;
  audit("anticheat", detector, player.name, detail);
  if (state.score >= config.threshold && Date.now() - state.lastAlertAt > config.alertCooldownMs) {
    state.lastAlertAt = Date.now();
    aa(player, detector, weight, state.score, detail);
  }
};

const icb = (typeId: string): boolean =>
  typeId.includes("chest") ||
  typeId.includes("barrel") ||
  typeId.includes("shulker") ||
  typeId.includes("hopper") ||
  typeId.includes("furnace") ||
  typeId.includes("dispenser") ||
  typeId.includes("dropper") ||
  typeId.includes("brewing");

const hmm = (player: Player): boolean => {
  try {
    if (player.isInWater) return true;
    if (player.isGliding) return true;
    if (player.isFlying) return true;
    if (player.isSwimming) return true;
    if (player.isJumping) return true;
    if (player.getEffect("speed") || player.getEffect("jump_boost")) return true;
    if (player.getComponent("minecraft:riding")) return true;
  } catch {
    return true;
  }
  return false;
};

const rp3 = (player: Player, victim: Player): void => {
  const state = so3(player.id);
  if (ig(state)) return;
  const cfg = dc("reach");
  if (!cfg.enabled) return;
  const prof = gp2(player);
  const distance = d3(player.location, victim.location);
  const bonus = prof.mobile ? cfg.mobileToleranceBonus : 0;
  const allo = 3.05 + cfg.tolerance + bonus;
  if (distance <= allo) return;
  const now = Date.now();
  if (now - state.reachWindowStart > cfg.windowMs) {
    state.reachWindowStart = now;
    state.reachHits = 0;
  }
  state.reachHits += 1;
  if (state.reachHits >= cfg.hits) {
    state.reachHits = 0;
    state.reachWindowStart = now;
    addScore(player, "reach", `dist=${distance.toFixed(2)} allowed=${allo.toFixed(2)}`);
  }
};

const ca = (player: Player): void => {
  const state = so3(player.id);
  const cfg = dc("attackRate");
  if (!cfg.enabled) return;
  prun(state.attackTimes, 2000);
  if (state.attackTimes.length < 15) return;
  const intervals: number[] = [];
  for (let index = 1; index < state.attackTimes.length; index += 1) {
    intervals.push(state.attackTimes[index] - state.attackTimes[index - 1]);
  }
  const devi = sd6(intervals);
  if (devi > 0 && devi < 15 && state.attackTimes.length >= cfg.hits) {
    state.attackTimes = [];
    addScore(player, "attackRate", `attacks=${cfg.hits}+ intervalStdev=${devi.toFixed(1)}ms`);
  }
};

const sm = (player: Player): void => {
  const state = so3(player.id);
  const now = Date.now();
  const location = player.location;

  if (state.lastDimension !== player.dimension.id) {
    state.lastDimension = player.dimension.id;
    state.lastSample = { x: location.x, y: location.y, z: location.z };
    state.lastSampleAt = now;
    gg(player.id, 1500);
    return;
  }

  if (!state.lastSample) {
    state.lastSample = { x: location.x, y: location.y, z: location.z };
    state.lastSampleAt = now;
    return;
  }

  const elap = now - state.lastSampleAt;
  if (elap < 200) return;

  const from = state.lastSample;
  const hori = Math.hypot(location.x - from.x, location.z - from.z);
  const vert = location.y - from.y;
  const bps = (hori * 1000) / elap;
  state.lastSample = { x: location.x, y: location.y, z: location.z };
  state.lastSampleAt = now;

  if (ig(state) || hmm(player)) return;
  if (elap > 1200) return;

  const prof = gp2(player);
  const sc5 = dc("speed");
  if (sc5.enabled) {
    const bonus = prof.mobile ? sc5.mobileToleranceBonus : 0;
    const limit = 5.8 * sc5.tolerance + bonus;
    if (bps > limit) {
      if (now - state.speedWindowStart > sc5.windowMs) {
        state.speedWindowStart = now;
        state.speedHits = 0;
      }
      state.speedHits += 1;
      if (state.speedHits >= sc5.hits) {
        state.speedHits = 0;
        state.speedWindowStart = now;
        addScore(player, "speed", `${bps.toFixed(1)} b/s > ${limit.toFixed(1)}`);
      }
    }
  }

  const fc8 = dc("fly");
  if (fc8.enabled && Math.abs(vert) < 0.02 && bps < 1.5) {
    let supp = true;
    try {
      const below = player.dimension.getBlock({ x: location.x, y: location.y - 3, z: location.z });
      supp = !below || below.typeId !== "minecraft:air";
    } catch {
      supp = true;
    }
    if (!supp) {
      state.flySamples += 1;
      if (state.flySamples >= fc8.hits) {
        state.flySamples = 0;
        addScore(player, "fly", `y=${location.y.toFixed(1)} без опоры, вертикальная скорость ~0`);
      }
    } else {
      state.flySamples = 0;
    }
  }
};

const ds = (): void => {
  const config = getAcConfig();
  const now = Date.now();
  for (const [playerId, state] of stat2.entries()) {
    const elap = now - state.lastDecayAt;
    if (elap < 20_000) continue;
    state.lastDecayAt = now;
    const drop = (config.decayPerMinute * elap) / 60_000;
    state.score = Math.max(0, state.score - drop);
    const player = world.getAllPlayers().find((cand3) => cand3.id === playerId);
    if (player) gp2(player).acScore = Math.round(state.score);
  }
};

const si = (): void => {
  const config = getAcConfig();
  const players = world.getAllPlayers();
  for (const player of players) {
    const state = so3(player.id);
    state.scanOffset = (state.scanOffset + 1) % 3;
    if (state.scanOffset !== 0) continue;
    try {
      const inve = player.getComponent("minecraft:inventory");
      const container = inve?.container;
      if (!container) continue;
      for (let slot = 0; slot < container.size; slot += 1) {
        const item = container.getItem(slot);
        if (!item) continue;
        if (item.amount > config.limits.maxStackAmount || item.amount <= 0) {
          addScore(player, "stackAnomaly", `${item.typeId} x${item.amount} в слоте ${slot}`);
          audit("antidupe", "stack", player.name, `${item.typeId} x${item.amount}`);
          break;
        }
      }
    } catch {
      continue;
    }
  }
};

let init = false;

export const ia = (): void => {
  if (init) return;
  init = true;
  lac();

  world.afterEvents.entityHitEntity.subscribe((event) => {
    const atta = event.damagingEntity;
    const victim = event.hitEntity;
    if (!(atta instanceof Player) || !(victim instanceof Player)) return;
    const state = so3(atta.id);
    state.attackTimes.push(Date.now());
    rp3(atta, victim);
    ca(atta);
  });

  world.afterEvents.entityHurt.subscribe((event) => {
    if (event.hurtEntity instanceof Player) gg(event.hurtEntity.id, 1200);
  });

  world.afterEvents.playerBreakBlock.subscribe((event) => {
    const player = event.player;
    if (!player) return;
    const state = so3(player.id);
    const cfg = dc("nuke");
    const now = Date.now();
    state.breakTimes.push(now);
    prun(state.breakTimes, getAcConfig().limits.breakWindowMs);
    if (cfg.enabled && state.breakTimes.length > getAcConfig().limits.breakRatePerWindow) {
      state.breakTimes = [];
      addScore(player, "nuke", `>${getAcConfig().limits.breakRatePerWindow} блоков за ${getAcConfig().limits.breakWindowMs}мс`);
    }
  });

  world.afterEvents.playerPlaceBlock.subscribe((event) => {
    const player = event.player;
    if (!player) return;
    const state = so3(player.id);
    const config = getAcConfig();
    const now = Date.now();
    state.placeTimes.push(now);
    prun(state.placeTimes, config.limits.placeWindowMs);
    if (state.placeTimes.length > config.limits.placeRatePerWindow) {
      state.placeTimes = [];
      addScore(player, "placeRate", `>${config.limits.placeRatePerWindow} блоков за ${config.limits.placeWindowMs}мс`);
    }
  });

  world.beforeEvents.playerInteractWithBlock.subscribe((event) => {
    const player = event.player;
    if (!player) return;
    if (!icb(event.block.typeId)) return;
    const state = so3(player.id);
    const config = getAcConfig();
    state.containerTimes.push(Date.now());
    prun(state.containerTimes, config.limits.containerWindowMs);
    if (state.containerTimes.length > config.limits.containerOpsPerWindow) {
      state.containerTimes = [];
      addScore(player, "containerSpam", `>${config.limits.containerOpsPerWindow} открытий за ${config.limits.containerWindowMs}мс`);
    }
  });

  world.afterEvents.entityItemDrop.subscribe((event) => {
    const source = event.entity;
    if (!(source instanceof Player)) return;
    const state = so3(source.id);
    const config = getAcConfig();
    state.dropTimes.push(Date.now());
    prun(state.dropTimes, config.limits.entityWindowMs);
    if (state.dropTimes.length > config.limits.entityOpsPerWindow) {
      state.dropTimes = [];
      addScore(source, "entitySpam", `>${config.limits.entityOpsPerWindow} дропов за ${config.limits.entityWindowMs}мс`);
    }
  });

  world.afterEvents.playerSpawn.subscribe((event) => {
                    gg(event.player.id, 3000);
  });

  system.runTimeout(() => {
    rt2("anticheat-sample", 4, 3, () => {
      const players = world.getAllPlayers();
      if (players.length === 0) return;
      const index = system.currentTick % players.length;
      sm(players[index]);
    });
    rt2("anticheat-decay", 20, 2, ds);
    rt2("anticheat-inventory", 60, 4, si);
  }, 40);

  log.info("anticheat", "детекты активны (только скоринг и аудит)");
};

export const acScores = (): { name: string; score: number; flags: string }[] => {
  const rows: { name: string; score: number; flags: string }[] = [];
  for (const player of world.getAllPlayers()) {
    const state = stat2.get(player.id);
    if (!state || state.score <= 0) continue;
    const flags = Object.entries(gp2(player).flags)
      .map(([key, value]) => `${key}:${value}`)
      .join(" ");
    rows.push({ name: player.name, score: Math.round(state.score), flags });
  }
  return rows.sort((left, righ) => righ.score - left.score);
};

export const acRuntimeSummary = (): string[] => {
  const config = getAcConfig();
  const limits = config.limits as unknown as Record<string, number>;
  return [
    `порог=${config.threshold} затухание=${config.decayPerMinute}/мин cooldown=${Math.round(config.alertCooldownMs / 1000)}с`,
    ...Object.entries(config.detectors).map(([key, cfg]) => {
      const id = key as di3;
      const state = cfg.enabled ? "on" : "off";
      const driv = ld[id];
      if (!driv) return `${id}: ${state} weight=${cfg.weight} hits=${cfg.hits} window=${cfg.windowMs}мс`;
      const limit = limits[driv.hits] ?? "?";
      const window = driv.windowMs ? ` за ${limits[driv.windowMs] ?? "?"}мс` : "";
      return `${id}: ${state} weight=${cfg.weight} лимит ${limit}${window} (limits.${driv.hits})`;
    }),
  ];
};

export { sap, getAcConfig, rac, ld };

export const acr = (): void => {
  rac();
  log.info("anticheat", "конфиг сброшен к дефолту");
};

export const cap2 = (path: string, value: string): { ok: boolean; message: string } => {
  const result = sap(path, value);
  audit("admin", "ac-config", path, `${value} -> ${result.ok ? "ok" : "fail"}`);
  return result;
};
