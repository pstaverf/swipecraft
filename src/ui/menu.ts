import { Player } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { sra } from "../kernel/guard";
import { gl5, sl2, t } from "../kernel/i18n";
import { fd2 } from "../kernel/util";
import { gp2, sp } from "../meta/profiles";
import { rt } from "../world/rtp";
import { oq, ot } from "./world";
import { oap } from "./admin";
import { ow } from "./economy";
import { om3 } from "./market";
import { oc5 } from "./cases";
import { oc7 } from "./clans";
import { op2 } from "./progress";
import { od } from "./donations";
import { oc, or2 } from "./referrals";
import { or5 } from "./ranks";
import "./messages";

export const ia3 = (player: Player): boolean => player.hasTag("admin");

type ma2 = "quarry" | "totems" | "wallet" | "ranks" | "market" | "cases" | "clan" | "progress" | "donate" | "cosmetics" | "ref" | "rtp" | "rules" | "stats" | "lang" | "admin" | "close";
type me4 = { readonly key: string; readonly action: ma2 };

const me2: readonly me4[] = [
  { key: "ui.wallet", action: "wallet" },
  { key: "ui.market", action: "market" },
  { key: "ui.cases", action: "cases" },
  { key: "ui.clan", action: "clan" },
  { key: "ui.progress", action: "progress" },
  { key: "ui.donate", action: "donate" },
  { key: "ui.cosmetics", action: "cosmetics" },
  { key: "ui.ranks", action: "ranks" },
  { key: "ui.ref", action: "ref" },
  { key: "ui.quarry", action: "quarry" },
  { key: "ui.totems", action: "totems" },
  { key: "menu.rtp", action: "rtp" },
  { key: "menu.rules", action: "rules" },
  { key: "menu.stats", action: "stats" },
  { key: "menu.lang", action: "lang" },
];
const ae3: me4 = { key: "menu.admin", action: "admin" };
const ce4: me4 = { key: "menu.close", action: "close" };

export const om4 = async (player: Player): Promise<void> => {
  await sra("ui:menu", async () => {
    const entries = [...me2, ...(ia3(player) ? [ae3] : []), ce4];
    const form = new ActionFormData().title(t(player, "menu.title")).body(t(player, "menu.body"));
    for (const entry of entries) form.button(t(player, entry.key));

    const response = await form.show(player);
    if (response.canceled || response.selection === undefined) return;

    switch (entries[response.selection]?.action) {
      case "quarry":
        await oq(player);
        return;
      case "totems":
        await ot(player);
        return;
      case "wallet":
        await ow(player);
        return;
      case "market":
        await om3(player);
        return;
      case "cases":
        await oc5(player);
        return;
      case "clan":
        await oc7(player);
        return;
      case "progress":
        await op2(player);
        return;
      case "donate":
        await od(player);
        return;
      case "cosmetics":
        await oc(player);
        return;
      case "ranks":
        await or5(player);
        return;
      case "ref":
        await or2(player);
        return;
      case "rtp": {
        const result = rt(player);
        player.sendMessage(result.message);
        return;
      }
      case "rules":
        player.sendMessage(t(player, "rules.text"));
        return;
      case "stats": {
        const prof = gp2(player);
        player.sendMessage(
          t(player, "stats.text", {
            kills: prof.kills,
            deaths: prof.deaths,
            time: fd2(prof.playSeconds * 1000),
            score: prof.acScore,
          }),
        );
        if (prof.mobile) player.sendMessage(t(player, "stats.mobile"));
        return;
      }
      case "lang": {
        const next = gl5(player.id) === "ru" ? "en" : "ru";
        sl2(player.id, next);
        const prof = gp2(player);
        prof.lang = next;
        sp(player);
        player.sendMessage(next === "ru" ? "Язык: русский" : "Language: English");
        return;
      }
      case "admin":
        await oap(player);
        return;
      default:
        return;
    }
  });
};
