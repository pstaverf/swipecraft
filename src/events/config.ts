import type { vntd, lttb } from "./types";

const minu = 60_000;
const HOUR = 60 * minu;

export const EVENT_SCHEDULE = {
  intervalMs: 6 * HOUR,
  minPlayers: 3,
  postponeMs: 15 * minu,
  maxPostpones: 8,
  announceLead5Ms: 5 * minu,
  announceLead1Ms: minu,
  countdownStepMs: 1000,
  minPlaySecondsForRewards: 300,
  minAccountAgeMs: 10 * minu,
  rotationMemory: 3,
} as const;

export const EVENT_ORDER: vntd[] = [
  "airdrop",
  "bloodmoon",
  "koth",
  "bossraid",
  "doubleloot",
  "bountyhunt",
  "lifesteal",
];

export const aird: lttb = {
  guaranteed: [
    { item: "minecraft:netherite_ingot", amount: 1 },
    { item: "minecraft:diamond_block", amount: 2 },
  ],
  rolls: 4,
  pool: [
    { item: "minecraft:enchanted_golden_apple", min: 1, max: 2, weight: 18 },
    { item: "minecraft:totem_of_undying", min: 1, max: 1, weight: 14 },
    { item: "minecraft:elytra", min: 1, max: 1, weight: 8 },
    { item: "minecraft:netherite_scrap", min: 1, max: 3, weight: 16 },
    { item: "minecraft:diamond_block", min: 1, max: 3, weight: 20 },
    { item: "minecraft:golden_apple", min: 2, max: 4, weight: 22 },
    { item: "minecraft:experience_bottle", min: 4, max: 12, weight: 18 },
    { item: "minecraft:end_crystal", min: 1, max: 2, weight: 10 },
    { item: "minecraft:shulker_shell", min: 1, max: 2, weight: 12 },
    { item: "minecraft:netherite_upgrade_smithing_template", min: 1, max: 1, weight: 6 },
  ],
};

export const bss: lttb = {
  guaranteed: [
    { item: "minecraft:netherite_ingot", amount: 2 },
    { item: "minecraft:diamond_block", amount: 3 },
  ],
  rolls: 5,
  pool: [
    { item: "minecraft:elytra", min: 1, max: 1, weight: 10 },
    { item: "minecraft:totem_of_undying", min: 1, max: 1, weight: 16 },
    { item: "minecraft:enchanted_golden_apple", min: 1, max: 2, weight: 20 },
    { item: "minecraft:netherite_scrap", min: 2, max: 4, weight: 18 },
    { item: "minecraft:netherite_upgrade_smithing_template", min: 1, max: 1, weight: 8 },
    { item: "minecraft:experience_bottle", min: 8, max: 16, weight: 20 },
    { item: "minecraft:shulker_shell", min: 2, max: 4, weight: 14 },
  ],
};

export const kth: lttb = {
  guaranteed: [{ item: "minecraft:diamond_block", amount: 2 }],
  rolls: 3,
  pool: [
    { item: "minecraft:golden_apple", min: 3, max: 6, weight: 25 },
    { item: "minecraft:enchanted_golden_apple", min: 1, max: 1, weight: 15 },
    { item: "minecraft:experience_bottle", min: 6, max: 12, weight: 25 },
    { item: "minecraft:netherite_scrap", min: 1, max: 3, weight: 12 },
    { item: "minecraft:totem_of_undying", min: 1, max: 1, weight: 8 },
  ],
};

export const bl: lttb = {
  guaranteed: [{ item: "minecraft:golden_apple", amount: 3 }],
  rolls: 3,
  pool: [
    { item: "minecraft:diamond_block", min: 1, max: 2, weight: 25 },
    { item: "minecraft:netherite_scrap", min: 1, max: 2, weight: 20 },
    { item: "minecraft:experience_bottle", min: 4, max: 10, weight: 25 },
    { item: "minecraft:totem_of_undying", min: 1, max: 1, weight: 10 },
    { item: "minecraft:elytra", min: 1, max: 1, weight: 5 },
  ],
};

export const bbl: lttb = {
  guaranteed: [],
  rolls: 1,
  pool: [
    { item: "minecraft:iron_ingot", min: 1, max: 3, weight: 25 },
    { item: "minecraft:gold_ingot", min: 1, max: 2, weight: 20 },
    { item: "minecraft:emerald", min: 1, max: 3, weight: 20 },
    { item: "minecraft:experience_bottle", min: 1, max: 4, weight: 25 },
    { item: "minecraft:diamond", min: 1, max: 1, weight: 10 },
  ],
};

