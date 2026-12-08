import { de2, log } from "./logger";

interface bs {
  failures: number;
  disabled: boolean;
  lastError: string;
}

const brea = new Map<string, bs>();
const fl2 = 5;

const state = (scope: string): bs => {
  const exis = brea.get(scope);
  if (exis) return exis;
  const crea: bs = { failures: 0, disabled: false, lastError: "" };
  brea.set(scope, crea);
  return crea;
};

export const id4 = (scope: string): boolean => state(scope).disabled;

export const sr8 = <T>(scope: string, fn: () => T): T | undefined => {
  const curr2 = state(scope);
  if (curr2.disabled) return undefined;
  try {
    const result = fn();
    curr2.failures = 0;
    return result;
  } catch (error) {
    curr2.failures += 1;
    curr2.lastError = de2(error);
    if (curr2.failures >= fl2) {
      curr2.disabled = true;
      log.error(scope, `модуль отключён после ${fl2} ошибок: ${curr2.lastError}`);
    } else {
      log.error(scope, curr2.lastError);
    }
    return undefined;
  }
};

export const sra = async <T>(scope: string, fn: () => Promise<T>): Promise<T | undefined> => {
  const curr2 = state(scope);
  if (curr2.disabled) return undefined;
  try {
    const result = await fn();
    curr2.failures = 0;
    return result;
  } catch (error) {
    curr2.failures += 1;
    curr2.lastError = de2(error);
    if (curr2.failures >= fl2) {
      curr2.disabled = true;
      log.error(scope, `модуль отключён после ${fl2} ошибок: ${curr2.lastError}`);
    } else {
      log.error(scope, curr2.lastError);
    }
    return undefined;
  }
};

export const br2 = (): string[] =>
  [...brea.entries()]
    .filter(([, value]) => value.failures > 0 || value.disabled)
    .map(([scope, value]) => `${scope}: failures=${value.failures} disabled=${value.disabled} ${value.lastError}`);
