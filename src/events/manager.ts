import { Entity, Player, world } from "@minecraft/server";
import { STORE_KEYS } from "../config";
import { raw } from "../kernel/i18n";
import { log } from "../kernel/logger";
import { regi } from "../kernel/ticker";
import { frmt } from "../kernel/util";
import { lwj, saveWorldJson } from "../kernel/store";
import { audit, notifyAdmins } from "../security/audit";
import { ann3, nnnc, soun, tan } from "./api";
import { el, EVENT_ORDER, EVENT_SCHEDULE } from "./config";
import "./messages";
import { ae } from "./impl/airdrop";
import { bloo } from "./impl/bloodmoon";
import { bssr } from "./impl/bossraid";
import { be } from "./impl/bountyhunt";
import { de } from "./impl/doubleloot";
import { ke } from "./impl/koth";
import { ilg, le } from "./impl/lifesteal";
import { fpf, lp, pc2, pq } from "./pending";
import type { acti, eh, vntd, fini, pe } from "./types";

const hand: Record<vntd, eh> = {
  airdrop: ae,
  bloodmoon: bloo,
  koth: ke,
  bossraid: bssr,
  doubleloot: de,
  bountyhunt: be,
  lifesteal: le,
};

const EMPTY_GRACE_MS = 5 * 60_000;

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

export const vnt: vntd[] = EVENT_ORDER;

export const iei = (value: string): value is vntd => (EVENT_ORDER as string[]).includes(value);

export const vntn = (id: vntd): string => `${el[id].ru} / ${el[id].en}`;

const pers = (): void => {
  state.pending = pq().slice(-200);
  saveWorldJson(STORE_KEYS.events, state);
};

const pp = (): vntd => {
  const rec3 = state.history.slice(-EVENT_SCHEDULE.rotationMemory);
  const pool = EVENT_ORDER.filter((id) => !rec3.includes(id));
  const last = state.history[state.history.length - 1];
  const source = pool.length > 0 ? pool : EVENT_ORDER.filter((id) => id !== last);
  const list = source.length > 0 ? source : EVENT_ORDER;
  return list[Math.floor(Math.random() * list.length)];
};

const fa = (reason: fini, actor: string): void => {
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
  state.nextAt = Date.now() + EVENT_SCHEDULE.intervalMs;
  state.planned = pp();
  state.postponed = 0;
  state.announced5 = 0;
  state.announced1 = 0;
  state.emptySince = 0;
  audit(actor, `event-finish:${reason}`, active.id, `длительность ${Math.round((Date.now() - active.startedAt) / 1000)}с`);
  pers();
};

export const strt = (id: vntd, manual: boolean, actor: string): string => {
  if (!iei(id)) return raw("ru", "ev.admin.unknown", { id });
  if (state.active) {
    if (state.active.id === id) return `Ивент ${vntn(id)} уже идёт`;
    fa("manual", actor);
  }
  const handler = hand[id];
  const now = Date.now();
  const active: acti = {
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
    return `Ошибка запуска ${vntn(id)}: ${String(error)}`;
  }
  audit(actor, manual ? "event-start-manual" : "event-start", id, `до ${new Date(active.endsAt).toISOString()}`);
  pers();
  return `Запущен ивент ${vntn(id)} (${manual ? "вручную" : "по расписанию"})`;
};

export const stpv = (actor: string): string => {
  if (!state.active) return raw("ru", "ev.admin.none", {});
  const id = state.active.id;
  fa("manual", actor);
  ann3("ev.finished", { name: el[id].ru });
  return `Остановлен ивент ${vntn(id)}`;
};

export const ce = (): acti | undefined => state.active;

export const nxtv = (): { id: vntd; at: number } => ({ id: state.planned, at: state.nextAt });

