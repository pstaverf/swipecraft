import { system } from "@minecraft/server";
import { sr8 } from "./guard";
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

const task2: Task[] = [];
let running = false;
let ii: number | undefined;
let ticks = 0;

const now = (): number => Date.now();

export const rt2 = (name: string, it: number, budgetMs: number, fn: () => void): void => {
  if (task2.some((task) => task.name === name)) {
    log.warn("ticker", `задача ${name} уже зарегистрирована`);
    return;
  }
  task2.push({
    name,
    interval: Math.max(1, Math.floor(it)),
    budgetMs,
    fn,
    nextRun: ticks + 1,
    slow: 0,
    disabled: false,
  });
};

const rt8 = (): void => {
  ticks += 1;
  for (const task of task2) {
    if (task.disabled || ticks < task.nextRun) continue;
    const star = now();
    sr8(`ticker:${task.name}`, task.fn);
    const spen2 = now() - star;
    if (spen2 > task.budgetMs) {
      task.slow += 1;
      if (task.slow >= 3 && task.interval < 200) {
        task.interval *= 2;
        task.slow = 0;
        log.warn("ticker", `задача ${task.name} тормозит (${spen2}мс), интервал увеличен до ${task.interval} тиков`);
      }
    } else if (task.slow > 0) {
      task.slow -= 1;
    }
    task.nextRun = ticks + task.interval;
  }
};

export const st5 = (): void => {
  if (running) return;
  running = true;
  ii = system.runInterval(rt8, 1);
  log.info("ticker", `запущен, задач: ${task2.length}`);
};

export const st8 = (): void => {
  if (ii !== undefined) system.clearRun(ii);
  ii = undefined;
  running = false;
};

export const dt2 = (name: string): boolean => {
  const task = task2.find((item) => item.name === name);
  if (!task) return false;
  task.disabled = true;
  return true;
};

export const et3 = (name: string): boolean => {
  const task = task2.find((item) => item.name === name);
  if (!task) return false;
  task.disabled = false;
  task.nextRun = ticks + 1;
  return true;
};

export const tr2 = (): string[] =>
  task2.map(
    (task) =>
      `${task.name}: interval=${task.interval} ${task.disabled ? "disabled" : "active"}${task.slow > 0 ? ` slow=${task.slow}` : ""}`,
  );

export const currentTick = (): number => ticks;
