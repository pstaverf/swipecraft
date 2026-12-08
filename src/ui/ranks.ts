import { Player } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { sra } from "../kernel/guard";
import { t } from "../kernel/i18n";
import { curr, rc7 } from "../meta/config";
import { getTunables } from "../meta/economy";
import { rl6, rol, rs4, rankTopLines, rollRanks } from "../meta/ranks";
import { sendPaged, bn } from "./common";
import { om4 } from "./menu";
import "./messages";

const acti2 = ["one", "five", "menu"] as const;

export const or5 = async (player: Player): Promise<void> => {
  await sra("ui:ranks", async () => {
    const gate2 = !getTunables().ranksEnabled;
    const body = [
      ...rs4(player),
      "",
      ...rankTopLines(player),
      "",
      t(player, "rank.ladder"),
      ...rl6(player),
      "",
      ...rol(player),
      ...(gate2 ? ["", `§c${t(player, "rank.off")}`] : []),
    ]
      .join("\n")
      .slice(0, 1800);
    const rl7 = t(player, "rank.roll");
    const form = new ActionFormData()
      .title(`${t(player, "rank.title")} · ${player.name}`)
      .body(body)
      .button(`${rl7} ×1 · ${rc7.priceCoins} ${curr.symbol}`)
      .button(`${rl7} ×5 · ${rc7.priceCoins * 5} ${curr.symbol}`)
      .button(t(player, "ui.menu"));

    const response = await form.show(player);
    if (response.canceled || response.selection === undefined) {
      bn(player, response);
      return;
    }
    const action = acti2[response.selection];
    if (action === "menu") {
      await om4(player);
      return;
    }
    const result = rollRanks(player, action === "five" ? 5 : 1);
    player.sendMessage(t(player, result.key, result.params));
    if (result.lines && result.lines.length > 0) sendPaged(player, result.lines);
    if (result.ok) await or5(player);
  });
};
