import { system } from "@minecraft/server";
import { sfrn } from "./guard";
import { log } from "./logger";

interface Task {
  name: string;
  interval: number;
  budgetMs: number;
  fn: () => void;
  nextRun: number;
  slow: number;
  disabled: boolean;
}

const tsks: Task[] = [];
let running = false;
let ii: number | undefined;
let ticks = 0;

const now = (): number => Date.now();

export const regi = (name: string, inte: number, budgetMs: number, fn: () => void): void => {
  if (tsks.some((task) => task.name === name)) {
    log.warn("ticker", `задача ${name} уже зарегистрирована`);
    return;
  }
  tsks.push({
    name,
    interval: Math.max(1, Math.floor(inte)),
    budgetMs,
    fn,
    nextRun: ticks + 1,
    slow: 0,
    disabled: false,
  });
};

const runt = (): void => {
  ticks += 1;
  for (const task of tsks) {
    if (task.disabled || ticks < task.nextRun) continue;
    const started = now();
    sfrn(`ticker:${task.name}`, task.fn);
    const spent = now() - started;
    if (spent > task.budgetMs) {
      task.slow += 1;
      if (task.slow >= 3 && task.interval < 200) {
        task.interval *= 2;
        task.slow = 0;
        log.warn("ticker", `задача ${task.name} тормозит (${spent}мс), интервал увеличен до ${task.interval} тиков`);
      }
    } else if (task.slow > 0) {
      task.slow -= 1;
    }
    task.nextRun = ticks + task.interval;
  }
};

export const star = (): void => {
  if (running) return;
  running = true;
  ii = system.runInterval(runt, 1);
  log.info("ticker", `запущен, задач: ${tsks.length}`);
};

export const stop = (): void => {
  if (ii !== undefined) system.clearRun(ii);
  ii = undefined;
  running = false;
};

export const disa = (name: string): boolean => {
  const task = tsks.find((item) => item.name === name);
  if (!task) return false;
  task.disabled = true;
  return true;
};

export const enab = (name: string): boolean => {
  const task = tsks.find((item) => item.name === name);
  if (!task) return false;
  task.disabled = false;
  task.nextRun = ticks + 1;
  return true;
};

export const tckr = (): string[] =>
  tsks.map(
    (task) =>
      `${task.name}: interval=${task.interval} ${task.disabled ? "disabled" : "active"}${task.slow > 0 ? ` slow=${task.slow}` : ""}`,
  );

export const currentTick = (): number => ticks;
