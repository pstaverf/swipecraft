import { Player } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { sra } from "../kernel/guard";
import { t } from "../kernel/i18n";
import { curr, ce2, ci6 } from "../meta/config";
import type { ci7 } from "../types/domain";
import { sendPaged, bn } from "./common";
import { clf, cp4, ol2, oc6 } from "../meta/cases";
import { om4 } from "./menu";

const ici = (value: string | undefined): value is ci7 => value !== undefined && (ci6 as string[]).includes(value);

const fpp = (caseId: ci7): number => {
  const price = cp4(caseId);
  const percent = 100 - ce2.fivePullDiscountPercent;
  return Math.max(1, Math.round((price.coins * 5 * percent) / 100));
};

const cn3 = (player: Player, caseId: ci7): string => t(player, `case.name.${caseId}`);

const pull = async (player: Player, caseId: ci7, count: number, uk: boolean): Promise<void> => {
  const result = oc6(player, caseId, count, uk);
  player.sendMessage(t(player, result.key, result.params));
  if (result.lines && result.lines.length > 0) sendPaged(player, result.lines);
  if (result.ok) await ocd(player, caseId);
};

const ocd = async (player: Player, caseId: ci7): Promise<void> => {
  await sra("ui:case:detail", async () => {
    const price = cp4(caseId);
    const acti = ["coins1", "coins5", "keys1", "log", "list", "menu"];
    const form = new ActionFormData()
      .title(`${cn3(player, caseId)} · ${price.coins} ${curr.symbol} / ${price.keys} ${t(player, "case.keys.word")}`)
      .body(ol2(player, caseId).join("\n").slice(0, 1800))
      .button(`${t(player, "ui.case.open.coins")} ×1 · ${price.coins} ${curr.symbol}`)
      .button(`${t(player, "ui.case.open.coins")} ×5 · ${fpp(caseId)} ${curr.symbol}`)
      .button(`${t(player, "ui.case.open.keys")} ×1 · ${price.keys}`)
      .button(t(player, "ui.case.log"))
      .button(t(player, "ui.cases"))
      .button(t(player, "ui.menu"));

    const response = await form.show(player);
    if (response.canceled || response.selection === undefined) {
      bn(player, response);
      return;
    }
    switch (acti[response.selection]) {
      case "coins1":
        await pull(player, caseId, 1, false);
        return;
      case "coins5":
        await pull(player, caseId, 5, false);
        return;
      case "keys1":
        await pull(player, caseId, 1, true);
        return;
      case "log":
        sendPaged(player, clf(player.name, 10));
        return;
      case "list":
        await oc5(player);
        return;
      default:
        await om4(player);
    }
  });
};

export const oc5 = async (player: Player): Promise<void> => {
  await sra("ui:cases", async () => {
    const acti: string[] = [];
    const form = new ActionFormData().title(t(player, "ui.cases")).body(t(player, "case.note"));
    for (const caseId of ci6) {
      const price = cp4(caseId);
      form.button(`${caseId === "basic" ? "§f" : "§d"}${cn3(player, caseId)} · ${price.coins} ${curr.symbol}${price.keys > 0 ? ` / ${price.keys} ${t(player, "case.keys.word")}` : ""}`);
      acti.push(caseId);
    }
    form.button(t(player, "ui.case.log"));
    acti.push("log");
    form.button(t(player, "ui.menu"));
    acti.push("menu");

    const response = await form.show(player);
    if (response.canceled || response.selection === undefined) {
      bn(player, response);
      return;
    }
    const action = acti[response.selection];
    if (action === "log") {
      sendPaged(player, clf(player.name, 12));
      return;
    }
    if (action === "menu") {
      await om4(player);
      return;
    }
    if (ici(action)) await ocd(player, action);
  });
};
