import { Entity, Player, world } from "@minecraft/server";
import { sk2 } from "../config";
import { raw } from "../kernel/i18n";
import { log } from "../kernel/logger";
import { rt2 } from "../kernel/ticker";
import { fd2 } from "../kernel/util";
import { lwj, swj } from "../kernel/store";
import { audit, na } from "../security/audit";
import { anno2, at2, sa2, tan } from "./api";
import { el, eo, es } from "./config";
import "./messages";
import { ae } from "./impl/airdrop";
import { be2 } from "./impl/bloodmoon";
import { be3 } from "./impl/bossraid";
import { be } from "./impl/bountyhunt";
import { de } from "./impl/doubleloot";
import { ke } from "./impl/koth";
import { ilg, le } from "./impl/lifesteal";
import { fpf, lp2, pc2, pq } from "./pending";
import type { ae2, eh, ei5, fr2, pe } from "./types";

const hand: Record<ei5, eh> = {
  airdrop: ae,
  bloodmoon: be2,
  koth: ke,
  bossraid: be3,
  doubleloot: de,
  bountyhunt: be,
  lifesteal: le,
};

const egm = 5 * 60_000;

let state: pe = {
  history: [],
  nextAt: 0,
  planned: "airdrop",
  postponed: 0,
  announced5: 0,
  announced1: 0,
  emptySince: 0,
  lastFinishedAt: 0,
  pending: [],
};

let init = false;

export const ei2: ei5[] = eo;

export const iei = (value: string): value is ei5 => (eo as string[]).includes(value);

export const en4 = (id: ei5): string => `${el[id].ru} / ${el[id].en}`;

const pers = (): void => {
  state.pending = pq().slice(-200);
  swj(sk2.events, state);
};

const pp2 = (): ei5 => {
  const rece2 = state.history.slice(-es.rotationMemory);
  const pool = eo.filter((id) => !rece2.includes(id));
  const last = state.history[state.history.length - 1];
  const source = pool.length > 0 ? pool : eo.filter((id) => id !== last);
  const list = source.length > 0 ? source : eo;
  return list[Math.floor(Math.random() * list.length)];
};

const fa = (reason: fr2, actor: string): void => {
  const active = state.active;
  if (!active) return;
  const handler = hand[active.id];
  try {
    handler.finish(active, reason);
  } catch (error) {
    log.error("events", `finish ${active.id}: ${String(error)}`);
  }
  state.history.push(active.id);
  if (state.history.length > 12) state.history = state.history.slice(-12);
  state.lastFinishedAt = Date.now();
  state.active = undefined;
  state.nextAt = Date.now() + es.intervalMs;
  state.planned = pp2();
  state.postponed = 0;
  state.announced5 = 0;
  state.announced1 = 0;
  state.emptySince = 0;
  audit(actor, `event-finish:${reason}`, active.id, `длительность ${Math.round((Date.now() - active.startedAt) / 1000)}с`);
  pers();
};

export const se3 = (id: ei5, manual: boolean, actor: string): string => {
  if (!iei(id)) return raw("ru", "ev.admin.unknown", { id });
  if (state.active) {
    if (state.active.id === id) return `Ивент ${en4(id)} уже идёт`;
    fa("manual", actor);
  }
  const handler = hand[id];
  const now = Date.now();
  const active: ae2 = {
    id,
    startedAt: now,
    endsAt: now + handler.defaultDurationMs,
    manual,
    data: {},
  };
  state.active = active;
  state.announced5 = 0;
  state.announced1 = 0;
  state.emptySince = 0;
  try {
    handler.start(active);
  } catch (error) {
    log.error("events", `start ${id}: ${String(error)}`);
    state.active = undefined;
    pers();
    return `Ошибка запуска ${en4(id)}: ${String(error)}`;
  }
  audit(actor, manual ? "event-start-manual" : "event-start", id, `до ${new Date(active.endsAt).toISOString()}`);
  pers();
  return `Запущен ивент ${en4(id)} (${manual ? "вручную" : "по расписанию"})`;
};

