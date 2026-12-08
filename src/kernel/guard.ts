import { desc, log } from "./logger";

interface bs {
  failures: number;
  disabled: boolean;
  lastError: string;
}

const brkr = new Map<string, bs>();
const fail = 5;

const state = (scope: string): bs => {
  const exis = brkr.get(scope);
  if (exis) return exis;
  const crtd: bs = { failures: 0, disabled: false, lastError: "" };
  brkr.set(scope, crtd);
  return crtd;
};

export const isdi = (scope: string): boolean => state(scope).disabled;

export const sfrn = <T>(scope: string, fn: () => T): T | undefined => {
  const current = state(scope);
  if (current.disabled) return undefined;
  try {
    const result = fn();
    current.failures = 0;
    return result;
  } catch (error) {
    current.failures += 1;
    current.lastError = desc(error);
    if (current.failures >= fail) {
      current.disabled = true;
      log.error(scope, `модуль отключён после ${fail} ошибок: ${current.lastError}`);
    } else {
      log.error(scope, current.lastError);
    }
    return undefined;
  }
};

export const sra = async <T>(scope: string, fn: () => Promise<T>): Promise<T | undefined> => {
  const current = state(scope);
  if (current.disabled) return undefined;
  try {
    const result = await fn();
    current.failures = 0;
    return result;
  } catch (error) {
    current.failures += 1;
    current.lastError = desc(error);
    if (current.failures >= fail) {
      current.disabled = true;
      log.error(scope, `модуль отключён после ${fail} ошибок: ${current.lastError}`);
    } else {
      log.error(scope, current.lastError);
    }
    return undefined;
  }
};

export const brea = (): string[] =>
  [...brkr.entries()]
    .filter(([, value]) => value.failures > 0 || value.disabled)
    .map(([scope, value]) => `${scope}: failures=${value.failures} disabled=${value.disabled} ${value.lastError}`);
