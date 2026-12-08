import { Player, world } from "@minecraft/server";
import { log } from "../../kernel/logger";
import { getp } from "../../meta/profiles";
import { ann3, nnnc, gran, numd, pr2, soun, sd2, ta } from "../api";
import { EVENTS } from "../config";
import type { acti, eh, fini } from "../types";

const CONFIG = EVENTS.bountyhunt;

const pckt = (active: acti, ei: string[] = []): Player | undefined => {
  const cand = world
    .getAllPlayers()
    .filter((player) => !ei.includes(player.id))
    .map((player) => ({ player, kills: getp(player).kills }))
    .sort((left, righ) => righ.kills - left.kills);
  const qual = cand.filter((row) => row.kills >= CONFIG.minKills);
  const chos = qual.length > 0 ? qual[0].player : cand.length > 0 ? pr2(cand).player : undefined;
  if (!chos) return undefined;
  active.data.targetId = chos.id;
  active.data.targetName = chos.name;
  return chos;
};

const mt = (target: Player, active: acti): void => {
  try {
    target.addEffect("glowing", Math.round(CONFIG.glowingRefreshMs / 1000) + 5, { showParticles: false });
  } catch (error) {
    log.error("events:bounty", `glowing: ${String(error)}`);
  }
  ann3("ev.bounty.target", { player: target.name, kills: getp(target).kills });
  nnnc(target, "ev.bounty.youAreTarget", {});
};

export const be: eh = {
  id: "bountyhunt",
  minPlayers: CONFIG.minPlayers,
  defaultDurationMs: CONFIG.durationMs,

  start(active: acti): void {
    const target = pckt(active);
    ta("ev.bounty.title", undefined, "ev.bounty.subtitle");
    soun("random.orb", 1.2);
    if (!target) {
      ann3("ev.bounty.noTarget", {});
      return;
    }
    mt(target, active);
  },

  tick(active: acti, now: number): void {
    const targetId = sd2(active, "targetId");
    if (!targetId) {
      const repl = pckt(active);
      if (repl) mt(repl, active);
      return;
    }
    const target = world.getAllPlayers().find((player) => player.id === targetId);
    if (!target) {
      const repl = pckt(active, [targetId]);
      if (repl) {
        active.data.targetId = repl.id;
        active.data.targetName = repl.name;
        mt(repl, active);
      }
      return;
    }
    if (now - numd(active, "lastMarkAt") > CONFIG.glowingRefreshMs) {
      active.data.lastMarkAt = now;
      mt(target, active);
    }
  },

  onPlayerKill(active: acti, killer: Player, victim: Player): void {
    const targetId = sd2(active, "targetId");
    if (victim.id !== targetId) {
      if (killer.id === targetId) {
        ann3("ev.bounty.defended", { player: killer.name });
        const next = pckt(active, [killer.id]);
        if (next) mt(next, active);
      }
      return;
    }
    const granted = gran(active, killer, CONFIG.loot, "bounty");
    ta("ev.bounty.killed", { player: killer.name, victim: victim.name });
    soun("random.levelup", 1);
    ann3("ev.bounty.reward", { player: killer.name, victim: victim.name, granted: granted ? "да" : "нет" });
    active.data.targetId = "";
    const next = pckt(active, [killer.id, victim.id]);
    if (next) {
      mt(next, active);
      active.data.targetId = next.id;
    }
  },

  finish(active: acti, reason: fini): void {
    const targetId = sd2(active, "targetId");
    if (targetId) {
      const target = world.getAllPlayers().find((player) => player.id === targetId);
      if (target) {
        try {
          target.removeEffect("glowing");
        } catch {
          log.error("events:bounty", "снятие glowing");
        }
      }
    }
    if (reason === "timeout") ann3("ev.bounty.expired", {});
    active.data.targetId = "";
  },
};
