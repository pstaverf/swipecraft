import { Player, world } from "@minecraft/server";
import { conf3, sk2 } from "../config";
import { t } from "../kernel/i18n";
import { log } from "../kernel/logger";
import { lwj, swj } from "../kernel/store";
import { rt2 } from "../kernel/ticker";
import { fd2, ri } from "../kernel/util";
import { audit, na } from "../security/audit";
import type { ss7 } from "../types/domain";

const atm = 10 * 60 * 1000;

let state: ss7 = {
  index: 1,
  startedAt: Date.now(),
  wipeArmed: false,
  armedBy: "",
  armedAt: 0,
  lastWarnAt: 0,
  code: "",
};

export const gs3 = (): ss7 => state;

export const ssa = (): number => state.startedAt;

export const pwa = (): number => state.startedAt + conf3.season.lengthMs;

const pers = (): void => {
  try {
    swj(sk2.season, state);
  } catch (error) {
    log.error("season", `не удалось сохранить состояние: ${String(error)}`);
  }
};

const broa = (key: string, params: Record<string, string | number>): void => {
  for (const player of world.getAllPlayers()) {
    try {
      player.sendMessage(t(player, key, params));
    } catch {
      continue;
    }
  }
};

export const ss4 = (): string => {
  const left = pwa() - Date.now();
  return `сезон ${state.index}, начат ${new Date(state.startedAt).toISOString().slice(0, 16).replace("T", " ")}, до планового вайпа ${fd2(left)}, вайп взведён: ${state.wipeArmed ? "да" : "нет"}`;
};

export const aw2 = (admin: Player, conf: string): { ok: boolean; code: string; message: string } => {
  if (conf.trim().toUpperCase() !== "WIPE") {
    return { ok: false, code: "", message: "подтверждение должно быть словом WIPE" };
  }
  state.wipeArmed = true;
  state.armedBy = admin.name;
  state.armedAt = Date.now();
  state.code = String(ri(100000, 999999));
  pers();
  audit(admin.name, "season-arm", "world", `код ${state.code}`);
  na(`[season] вайп взведён ${admin.name}, код ${state.code}, окно 10 минут`);
  broa("season.armed", { actor: admin.name, code: state.code });
  log.warn("season", `вайп взведён ${admin.name}`);
  return { ok: true, code: state.code, message: `взведено, код ${state.code}` };
};

export const dw2 = (admin: Player, reason: string): void => {
  state.wipeArmed = false;
  state.armedBy = "";
  state.armedAt = 0;
  state.code = "";
  pers();
  audit(admin.name, "season-disarm", "world", reason);
  broa("season.disarmed", {});
};

export const mss = (admin: string): void => {
  state.index += 1;
  state.startedAt = Date.now();
  state.wipeArmed = false;
  state.armedBy = "";
  state.armedAt = 0;
  state.lastWarnAt = 0;
  state.code = "";
  pers();
  audit(admin, "season-start", "world", `сезон ${state.index}`);
};

let init = false;

export const is3 = (): void => {
  if (init) return;
  init = true;

  const stor = lwj<ss7 | undefined>(sk2.season, undefined);
  if (stor) {
    state = stor;
  } else {
    state = { ...state, startedAt: Date.now() };
    pers();
  }

  rt2("season-tick", 100, 3, () => {
    const now = Date.now();

    if (state.wipeArmed && now - state.armedAt > atm) {
      state.wipeArmed = false;
      state.code = "";
      pers();
      audit("season", "auto-disarm", "world", "истекло окно подтверждения");
      na("[season] окно подтверждения вайпа истекло, вайп снят");
    }

    const left = pwa() - now;
    if (left <= 0) {
      if (now - state.lastWarnAt > conf3.season.announceEveryMs) {
        state.lastWarnAt = now;
        pers();
        na("[season] плановый вайп наступил: выполни deploy/season-wipe.sh --confirm");
      }
      return;
    }

    if (left <= conf3.season.warnBeforeMs && now - state.lastWarnAt > conf3.season.announceEveryMs) {
      state.lastWarnAt = now;
      pers();
      broa("season.announce", { time: fd2(left) });
      audit("season", "announce", "world", `до вайпа ${fd2(left)}`);
    }

    if (left <= 10 * 60 * 1000 && now - state.lastWarnAt > 2 * 60 * 1000) {
      state.lastWarnAt = now;
      pers();
      broa("season.final", { time: fd2(left) });
    }
  });
};