export const even = (): string[] => {
  const now = Date.now();
  const lines: string[] = [];
  if (state.active) {
    lines.push(
      `Активен: ${vntn(state.active.id)}, осталось ${frmt(state.active.endsAt - now)}` +
        `${state.active.manual ? " (ручной)" : ""}`,
    );
  } else {
    lines.push("Активных ивентов нет");
  }
  lines.push(`Следующий: ${vntn(state.planned)} через ${frmt(state.nextAt - now)}`);
  lines.push(`Игроков онлайн: ${world.getAllPlayers().length}, минимум для запуска: ${hand[state.planned].minPlayers}`);
  lines.push(`Переносов подряд: ${state.postponed}/${EVENT_SCHEDULE.maxPostpones}`);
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

const te = (now: number): void => {
  const players = world.getAllPlayers();

  if (state.active) {
    const active = state.active;
    const handler = hand[active.id];
    if (players.length === 0) {
      if (state.emptySince === 0) state.emptySince = now;
      if (now - state.emptySince > EMPTY_GRACE_MS) {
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
    state.nextAt = now + EVENT_SCHEDULE.intervalMs;
    state.planned = pp();
    pers();
    return;
  }

  const handler = hand[state.planned];
  if (now >= state.nextAt) {
    if (players.length < handler.minPlayers) {
      state.postponed += 1;
      if (state.postponed > EVENT_SCHEDULE.maxPostpones) {
        state.nextAt = now + 30 * 60_000;
        state.postponed = 0;
        state.planned = pp();
        notifyAdmins(`Ивент ${vntn(state.planned)}: нет игроков, перенос на 30 минут`);
        pers();
        return;
      }
      state.nextAt = now + EVENT_SCHEDULE.postponeMs;
      state.announced5 = 0;
      state.announced1 = 0;
      pers();
      return;
    }
    const nk = `ev.name.${state.planned}`;
    tan("ev.started.title", nk);
    soun("random.levelup", 0.9);
    ann3("ev.started.title", { name: raw("ru", nk, {}) });
    strt(state.planned, false, "scheduler");
    return;
  }

  const rema = state.nextAt - now;
  const nk = `ev.name.${state.planned}`;
  if (rema <= EVENT_SCHEDULE.announceLead5Ms && state.announced5 !== state.nextAt) {
    state.announced5 = state.nextAt;
    tan("ev.sched.5.title", nk);
    soun("random.orb", 0.9);
    pers();
  }
  if (rema <= EVENT_SCHEDULE.announceLead1Ms && state.announced1 !== state.nextAt) {
    state.announced1 = state.nextAt;
    tan("ev.sched.1.title", nk);
    soun("random.orb", 1.2);
    pers();
  }
};

const rcvr = (): void => {
  const active = state.active;
  if (!active) return;
  const now = Date.now();
  if (now < active.endsAt) {
    try {
      hand[active.id].resume?.(active);
    } catch (error) {
      log.error("events", `resume ${active.id}: ${String(error)}`);
    }
    ann3("ev.resume", {});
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
  state.nextAt = now + EVENT_SCHEDULE.intervalMs;
  state.planned = pp();
  state.postponed = 0;
  state.announced5 = 0;
  state.announced1 = 0;
  ann3("ev.recovered", {});
  audit("system", "event-recover", active.id, "ивент истёк во время простоя");
  pers();
};

export const ie = (): void => {
  if (init) return;
  init = true;
  const ldd = lwj<pe | undefined>(STORE_KEYS.events, undefined);
  if (ldd) {
    state = {
      history: Array.isArray(ldd.history) ? ldd.history.filter((id) => iei(id)) : [],
      nextAt: typeof ldd.nextAt === "number" ? ldd.nextAt : 0,
      planned: iei(String(ldd.planned)) ? ldd.planned : "airdrop",
      postponed: typeof ldd.postponed === "number" ? ldd.postponed : 0,
      active: ldd.active && iei(String(ldd.active.id)) ? ldd.active : undefined,
      announced5: typeof ldd.announced5 === "number" ? ldd.announced5 : 0,
      announced1: typeof ldd.announced1 === "number" ? ldd.announced1 : 0,
      emptySince: 0,
      lastFinishedAt: typeof ldd.lastFinishedAt === "number" ? ldd.lastFinishedAt : 0,
      pending: Array.isArray(ldd.pending) ? ldd.pending : [],
    };
    lp(state.pending);
  }
  if (state.nextAt === 0) state.nextAt = Date.now() + EVENT_SCHEDULE.intervalMs;
  rcvr();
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
      nnnc(event.player, "ev.activeNow", { name: el[state.active.id].ru });
    }
  });
  regi("events-scheduler", 20, 5, () => te(Date.now()));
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
