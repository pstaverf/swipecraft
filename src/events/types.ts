import { Entity, Player, Vector3 } from "@minecraft/server";

export type ei5 =
  | "airdrop"
  | "bloodmoon"
  | "koth"
  | "bossraid"
  | "doubleloot"
  | "bountyhunt"
  | "lifesteal";

export type fr2 = "timeout" | "manual" | "recover" | "empty" | "completed" | "crash";

export interface ae2 {
  id: ei5;
  startedAt: number;
  endsAt: number;
  manual: boolean;
  data: Record<string, unknown>;
}

export interface eh {
  id: ei5;
  minPlayers: number;
  defaultDurationMs: number;
  start(active: ae2): void;
  resume?(active: ae2): void;
  tick(active: ae2, now: number): void;
  finish(active: ae2, reason: fr2): void;
  onPlayerKill?(active: ae2, killer: Player, victim: Player): void;
  onEntityDie?(active: ae2, entity: Entity, killer: Player | undefined): void;
  onEntityHurt?(active: ae2, entity: Entity, atta: Player, damage: number): void;
  onPlayerBreakBlock?(active: ae2, player: Player, bti: string, location: Vector3): void;
}

export interface pr3 {
  playerId: string;
  playerName: string;
  event: ei5;
  reason: string;
  at: number;
}

export interface pe {
  history: ei5[];
  nextAt: number;
  planned: ei5;
  postponed: number;
  active?: ae2;
  announced5: number;
  announced1: number;
  emptySince: number;
  lastFinishedAt: number;
  pending: pr3[];
}

export interface le2 {
  item: string;
  min: number;
  max: number;
  weight: number;
}

export interface lt2 {
  guaranteed: { item: string; amount: number }[];
  rolls: number;
  pool: le2[];
}