export const se4 = (actor: string): string => {
  if (!state.active) return raw("ru", "ev.admin.none", {});
  const id = state.active.id;
  fa("manual", actor);
  anno2("ev.finished", { name: el[id].ru });
  return `Остановлен ивент ${en4(id)}`;
};

export const ce3 = (): ae2 | undefined => state.active;

export const ne2 = (): { id: ei5; at: number } => ({ id: state.planned, at: state.nextAt });

export const es4 = (): string[] => {
  const now = Date.now();
  const lines: string[] = [];
  if (state.active) {
    lines.push(
      `Активен: ${en4(state.active.id)}, осталось ${fd2(state.active.endsAt - now)}` +
        `${state.active.manual ? " (ручной)" : ""}`,
    );
  } else {
    lines.push("Активных ивентов нет");
  }
  lines.push(`Следующий: ${en4(state.planned)} через ${fd2(state.nextAt - now)}`);
  lines.push(`Игроков онлайн: ${world.getAllPlayers().length}, минимум для запуска: ${hand[state.planned].minPlayers}`);
  lines.push(`Переносов подряд: ${state.postponed}/${es.maxPostpones}`);
  lines.push(`История: ${state.history.slice(-7).map((id) => el[id].ru).join(" → ") || "пусто"}`);
  lines.push(`Отложенных наград: ${pc2()}`);
  return lines;
};

const hed = (entity: Entity, killer: Player | undefined): void => {
  const active = state.active;
  if (!active) return;
  const handler = hand[active.id];
  try {
    handler.onEntityDie?.(active, entity, killer);
    if (killer && entity instanceof Player) handler.onPlayerKill?.(active, killer, entity);
  } catch (error) {
    log.error("events", `entityDie ${active.id}: ${String(error)}`);
  }
};

const te2 = (now: number): void => {
  const players = world.getAllPlayers();

  if (state.active) {
    const active = state.active;
    const handler = hand[active.id];
    if (players.length === 0) {
      if (state.emptySince === 0) state.emptySince = now;
      if (now - state.emptySince > egm) {
        fa("empty", "system");
        return;
      }
    } else {
      state.emptySince = 0;
    }
    if (now >= active.endsAt) {
      fa("timeout", "system");
      return;
    }
    try {
      handler.tick(active, now);
    } catch (error) {
      log.error("events", `tick ${active.id}: ${String(error)}`);
    }
    return;
  }

  if (state.nextAt === 0) {
    state.nextAt = now + es.intervalMs;
    state.planned = pp2();
    pers();
    return;
  }

  const handler = hand[state.planned];
  if (now >= state.nextAt) {
    if (players.length < handler.minPlayers) {
      state.postponed += 1;
      if (state.postponed > es.maxPostpones) {
        state.nextAt = now + 30 * 60_000;
        state.postponed = 0;
        state.planned = pp2();
        na(`Ивент ${en4(state.planned)}: нет игроков, перенос на 30 минут`);
        pers();
        return;
      }
      state.nextAt = now + es.postponeMs;
      state.announced5 = 0;
      state.announced1 = 0;
      pers();
      return;
    }
    const nk = `ev.name.${state.planned}`;
    tan("ev.started.title", nk);
    sa2("random.levelup", 0.9);
    anno2("ev.started.title", { name: raw("ru", nk, {}) });
    se3(state.planned, false, "scheduler");
    return;
  }

  const rema = state.nextAt - now;
  const nk = `ev.name.${state.planned}`;
  if (rema <= es.announceLead5Ms && state.announced5 !== state.nextAt) {
    state.announced5 = state.nextAt;
    tan("ev.sched.5.title", nk);
    sa2("random.orb", 0.9);
    pers();
  }
  if (rema <= es.announceLead1Ms && state.announced1 !== state.nextAt) {
    state.announced1 = state.nextAt;
    tan("ev.sched.1.title", nk);
    sa2("random.orb", 1.2);
    pers();
  }
};

