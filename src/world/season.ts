import { Player, world } from "@minecraft/server";
import { CONFIG, STORE_KEYS } from "../config";
import { t } from "../kernel/i18n";
import { log } from "../kernel/logger";
import { lwj, saveWorldJson } from "../kernel/store";
import { regi } from "../kernel/ticker";
import { frmt, ri } from "../kernel/util";
import { audit, notifyAdmins } from "../security/audit";
import type { ssns } from "../types/domain";

const atm = 10 * 60 * 1000;

let state: ssns = {
  index: 1,
  startedAt: Date.now(),
  wipeArmed: false,
  armedBy: "",
  armedAt: 0,
  lastWarnAt: 0,
  code: "",
};

export const gets = (): ssns => state;

export const ssa = (): number => state.startedAt;

export const pwa = (): number => state.startedAt + CONFIG.season.lengthMs;

const pers = (): void => {
  try {
    saveWorldJson(STORE_KEYS.season, state);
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

export const seas = (): string => {
  const left = pwa() - Date.now();
  return `сезон ${state.index}, начат ${new Date(state.startedAt).toISOString().slice(0, 16).replace("T", " ")}, до планового вайпа ${frmt(left)}, вайп взведён: ${state.wipeArmed ? "да" : "нет"}`;
};

export const armw = (admin: Player, con2: string): { ok: boolean; code: string; message: string } => {
  if (con2.trim().toUpperCase() !== "WIPE") {
    return { ok: false, code: "", message: "подтверждение должно быть словом WIPE" };
  }
  state.wipeArmed = true;
  state.armedBy = admin.name;
  state.armedAt = Date.now();
  state.code = String(ri(100000, 999999));
  pers();
  audit(admin.name, "season-arm", "world", `код ${state.code}`);
  notifyAdmins(`[season] вайп взведён ${admin.name}, код ${state.code}, окно 10 минут`);
  broa("season.armed", { actor: admin.name, code: state.code });
  log.warn("season", `вайп взведён ${admin.name}`);
  return { ok: true, code: state.code, message: `взведено, код ${state.code}` };
};

export const dsrm = (admin: Player, reason: string): void => {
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

export const ntss = (): void => {
  if (init) return;
  init = true;

  const sto2 = lwj<ssns | undefined>(STORE_KEYS.season, undefined);
  if (sto2) {
    state = sto2;
  } else {
    state = { ...state, startedAt: Date.now() };
    pers();
  }

  regi("season-tick", 100, 3, () => {
    const now = Date.now();

    if (state.wipeArmed && now - state.armedAt > atm) {
      state.wipeArmed = false;
      state.code = "";
      pers();
      audit("season", "auto-disarm", "world", "истекло окно подтверждения");
      notifyAdmins("[season] окно подтверждения вайпа истекло, вайп снят");
    }

    const left = pwa() - now;
    if (left <= 0) {
      if (now - state.lastWarnAt > CONFIG.season.announceEveryMs) {
        state.lastWarnAt = now;
        pers();
        notifyAdmins("[season] плановый вайп наступил: выполни deploy/season-wipe.sh --confirm");
      }
      return;
    }

    if (left <= CONFIG.season.warnBeforeMs && now - state.lastWarnAt > CONFIG.season.announceEveryMs) {
      state.lastWarnAt = now;
      pers();
      broa("season.announce", { time: frmt(left) });
      audit("season", "announce", "world", `до вайпа ${frmt(left)}`);
    }

    if (left <= 10 * 60 * 1000 && now - state.lastWarnAt > 2 * 60 * 1000) {
      state.lastWarnAt = now;
      pers();
      broa("season.final", { time: frmt(left) });
    }
  });
};
