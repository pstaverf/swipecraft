import { Entity, ItemStack, Player, Vector3 } from "@minecraft/server";
import { log } from "../../kernel/logger";
import { ann3, soun, ta } from "../api";
import { EVENTS } from "../config";
import { gs } from "../loot";
import type { acti, eh, fini } from "../types";

const CONFIG = EVENTS.doubleloot;

export const de: eh = {
  id: "doubleloot",
  minPlayers: CONFIG.minPlayers,
  defaultDurationMs: CONFIG.durationMs,

  start(active: acti): void {
    active.data.bonusItems = 0;
    ta("ev.double.title", undefined, "ev.double.subtitle");
    soun("random.orb", 1.1);
    ann3("ev.double.announce", { minutes: Math.round(CONFIG.durationMs / 60_000) });
  },

  tick(): void {
    return;
  },

  onPlayerBreakBlock(active: acti, player: Player, bti: string, location: Vector3): void {
    const item = CONFIG.blockBonus[bti];
    if (!item) return;
    if (Math.random() > CONFIG.breakChance) return;
    try {
      gs(player, [new ItemStack(item, 1)]);
      player.dimension.spawnXp(location, 2 * CONFIG.xpMultiplier);
      active.data.bonusItems = Number(active.data.bonusItems ?? 0) + 1;
    } catch (error) {
      log.error("events:double", `бонус ${item}: ${String(error)}`);
    }
  },

  onEntityDie(active: acti, entity: Entity, killer: Player | undefined): void {
    if (!killer) return;
    if (entity instanceof Player) return;
    if (Math.random() > CONFIG.mobChance) return;
    try {
      gs(killer, [new ItemStack(CONFIG.mobBonusItem, 1)]);
      killer.dimension.spawnXp(entity.location, 3 * CONFIG.xpMultiplier);
    } catch (error) {
      log.error("events:double", `моб-бонус: ${String(error)}`);
    }
  },

  finish(active: acti, reason: fini): void {
    if (reason === "timeout" || reason === "completed" || reason === "recover") {
      ta("ev.double.end", undefined);
      ann3("ev.double.total", { count: Number(active.data.bonusItems ?? 0) });
    }
    soun("random.orb", 0.7);
  },
};
