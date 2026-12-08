import { world } from "@minecraft/server";
import { log } from "../kernel/logger";
import { rt2, st5 } from "../kernel/ticker";
import { fp3, rpt, sp } from "../meta/profiles";
import { iad } from "../security/antidupe";
import { ia, resetState } from "../security/anticheat";
import { fa2, ia2 } from "../security/audit";
import { ie2 } from "../events/manager";
import { im } from "../meta/index";
import { ib2 } from "../world/border";
import { fq, iq } from "../world/quarry";
import { ft, it2, savePlayer } from "../world/totems";
import { sr8 } from "../kernel/guard";
import { Player } from "@minecraft/server";
import { isb, ismb } from "../world/spawnbuild";
import { om4 } from "../ui/menu";
import { fh, rht } from "../ui/hud";
import { il2 } from "../world/limits";
import { awr } from "../world/rules";
import { gs3, is3 } from "../world/season";
import { is4 } from "../world/spawn";

let boot2 = false;

const boot = (): void => {
  if (boot2) return;
  boot2 = true;
  log.info("boot", "инициализация Swipecraft");

  ia2();
  awr();
  is3();
  ib2();
  is4();
  il2();
  isb(gs3().index);
  iq(gs3().index);
  it2(gs3().index);
  iad();
  ia();
  im();
  ie2();

    world.beforeEvents.playerInteractWithBlock.subscribe((event) => {
    if (!ismb(event.block)) return;
    event.cancel = true;
    const player = event.player;
    void om4(player);
  });

    world.beforeEvents.entityHurt.subscribe((event) => {
    if (!(event.hurtEntity instanceof Player)) return;
    sr8("totems", () => savePlayer(event.hurtEntity as Player, event));
  });

  rpt(rt2);
  rht(rt2);
  rt2("audit-flush", 600, 10, fa2);

  st5();
  log.info("boot", "готово");
};

world.afterEvents.worldLoad.subscribe(() => {
  boot();
});

world.beforeEvents.playerLeave.subscribe((event) => {
  try {
    sp(event.player);
  } catch (error) {
    log.error("profiles", `сейв при выходе: ${String(error)}`);
  }
});

world.afterEvents.playerLeave.subscribe((event) => {
  fp3(event.playerId);
  fh(event.playerId);
  resetState(event.playerId);
  fa2();
    fq();
  ft();
});

world.afterEvents.playerJoin.subscribe(() => {
  if (!boot2) boot();
});
