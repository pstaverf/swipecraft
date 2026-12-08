import { DisplaySlotId, ObjectiveSortOrder, Player, world } from "@minecraft/server";
import { CONFIG } from "../config";
import { t } from "../kernel/i18n";
import { log } from "../kernel/logger";
import { am } from "../meta/balances";
import { bala, getTunables, metaOf } from "../meta/economy";
import { bestRankOf } from "../meta/ranks";
import { playStats } from "../meta/profiles";
import { ce, nxtv } from "../events/manager";
import "./messages";

const manualOff = new Set<string>();
const lb2 = new Map<string, string>();
let barWrites = 0;
let sidebarWrites = 0;
let sb = "";
let sidebarShown = false;
let cursor = 0;

const barDuration = (seconds: number): string => {
  const total = Math.max(0, Math.floor(seconds));
  if (total < 60) return `${total}с`;
  const minutes = Math.floor(total / 60);
  if (minutes < 60) return `${minutes}м`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}ч ${minutes % 60}м`;
  return `${Math.floor(hours / 24)}д ${hours % 24}ч`;
};

const group = (value: number): string => Math.max(0, Math.floor(value)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ");

const parts = (player: Player): string[] => {
  const meta = metaOf(player);
  const rank = bestRankOf(player);
  const play = playStats(player);
  return [
    `§6${t(player, "hud.rank")}§7: §f${rank ? rank.label : t(player, "hud.rank.none")}`,
    `§e${t(player, "hud.balance")}§7: §f${group(meta.coins)}`,
    `§a${t(player, "hud.today")}§7: §f${barDuration(play.todaySeconds)}`,
    `§7${t(player, "hud.total")}§7: §f${barDuration(play.totalSeconds)}`,
  ];
};

export const hudLine = (player: Player): string => parts(player).join(" §8· §7");

export const hbef = (player: Player): boolean => getTunables().hudBarEnabled && !manualOff.has(player.id);

export const hsef = (): boolean => getTunables().hudSidebarEnabled && sb.length === 0;

export const hudBarText = (player: Player): string => (hbef(player) ? hudLine(player) : "");

const wrtb = (player: Player, text: string, force = false): boolean => {
  if (!force && (lb2.get(player.id) ?? "") === text) return false;
  try {
    player.onScreenDisplay.setActionBar(text);
  } catch (error) {
        log.debug("hud", `action bar ${player.name}: ${String(error)}`);
    return false;
  }
  lb2.set(player.id, text);
  barWrites += 1;
  return true;
};

export const refreshHudBar = (): number => {
  const players = world.getAllPlayers();
  if (players.length === 0) {
    lb2.clear();
    return 0;
  }
  const limit = Math.min(players.length, Math.max(1, CONFIG.hud.budget));
  let written = 0;
  for (let index = 0; index < limit; index += 1) {
    const player = players[(cursor + index) % players.length];
    if (wrtb(player, hudBarText(player))) written += 1;
  }
  cursor = (cursor + limit) % players.length;
  return written;
};

const sidebarObjective = () => {
  const scoreboard = world.scoreboard;
  const exis = scoreboard.getObjective(CONFIG.hud.sidebarObjective);
  if (exis) return exis;
  return scoreboard.addObjective(CONFIG.hud.sidebarObjective, CONFIG.hud.sidebarTitle);
};

export const hudSidebarRows = (): { label: string; score: number }[] => {
  const top: { name: string; coins: number }[] = [];
  for (const [, record] of Object.entries(am())) {
    if (record.coins > 0) top.push({ name: record.name, coins: record.coins });
  }
  for (const player of world.getAllPlayers()) {
    const live = bala(player);
    const row = top.find((entry) => entry.name === player.name);
    if (row) row.coins = live;
    else top.push({ name: player.name, coins: live });
  }
  top.sort((left, righ) => righ.coins - left.coins || left.name.localeCompare(righ.name));
  const plcs = ["§6", "§e", "§b", "§7", "§8"];
  const rows: { label: string; score: number }[] = top
    .slice(0, Math.max(0, CONFIG.hud.sidebarRows))
    .map((row, index) => ({ label: `${plcs[index] ?? "§8"}${index + 1}. §f${row.name}`, score: row.coins }));
  rows.push({ label: `§a${t(undefined, "hud.online")}`, score: world.getAllPlayers().length });
  const active = ce();
  const now = Date.now();
  if (active) {
    rows.push({ label: `§6${t(undefined, "hud.event.running", { name: active.id })}`, score: Math.max(0, Math.round((active.endsAt - now) / 1000)) });
  } else {
    const planned = nxtv();
    rows.push({ label: `§b${t(undefined, "hud.event.next", { name: planned.id })}`, score: Math.max(0, Math.round((planned.at - now) / 60_000)) });
  }
  return rows;
};

export const refreshHudSidebar = (): void => {
  if (!getTunables().hudSidebarEnabled) {
            if (sidebarShown) clearSidebar();
    sidebarShown = false;
    return;
  }
  if (sb.length > 0) return;
  try {
    const objective = sidebarObjective();
    const rows = hudSidebarRows();
    const want = new Set<string>();
    for (const row of rows) {
      want.add(row.label);
      objective.setScore(row.label, row.score);
    }
            world.scoreboard.setObjectiveAtDisplaySlot(DisplaySlotId.Sidebar, { objective, sortOrder: ObjectiveSortOrder.Descending });
    sidebarShown = true;
    for (const participant of objective.getParticipants()) {
      const label = participant.displayName ?? "";
      if (!want.has(label)) objective.removeParticipant(label);
    }
    sidebarWrites += 1;
  } catch (error) {
            sb = String(error);
    log.warn("hud", `сайдбар выключен: ${sb}`);
  }
};

const clearSidebar = (): void => {
  try {
    world.scoreboard.clearObjectiveAtDisplaySlot(DisplaySlotId.Sidebar);
  } catch (error) {
    log.debug("hud", `clear sidebar: ${String(error)}`);
  }
};

export const setHudBar = (player: Player, on: boolean): { key: string; params: Record<string, string | number> } => {
  if (!on) {
    manualOff.add(player.id);
    wrtb(player, "", true);
    return { key: "hud.bar.off", params: {} };
  }
  manualOff.delete(player.id);
  if (!getTunables().hudBarEnabled) {
    wrtb(player, "", true);
    return { key: "hud.bar.gated", params: {} };
  }
  const line = hudLine(player);
  wrtb(player, line, true);
  return { key: "hud.bar.on", params: { line } };
};

export const fh = (playerId: string): void => {
  manualOff.delete(playerId);
  lb2.delete(playerId);
};

export const hsl = (player: Player): string[] => [
  `${t(player, "hud.status.bar")}: ${hbef(player) ? t(player, "hud.on") : t(player, "hud.off")}`,
  `${t(player, "hud.status.sidebar")}: ${hsef() ? t(player, "hud.on") : sb.length > 0 ? t(player, "hud.broken") : t(player, "hud.off")}`,
  ...parts(player),
];

export const hal = (player: Player): string =>
  t(player, "admin.world.hud.line", {
    bar: getTunables().hudBarEnabled ? t(player, "admin.world.on") : t(player, "admin.world.off"),
    sidebar: sb.length > 0 ? t(player, "hud.broken") : getTunables().hudSidebarEnabled ? t(player, "admin.world.on") : t(player, "admin.world.off"),
  });

export const hudProbe = (): {
  barWrites: number;
  sidebarWrites: number;
  broken: string;
  manualOff: string[];
  lastText: [string, string][];
} => ({
  barWrites,
  sidebarWrites,
  broken: sb,
  manualOff: [...manualOff],
  lastText: [...lb2.entries()],
});

export const rht = (register: (name: string, ticks: number, budget: number, fn: () => void) => void): void => {
  register("hud-bar", CONFIG.hud.everyTicks, CONFIG.hud.budget, () => {
    const written = refreshHudBar();
    if (written > 0) log.debug("hud", `строк обновлено: ${written}`);
  });
  register("hud-sidebar", CONFIG.hud.sidebarEveryTicks, 3, () => {
    refreshHudSidebar();
  });
};
