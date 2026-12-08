import { Player } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { sra } from "../kernel/guard";
import { t } from "../kernel/i18n";
import { qsts } from "../meta/config";
import { busyNote, report } from "./common";
import { clai, clmq, dail, ps } from "../meta/progress";
import { metaOf } from "../meta/economy";
import { openMenu } from "./menu";

const cq = (player: Player): string[] => {
  const meta = metaOf(player);
  return qsts.filter((qst) => (meta.quests[qst.id] ?? 0) >= qst.target && meta.claimedQuests[qst.id] === undefined).map((qst) => qst.id);
};

export const pnpr = async (player: Player): Promise<void> => {
  await sra("ui:progress", async () => {
    const state = dail(player);
    const claims = cq(player);
    const actions = ["daily", ...claims, "menu"];
    const form = new ActionFormData().title(t(player, "ui.progress")).body(ps(player).join("\n").slice(0, 1800));
    form.button(`${t(player, "ui.daily")}${state.ready ? " §a●" : ""}`);
    for (const qstd of claims) {
      const qst = qsts.find((cndd) => cndd.id === qstd);
      form.button(`${t(player, "ui.quest.claim")} · ${qst?.label ?? qstd}`);
    }
    form.button(t(player, "ui.menu"));

    const response = await form.show(player);
    if (response.canceled || response.selection === undefined) {
      busyNote(player, response);
      return;
    }
    const action = actions[response.selection];
    if (action === "daily") {
      report(player, clai(player));
      return;
    }
    if (action === "menu" || action === undefined) {
      await openMenu(player);
      return;
    }
    report(player, clmq(player, action));
  });
};
