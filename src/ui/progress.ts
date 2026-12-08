import { Player } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { sra } from "../kernel/guard";
import { t } from "../kernel/i18n";
import { ques } from "../meta/config";
import { bn, repo } from "./common";
import { cd5, cq5, ds3, ps } from "../meta/progress";
import { metaOf } from "../meta/economy";
import { om4 } from "./menu";

const cq = (player: Player): string[] => {
  const meta = metaOf(player);
  return ques.filter((ques2) => (meta.quests[ques2.id] ?? 0) >= ques2.target && meta.claimedQuests[ques2.id] === undefined).map((ques2) => ques2.id);
};

export const op2 = async (player: Player): Promise<void> => {
  await sra("ui:progress", async () => {
    const state = ds3(player);
    const claims = cq(player);
    const acti = ["daily", ...claims, "menu"];
    const form = new ActionFormData().title(t(player, "ui.progress")).body(ps(player).join("\n").slice(0, 1800));
    form.button(`${t(player, "ui.daily")}${state.ready ? " §a●" : ""}`);
    for (const qi2 of claims) {
      const ques2 = ques.find((cand3) => cand3.id === qi2);
      form.button(`${t(player, "ui.quest.claim")} · ${ques2?.label ?? qi2}`);
    }
    form.button(t(player, "ui.menu"));

    const response = await form.show(player);
    if (response.canceled || response.selection === undefined) {
      bn(player, response);
      return;
    }
    const action = acti[response.selection];
    if (action === "daily") {
      repo(player, cd5(player));
      return;
    }
    if (action === "menu" || action === undefined) {
      await om4(player);
      return;
    }
    repo(player, cq5(player, action));
  });
};