export const EVENTS = {
  airdrop: {
    minPlayers: EVENT_SCHEDULE.minPlayers,
    durationMs: 15 * minu,
    fallMs: 8000,
    minRadius: 150,
    maxRadius: 1400,
    loot: aird,
  },
  bloodmoon: {
    minPlayers: EVENT_SCHEDULE.minPlayers,
    durationMs: 20 * minu,
    waveEveryMs: 25_000,
    waveSize: 3,
    waveRadius: 24,
    spawnMinRadius: 8,
    spawnMaxRadius: 26,
    spawnAttempts: 10,
    headroom: 2,
    mobs: ["minecraft:zombie", "minecraft:skeleton", "minecraft:spider", "minecraft:husk"],
    effectDurationSec: 300,
    bonusLoot: bbl,
    bonusChance: 0.55,
    maxMobsAlive: 24,
  },
  koth: {
    minPlayers: EVENT_SCHEDULE.minPlayers,
    durationMs: 12 * minu,
    radius: 7,
    requiredSeconds: 60,
    minInsideSeconds: 20,
    decayPerSecond: 0.6,
    contestedFreeze: true,
    loot: kth,
    minRadius: 200,
    maxRadius: 900,
  },
  bossraid: {
    minPlayers: EVENT_SCHEDULE.minPlayers,
    durationMs: 20 * minu,
    entityId: "swipecraft:war_boss",
    fallbackEntityId: "minecraft:ravager",
    nameTag: "§4Владыка анархии",
    healthBoostAmplifier: 15,
    phaseThresholds: [0.66, 0.33],
    phaseEvents: ["swipecraft:phase_2", "swipecraft:phase_3"],
    minions: ["minecraft:pillager", "minecraft:vindicator"],
    minionCount: 3,
    minDamageShare: 0.05,
    minParticipationSeconds: 20,
    loot: bss,
    spawnRadius: 40,
    nearRadius: 40,
    searchRadius: 96,
    particle: "swipecraft:boss_aura",
    soundSpawn: "mob.wither.spawn",
    soundPhase: "mob.enderdragon.growl",
    soundKill: "random.levelup",
    particleEveryMs: 15_000,
    announceEveryMs: 120_000,
  },
  doubleloot: {
    minPlayers: EVENT_SCHEDULE.minPlayers,
    durationMs: 60 * minu,
    breakChance: 0.45,
    mobChance: 0.4,
    xpMultiplier: 2,
    blockBonus: {
      "minecraft:diamond_ore": "minecraft:diamond",
      "minecraft:deepslate_diamond_ore": "minecraft:diamond",
      "minecraft:emerald_ore": "minecraft:emerald",
      "minecraft:deepslate_emerald_ore": "minecraft:emerald",
      "minecraft:gold_ore": "minecraft:raw_gold",
      "minecraft:deepslate_gold_ore": "minecraft:raw_gold",
      "minecraft:iron_ore": "minecraft:raw_iron",
      "minecraft:deepslate_iron_ore": "minecraft:raw_iron",
      "minecraft:ancient_debris": "minecraft:netherite_scrap",
      "minecraft:lapis_ore": "minecraft:lapis_lazuli",
      "minecraft:deepslate_lapis_ore": "minecraft:lapis_lazuli",
      "minecraft:redstone_ore": "minecraft:redstone",
      "minecraft:deepslate_redstone_ore": "minecraft:redstone",
      "minecraft:coal_ore": "minecraft:coal",
      "minecraft:deepslate_coal_ore": "minecraft:coal",
      "minecraft:copper_ore": "minecraft:raw_copper",
    } as Record<string, string>,
    mobBonusItem: "minecraft:experience_bottle",
  },
  bountyhunt: {
    minPlayers: EVENT_SCHEDULE.minPlayers,
    durationMs: 30 * minu,
    minKills: 1,
    glowingRefreshMs: 20_000,
    loot: bl,
  },
  lifesteal: {
    minPlayers: EVENT_SCHEDULE.minPlayers,
    durationMs: 60 * minu,
    maxLevel: 6,
    minLevel: -3,
    heartsToHp: 2,
    baseHp: 20,
    floorHp: 6,
    effectRefreshMs: 20_000,
    guardTicks: 40,
    keepBetweenEvents: true,
    soundSteal: "random.orb",
  },
} as const;

export const el: Record<vntd, { ru: string; en: string }> = {
  airdrop: { ru: "Аирдроп", en: "Airdrop" },
  bloodmoon: { ru: "Кровавая луна", en: "Blood moon" },
  koth: { ru: "Царь горы", en: "King of the hill" },
  bossraid: { ru: "Босс-рейд", en: "Boss raid" },
  doubleloot: { ru: "Двойной лут", en: "Double loot" },
  bountyhunt: { ru: "Охота за головами", en: "Bounty hunt" },
  lifesteal: { ru: "Lifesteal-час", en: "Lifesteal hour" },
};
