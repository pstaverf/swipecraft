import { world } from "@minecraft/server";
import { log } from "../kernel/logger";
import { regi, star } from "../kernel/ticker";
import { forg, rpt, saveProfile } from "../meta/profiles";
import { iad } from "../security/antidupe";
import { ia, resetState } from "../security/anticheat";
import { flsh, ntdt } from "../security/audit";
import { ie } from "../events/manager";
import { im } from "../meta/index";
import { ntbr } from "../world/border";
import { fq, initQuarry } from "../world/quarry";
import { ft, nttt, savePlayer } from "../world/totems";
import { sfrn } from "../kernel/guard";
import { Player } from "@minecraft/server";
import { isb, ismb } from "../world/spawnbuild";
import { openMenu } from "../ui/menu";
import { fh, rht } from "../ui/hud";
import { ntlm } from "../world/limits";
import { awr } from "../world/rules";
import { gets, ntss } from "../world/season";
import { ntsp } from "../world/spawn";

let btd = false;

const boot = (): void => {
  if (btd) return;
  btd = true;
  log.info("boot", "инициализация Swipecraft");

  ntdt();
  awr();
  ntss();
  ntbr();
  ntsp();
  ntlm();
  isb(gets().index);
  initQuarry(gets().index);
  nttt(gets().index);
  iad();
  ia();
  im();
  ie();

    world.beforeEvents.playerInteractWithBlock.subscribe((event) => {
    if (!ismb(event.block)) return;
    event.cancel = true;
    const player = event.player;
    void openMenu(player);
  });

    world.beforeEvents.entityHurt.subscribe((event) => {
    if (!(event.hurtEntity instanceof Player)) return;
    sfrn("totems", () => savePlayer(event.hurtEntity as Player, event));
  });

  rpt(regi);
  rht(regi);
  regi("audit-flush", 600, 10, flsh);

  star();
  log.info("boot", "готово");
};

world.afterEvents.worldLoad.subscribe(() => {
  boot();
});

world.beforeEvents.playerLeave.subscribe((event) => {
  try {
    saveProfile(event.player);
  } catch (error) {
    log.error("profiles", `сейв при выходе: ${String(error)}`);
  }
});

world.afterEvents.playerLeave.subscribe((event) => {
  forg(event.playerId);
  fh(event.playerId);
  resetState(event.playerId);
  flsh();
    fq();
  ft();
});

world.afterEvents.playerJoin.subscribe(() => {
  if (!btd) boot();
});
