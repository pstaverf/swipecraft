import { Entity, Player, world } from "@minecraft/server";
import { log } from "../../kernel/logger";
import { regi } from "../../kernel/ticker";
import { getMeta, markDirty } from "../../meta/balances";
import { metaOf } from "../../meta/economy";
import { ann3, nnnc, soun, ta } from "../api";
import { EVENTS } from "../config";
import type { acti, eh, fini } from "../types";

const CONFIG = EVENTS.lifesteal;

export const lch = (hearts: number): number =>
  Math.max(CONFIG.floorHp, CONFIG.baseHp + hearts * CONFIG.heartsToHp);

export const life = (hearts: number): number =>
  hearts > 0 ? CONFIG.baseHp + hearts * CONFIG.heartsToHp : CONFIG.baseHp;

const hear = (player: Player): number => metaOf(player).hearts;

const hoi = (playerId: string): number => getMeta(playerId, "").hearts;

const es = (active?: acti): number => {
  if (!active) return CONFIG.effectRefreshMs / 1000 + 30;
  return Math.max(30, Math.round((active.endsAt - Date.now()) / 1000) + 15);
};

const pplt = (player: Player, active?: acti): void => {
  const hearts = hear(player);
  try {
    player.removeEffect("health_boost");
    if (hearts > 0) {
      player.addEffect("health_boost", es(active), {
        amplifier: Math.min(CONFIG.maxLevel, hearts) - 1,
        showParticles: false,
      });
    }
    const health = player.getComponent("minecraft:health");
    if (!health) return;
    const cap = lch(hearts);
    if (hearts < 0 && health.currentValue > cap) {
      const xcss = health.currentValue - cap;
      if (xcss > 0) player.applyDamage(xcss);
    }
  } catch (error) {
    log.debug("events:lifesteal", `применение: ${String(error)}`);
  }
};

const sh = (player: Player, value: number): number => {
  const meta = metaOf(player);
  const clam = Math.max(CONFIG.minLevel, Math.min(CONFIG.maxLevel, value));
  meta.hearts = clam;
  meta.updatedAt = Date.now();
  markDirty(player.id);
  return clam;
};

const heal = (player: Player, amount: number): void => {
  try {
    player.addEffect("instant_health", 1, { amplifier: Math.max(0, Math.ceil(amount / 4) - 1), showParticles: false });
  } catch (error) {
    log.debug("events:lifesteal", `лечение: ${String(error)}`);
  }
};

const stea = (killer: Player, victim: Player, active: acti): void => {
  const kl = sh(killer, hear(killer) + 1);
  const vl = sh(victim, hear(victim) - 1);
  pplt(killer, active);
  heal(killer, CONFIG.heartsToHp);
  ann3("ev.lifesteal.steal", {
    killer: killer.name,
    victim: victim.name,
    level: kl,
    max: CONFIG.maxLevel,
    hp: lch(kl),
  });
  nnnc(killer, "ev.lifesteal.gain", { level: kl, max: CONFIG.maxLevel });
  nnnc(victim, "ev.lifesteal.lose", { level: vl, hp: lch(vl) });
  soun(CONFIG.soundSteal, 1.3);
};

const dp = (victim: Player, active: acti): void => {
  const level = sh(victim, hear(victim) - 1);
  pplt(victim, active);
  nnnc(victim, "ev.lifesteal.death", { level, hp: lch(level) });
};

let gr = false;

export const ilg = (): void => {
  if (gr) return;
  gr = true;
  regi("lifesteal-guard", CONFIG.guardTicks, 4, () => {
    for (const player of world.getAllPlayers()) {
      if (hoi(player.id) === 0) continue;
      pplt(player, undefined);
    }
  });
  log.info("events:lifesteal", `страж сердец: каждые ${CONFIG.guardTicks} тиков`);
};

export const le: eh = {
  id: "lifesteal",
  minPlayers: CONFIG.minPlayers,
  defaultDurationMs: CONFIG.durationMs,

  start(active: acti): void {
    for (const player of world.getAllPlayers()) {
      sh(player, 0);
      pplt(player, active);
    }
    active.data.lastRefreshAt = Date.now();
    ta("ev.lifesteal.title", undefined, "ev.lifesteal.subtitle");
    ann3("ev.lifesteal.announce", {
      minutes: Math.round(CONFIG.durationMs / 60_000),
      max: CONFIG.maxLevel,
      min: CONFIG.minLevel,
      hpPlus: lch(CONFIG.maxLevel),
      floor: CONFIG.floorHp,
    });
  },

  resume(active: acti): void {
    for (const player of world.getAllPlayers()) pplt(player, active);
    active.data.lastRefreshAt = Date.now();
    ann3("ev.lifesteal.resume", { max: CONFIG.maxLevel });
  },

  tick(active: acti, now: number): void {
    if (now - numr(active) < CONFIG.effectRefreshMs) return;
    active.data.lastRefreshAt = now;
    for (const player of world.getAllPlayers()) pplt(player, active);
  },

  onEntityDie(active: acti, entity: Entity, killer: Player | undefined): void {
    if (!(entity instanceof Player)) return;
    const victim = entity;
    if (killer && killer.id !== victim.id) {
      stea(killer, victim, active);
      return;
    }
    dp(victim, active);
  },

  finish(active: acti, reason: fini): void {
    for (const player of world.getAllPlayers()) {
      try {
        player.removeEffect("health_boost");
      } catch {
        continue;
      }
      if (!CONFIG.keepBetweenEvents) sh(player, 0);
      if (hear(player) < 0) {
        try {
          const health = player.getComponent("minecraft:health");
          const cap = lch(hear(player));
          if (health && health.currentValue > cap) player.applyDamage(health.currentValue - cap);
        } catch {
          continue;
        }
      }
      if (hear(player) !== 0) {
        nnnc(player, "ev.lifesteal.kept", { level: hear(player), hp: lch(hear(player)) });
      }
    }
    if (reason === "timeout" || reason === "completed" || reason === "manual") {
      ta("ev.lifesteal.end", undefined);
    }
  },
};

const numr = (active: acti): number => {
  const value = active.data.lastRefreshAt;
  return typeof value === "number" ? value : 0;
};