const reco2 = (): void => {
  const active = state.active;
  if (!active) return;
  const now = Date.now();
  if (now < active.endsAt) {
    try {
      hand[active.id].resume?.(active);
    } catch (error) {
      log.error("events", `resume ${active.id}: ${String(error)}`);
    }
    anno2("ev.resume", {});
    audit("system", "event-resume", active.id, `осталось ${Math.round((active.endsAt - now) / 1000)}с`);
    return;
  }
  const handler = hand[active.id];
  try {
    handler.finish(active, "recover");
  } catch (error) {
    log.error("events", `recover ${active.id}: ${String(error)}`);
  }
  state.history.push(active.id);
  if (state.history.length > 12) state.history = state.history.slice(-12);
  state.active = undefined;
  state.lastFinishedAt = now;
  state.nextAt = now + es.intervalMs;
  state.planned = pp2();
  state.postponed = 0;
  state.announced5 = 0;
  state.announced1 = 0;
  anno2("ev.recovered", {});
  audit("system", "event-recover", active.id, "ивент истёк во время простоя");
  pers();
};

export const ie2 = (): void => {
  if (init) return;
  init = true;
  const load = lwj<pe | undefined>(sk2.events, undefined);
  if (load) {
    state = {
      history: Array.isArray(load.history) ? load.history.filter((id) => iei(id)) : [],
      nextAt: typeof load.nextAt === "number" ? load.nextAt : 0,
      planned: iei(String(load.planned)) ? load.planned : "airdrop",
      postponed: typeof load.postponed === "number" ? load.postponed : 0,
      active: load.active && iei(String(load.active.id)) ? load.active : undefined,
      announced5: typeof load.announced5 === "number" ? load.announced5 : 0,
      announced1: typeof load.announced1 === "number" ? load.announced1 : 0,
      emptySince: 0,
      lastFinishedAt: typeof load.lastFinishedAt === "number" ? load.lastFinishedAt : 0,
      pending: Array.isArray(load.pending) ? load.pending : [],
    };
    lp2(state.pending);
  }
  if (state.nextAt === 0) state.nextAt = Date.now() + es.intervalMs;
  reco2();
  world.afterEvents.entityDie.subscribe((event) => {
    const atta = event.damageSource.damagingEntity;
    heh.entityDie(event.deadEntity, atta instanceof Player ? atta : undefined);
  });
  world.afterEvents.entityHurt.subscribe((event) => {
    const atta = event.damageSource.damagingEntity;
    if (!(atta instanceof Player)) return;
    heh.entityHurt(event.hurtEntity, atta, event.damage);
  });
  world.afterEvents.playerBreakBlock.subscribe((event) => {
    heh.blockBreak(event.player, event.brokenBlockPermutation.type.id, event.block.location);
  });
  world.afterEvents.playerSpawn.subscribe((event) => {
    if (!event.initialSpawn) return;
    const granted = fpf(event.player);
    if (granted !== 0) pers();
    if (state.active) {
      at2(event.player, "ev.activeNow", { name: el[state.active.id].ru });
    }
  });
  rt2("events-scheduler", 20, 5, () => te2(Date.now()));
  ilg();
  log.info("events", `инициализировано, план: ${state.planned}, активен: ${state.active?.id ?? "нет"}`);
};

const heh = {
  entityDie(deadEntity: Entity, killer: Player | undefined): void {
    hed(deadEntity, killer);
  },
  entityHurt(entity: Entity, atta: Player, damage: number): void {
    const active = state.active;
    if (!active) return;
    try {
      hand[active.id].onEntityHurt?.(active, entity, atta, damage);
    } catch (error) {
      log.error("events", `entityHurt ${active.id}: ${String(error)}`);
    }
  },
  blockBreak(player: Player, bti: string, location: { x: number; y: number; z: number }): void {
    const active = state.active;
    if (!active) return;
    try {
      hand[active.id].onPlayerBreakBlock?.(active, player, bti, location);
    } catch (error) {
      log.error("events", `blockBreak ${active.id}: ${String(error)}`);
    }
  },
};
