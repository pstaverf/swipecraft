import { Entity, Player, world } from "@minecraft/server";
import { log } from "../../kernel/logger";
import { rt2 } from "../../kernel/ticker";
import { gm2, md3 } from "../../meta/balances";
import { metaOf } from "../../meta/economy";
import { anno2, at2, sa2, ta } from "../api";
import { even } from "../config";
import type { ae2, eh, fr2 } from "../types";

const conf3 = even.lifesteal;

export const lch = (hearts: number): number =>
  Math.max(conf3.floorHp, conf3.baseHp + hearts * conf3.heartsToHp);

export const lmh3 = (hearts: number): number =>
  hearts > 0 ? conf3.baseHp + hearts * conf3.heartsToHp : conf3.baseHp;

const ho2 = (player: Player): number => metaOf(player).hearts;

const hoi = (playerId: string): number => gm2(playerId, "").hearts;

const es2 = (active?: ae2): number => {
  if (!active) return conf3.effectRefreshMs / 1000 + 30;
  return Math.max(30, Math.round((active.endsAt - Date.now()) / 1000) + 15);
};

const at5 = (player: Player, active?: ae2): void => {
  const hearts = ho2(player);
  try {
    player.removeEffect("health_boost");
    if (hearts > 0) {
      player.addEffect("health_boost", es2(active), {
        amplifier: Math.min(conf3.maxLevel, hearts) - 1,
        showParticles: false,
      });
    }
    const heal2 = player.getComponent("minecraft:health");
    if (!heal2) return;
    const cap = lch(hearts);
    if (hearts < 0 && heal2.currentValue > cap) {
      const exce = heal2.currentValue - cap;
      if (exce > 0) player.applyDamage(exce);
    }
  } catch (error) {
    log.debug("events:lifesteal", `применение: ${String(error)}`);
  }
};

const sh = (player: Player, value: number): number => {
  const meta = metaOf(player);
  const clam = Math.max(conf3.minLevel, Math.min(conf3.maxLevel, value));
  meta.hearts = clam;
  meta.updatedAt = Date.now();
  md3(player.id);
  return clam;
};

const heal = (player: Player, amount: number): void => {
  try {
    player.addEffect("instant_health", 1, { amplifier: Math.max(0, Math.ceil(amount / 4) - 1), showParticles: false });
  } catch (error) {
    log.debug("events:lifesteal", `лечение: ${String(error)}`);
  }
};

const stea = (killer: Player, victim: Player, active: ae2): void => {
  const kl = sh(killer, ho2(killer) + 1);
  const vl = sh(victim, ho2(victim) - 1);
  at5(killer, active);
  heal(killer, conf3.heartsToHp);
  anno2("ev.lifesteal.steal", {
    killer: killer.name,
    victim: victim.name,
    level: kl,
    max: conf3.maxLevel,
    hp: lch(kl),
  });
  at2(killer, "ev.lifesteal.gain", { level: kl, max: conf3.maxLevel });
  at2(victim, "ev.lifesteal.lose", { level: vl, hp: lch(vl) });
  sa2(conf3.soundSteal, 1.3);
};

const dp2 = (victim: Player, active: ae2): void => {
  const level = sh(victim, ho2(victim) - 1);
  at5(victim, active);
  at2(victim, "ev.lifesteal.death", { level, hp: lch(level) });
};

let gr = false;

export const ilg = (): void => {
  if (gr) return;
  gr = true;
  rt2("lifesteal-guard", conf3.guardTicks, 4, () => {
    for (const player of world.getAllPlayers()) {
      if (hoi(player.id) === 0) continue;
      at5(player, undefined);
    }
  });
  log.info("events:lifesteal", `страж сердец: каждые ${conf3.guardTicks} тиков`);
};

export const le: eh = {
  id: "lifesteal",
  minPlayers: conf3.minPlayers,
  defaultDurationMs: conf3.durationMs,

  start(active: ae2): void {
    for (const player of world.getAllPlayers()) {
      sh(player, 0);
      at5(player, active);
    }
    active.data.lastRefreshAt = Date.now();
    ta("ev.lifesteal.title", undefined, "ev.lifesteal.subtitle");
    anno2("ev.lifesteal.announce", {
      minutes: Math.round(conf3.durationMs / 60_000),
      max: conf3.maxLevel,
      min: conf3.minLevel,
      hpPlus: lch(conf3.maxLevel),
      floor: conf3.floorHp,
    });
  },

  resume(active: ae2): void {
    for (const player of world.getAllPlayers()) at5(player, active);
    active.data.lastRefreshAt = Date.now();
    anno2("ev.lifesteal.resume", { max: conf3.maxLevel });
  },

  tick(active: ae2, now: number): void {
    if (now - nr2(active) < conf3.effectRefreshMs) return;
    active.data.lastRefreshAt = now;
    for (const player of world.getAllPlayers()) at5(player, active);
  },

  onEntityDie(active: ae2, entity: Entity, killer: Player | undefined): void {
    if (!(entity instanceof Player)) return;
    const victim = entity;
    if (killer && killer.id !== victim.id) {
      stea(killer, victim, active);
      return;
    }
    dp2(victim, active);
  },

  finish(active: ae2, reason: fr2): void {
    for (const player of world.getAllPlayers()) {
      try {
        player.removeEffect("health_boost");
      } catch {
        continue;
      }
      if (!conf3.keepBetweenEvents) sh(player, 0);
      if (ho2(player) < 0) {
        try {
          const heal2 = player.getComponent("minecraft:health");
          const cap = lch(ho2(player));
          if (heal2 && heal2.currentValue > cap) player.applyDamage(heal2.currentValue - cap);
        } catch {
          continue;
        }
      }
      if (ho2(player) !== 0) {
        at2(player, "ev.lifesteal.kept", { level: ho2(player), hp: lch(ho2(player)) });
      }
    }
    if (reason === "timeout" || reason === "completed" || reason === "manual") {
      ta("ev.lifesteal.end", undefined);
    }
  },
};

const nr2 = (active: ae2): number => {
  const value = active.data.lastRefreshAt;
  return typeof value === "number" ? value : 0;
};
