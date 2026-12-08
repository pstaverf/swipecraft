import { system } from "@minecraft/server";
import { rc } from "../commands/registry";
import { log } from "../kernel/logger";
import * as i18nProbe from "../kernel/i18n";
import * as utilProbe from "../kernel/util";
import * as casesProbe from "../meta/cases";
import * as uiCommonProbe from "../ui/common";
import * as metaConfigProbe from "../meta/config";
import * as uiMessagesProbe from "../ui/messages";
import * as metaMessagesProbe from "../meta/messages";
import * as cosmeticsProbe from "../meta/cosmetics";
import * as quarryProbe from "../world/quarry";
import * as sbp from "../world/spawnbuild";
import * as totemsProbe from "../world/totems";
import * as anticheatProbe from "../security/anticheat";
import * as spawnProbe from "../world/spawn";
import * as rnks from "../meta/ranks";
import * as economyProbe from "../meta/economy";
import * as hudProbe from "../ui/hud";

declare const globalThis: { __swipecraftProbe?: Record<string, unknown> };

globalThis.__swipecraftProbe = {
  i18n: i18nProbe,
  util: utilProbe,
  cases: casesProbe,
  uiCommon: uiCommonProbe,
  metaConfig: metaConfigProbe,
  uiMessages: uiMessagesProbe,
  metaMessages: metaMessagesProbe,
  cosmetics: cosmeticsProbe,
  quarry: quarryProbe,
  spawnBuild: sbp,
  totems: totemsProbe,
  anticheat: anticheatProbe,
  spawn: spawnProbe,
  ranks: rnks,
  economy: economyProbe,
  hud: hudProbe,
};

system.beforeEvents.startup.subscribe((event) => {
  try {
    rc(event);
  } catch (error) {
    log.error("startup", `не удалось зарегистрировать команды: ${String(error)}`);
  }
});
