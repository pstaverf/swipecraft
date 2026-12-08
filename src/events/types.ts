import { Entity, Player, Vector3 } from "@minecraft/server";

export type vntd =
  | "airdrop"
  | "bloodmoon"
  | "koth"
  | "bossraid"
  | "doubleloot"
  | "bountyhunt"
  | "lifesteal";

export type fini = "timeout" | "manual" | "recover" | "empty" | "completed" | "crash";

export interface acti {
  id: vntd;
  startedAt: number;
  endsAt: number;
  manual: boolean;
  data: Record<string, unknown>;
}

export interface eh {
  id: vntd;
  minPlayers: number;
  defaultDurationMs: number;
  start(active: acti): void;
  resume?(active: acti): void;
  tick(active: acti, now: number): void;
  finish(active: acti, reason: fini): void;
  onPlayerKill?(active: acti, killer: Player, victim: Player): void;
  onEntityDie?(active: acti, entity: Entity, killer: Player | undefined): void;
  onEntityHurt?(active: acti, entity: Entity, atta: Player, damage: number): void;
  onPlayerBreakBlock?(active: acti, player: Player, bti: string, location: Vector3): void;
}

export interface pend {
  playerId: string;
  playerName: string;
  event: vntd;
  reason: string;
  at: number;
}

export interface pe {
  history: vntd[];
  nextAt: number;
  planned: vntd;
  postponed: number;
  active?: acti;
  announced5: number;
  announced1: number;
  emptySince: number;
  lastFinishedAt: number;
  pending: pend[];
}

export interface ltnt {
  item: string;
  min: number;
  max: number;
  weight: number;
}

export interface lttb {
  guaranteed: { item: string; amount: number }[];
  rolls: number;
  pool: ltnt[];
}
