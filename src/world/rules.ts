import { world } from "@minecraft/server";
import { log } from "../kernel/logger";

export const awr = (): void => {
  const rule = world.gameRules;
  rule.keepInventory = false;
  rule.doDayLightCycle = true;
  rule.doWeatherCycle = true;
  rule.doFireTick = true;
  rule.doMobSpawning = true;
  rule.doMobLoot = true;
  rule.doEntityDrops = true;
  rule.doInsomnia = true;
  rule.naturalRegeneration = true;
  rule.mobGriefing = true;
  rule.fallDamage = true;
  rule.fireDamage = true;
  rule.drowningDamage = true;
  rule.freezeDamage = true;
  rule.maxCommandChainLength = 10_000;
  rule.randomTickSpeed = 1;
  rule.commandBlockOutput = false;
  rule.sendCommandFeedback = false;
  rule.showCoordinates = true;
  rule.showDeathMessages = true;
  rule.spawnRadius = 0;
  log.info("rules", "геймрулы применены");
};
