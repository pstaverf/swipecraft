import { Player } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { sra } from "../kernel/guard";
import { getl, setl, t } from "../kernel/i18n";
import { frmt } from "../kernel/util";
import { getp, saveProfile } from "../meta/profiles";
import { rt } from "../world/rtp";
import { oq, ot } from "./world";
import { oap } from "./admin";
import { ow } from "./economy";
import { om2 } from "./market";
import { pncs } from "./cases";
import { oc3 } from "./clans";
import { pnpr } from "./progress";
import { od } from "./donations";
import { oc, pnrf } from "./referrals";
import { pnrn } from "./ranks";
import "./messages";

export const isAdmin = (player: Player): boolean => player.hasTag("admin");

type mnct = "quarry" | "totems" | "wallet" | "ranks" | "market" | "cases" | "clan" | "progress" | "donate" | "cosmetics" | "ref" | "rtp" | "rules" | "stats" | "lang" | "admin" | "close";
type mnnt = { readonly key: string; readonly action: mnct };

const MENU_ENTRIES: readonly mnnt[] = [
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
const admi: mnnt = { key: "menu.admin", action: "admin" };
const clos: mnnt = { key: "menu.close", action: "close" };

export const openMenu = async (player: Player): Promise<void> => {
  await sra("ui:menu", async () => {
    const entries = [...MENU_ENTRIES, ...(isAdmin(player) ? [admi] : []), clos];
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
        await om2(player);
        return;
      case "cases":
        await pncs(player);
        return;
      case "clan":
        await oc3(player);
        return;
      case "progress":
        await pnpr(player);
        return;
      case "donate":
        await od(player);
        return;
      case "cosmetics":
        await oc(player);
        return;
      case "ranks":
        await pnrn(player);
        return;
      case "ref":
        await pnrf(player);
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
        const pro2 = getp(player);
        player.sendMessage(
          t(player, "stats.text", {
            kills: pro2.kills,
            deaths: pro2.deaths,
            time: frmt(pro2.playSeconds * 1000),
            score: pro2.acScore,
          }),
        );
        if (pro2.mobile) player.sendMessage(t(player, "stats.mobile"));
        return;
      }
      case "lang": {
        const next = getl(player.id) === "ru" ? "en" : "ru";
        setl(player.id, next);
        const pro2 = getp(player);
        pro2.lang = next;
        saveProfile(player);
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
