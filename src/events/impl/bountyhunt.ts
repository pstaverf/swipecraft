import { Player, world } from "@minecraft/server";
import { log } from "../../kernel/logger";
import { gp2 } from "../../meta/profiles";
import { anno2, at2, gl3, nd2, pr5, sa2, sd5, ta } from "../api";
import { even } from "../config";
import type { ae2, eh, fr2 } from "../types";

const conf3 = even.bountyhunt;

const pt2 = (active: ae2, ei: string[] = []): Player | undefined => {
  const cand2 = world
    .getAllPlayers()
    .filter((player) => !ei.includes(player.id))
    .map((player) => ({ player, kills: gp2(player).kills }))
    .sort((left, righ) => righ.kills - left.kills);
  const qual = cand2.filter((row) => row.kills >= conf3.minKills);
  const chos = qual.length > 0 ? qual[0].player : cand2.length > 0 ? pr5(cand2).player : undefined;
  if (!chos) return undefined;
  active.data.targetId = chos.id;
  active.data.targetName = chos.name;
  return chos;
};

const mt2 = (target: Player, active: ae2): void => {
  try {
    target.addEffect("glowing", Math.round(conf3.glowingRefreshMs / 1000) + 5, { showParticles: false });
  } catch (error) {
    log.error("events:bounty", `glowing: ${String(error)}`);
  }
  anno2("ev.bounty.target", { player: target.name, kills: gp2(target).kills });
  at2(target, "ev.bounty.youAreTarget", {});
};

export const be: eh = {
  id: "bountyhunt",
  minPlayers: conf3.minPlayers,
  defaultDurationMs: conf3.durationMs,

  start(active: ae2): void {
    const target = pt2(active);
    ta("ev.bounty.title", undefined, "ev.bounty.subtitle");
    sa2("random.orb", 1.2);
    if (!target) {
      anno2("ev.bounty.noTarget", {});
      return;
    }
    mt2(target, active);
  },

  tick(active: ae2, now: number): void {
    const targetId = sd5(active, "targetId");
    if (!targetId) {
      const repl = pt2(active);
      if (repl) mt2(repl, active);
      return;
    }
    const target = world.getAllPlayers().find((player) => player.id === targetId);
    if (!target) {
      const repl = pt2(active, [targetId]);
      if (repl) {
        active.data.targetId = repl.id;
        active.data.targetName = repl.name;
        mt2(repl, active);
      }
      return;
    }
    if (now - nd2(active, "lastMarkAt") > conf3.glowingRefreshMs) {
      active.data.lastMarkAt = now;
      mt2(target, active);
    }
  },

  onPlayerKill(active: ae2, killer: Player, victim: Player): void {
    const targetId = sd5(active, "targetId");
    if (victim.id !== targetId) {
      if (killer.id === targetId) {
        anno2("ev.bounty.defended", { player: killer.name });
        const next = pt2(active, [killer.id]);
        if (next) mt2(next, active);
      }
      return;
    }
    const granted = gl3(active, killer, conf3.loot, "bounty");
    ta("ev.bounty.killed", { player: killer.name, victim: victim.name });
    sa2("random.levelup", 1);
    anno2("ev.bounty.reward", { player: killer.name, victim: victim.name, granted: granted ? "да" : "нет" });
    active.data.targetId = "";
    const next = pt2(active, [killer.id, victim.id]);
    if (next) {
      mt2(next, active);
      active.data.targetId = next.id;
    }
  },

  finish(active: ae2, reason: fr2): void {
    const targetId = sd5(active, "targetId");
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
    if (reason === "timeout") anno2("ev.bounty.expired", {});
    active.data.targetId = "";
  },
};
