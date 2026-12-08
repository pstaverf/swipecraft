import { Entity, ItemStack, Player, Vector3 } from "@minecraft/server";
import { log } from "../../kernel/logger";
import { anno2, sa2, ta } from "../api";
import { even } from "../config";
import { gs } from "../loot";
import type { ae2, eh, fr2 } from "../types";

const conf3 = even.doubleloot;

export const de: eh = {
  id: "doubleloot",
  minPlayers: conf3.minPlayers,
  defaultDurationMs: conf3.durationMs,

  start(active: ae2): void {
    active.data.bonusItems = 0;
    ta("ev.double.title", undefined, "ev.double.subtitle");
    sa2("random.orb", 1.1);
    anno2("ev.double.announce", { minutes: Math.round(conf3.durationMs / 60_000) });
  },

  tick(): void {
    return;
  },

  onPlayerBreakBlock(active: ae2, player: Player, bti: string, location: Vector3): void {
    const item = conf3.blockBonus[bti];
    if (!item) return;
    if (Math.random() > conf3.breakChance) return;
    try {
      gs(player, [new ItemStack(item, 1)]);
      player.dimension.spawnXp(location, 2 * conf3.xpMultiplier);
      active.data.bonusItems = Number(active.data.bonusItems ?? 0) + 1;
    } catch (error) {
      log.error("events:double", `бонус ${item}: ${String(error)}`);
    }
  },

  onEntityDie(active: ae2, entity: Entity, killer: Player | undefined): void {
    if (!killer) return;
    if (entity instanceof Player) return;
    if (Math.random() > conf3.mobChance) return;
    try {
      gs(killer, [new ItemStack(conf3.mobBonusItem, 1)]);
      killer.dimension.spawnXp(entity.location, 3 * conf3.xpMultiplier);
    } catch (error) {
      log.error("events:double", `моб-бонус: ${String(error)}`);
    }
  },

  finish(active: ae2, reason: fr2): void {
    if (reason === "timeout" || reason === "completed" || reason === "recover") {
      ta("ev.double.end", undefined);
      anno2("ev.double.total", { count: Number(active.data.bonusItems ?? 0) });
    }
    sa2("random.orb", 0.7);
  },
};
