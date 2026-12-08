import { Player } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { sra } from "../kernel/guard";
import { t } from "../kernel/i18n";
import { CURRENCY, CASE_ECONOMY, csd } from "../meta/config";
import type { ci2 } from "../types/domain";
import { sendPaged, busyNote } from "./common";
import { clf, cspr, oddsLines, oc2 } from "../meta/cases";
import { openMenu } from "./menu";

const ici = (value: string | undefined): value is ci2 => value !== undefined && (csd as string[]).includes(value);

const fpp = (caseId: ci2): number => {
  const price = cspr(caseId);
  const percent = 100 - CASE_ECONOMY.fivePullDiscountPercent;
  return Math.max(1, Math.round((price.coins * 5 * percent) / 100));
};

const csnm = (player: Player, caseId: ci2): string => t(player, `case.name.${caseId}`);

const pull = async (player: Player, caseId: ci2, count: number, uk: boolean): Promise<void> => {
  const result = oc2(player, caseId, count, uk);
  player.sendMessage(t(player, result.key, result.params));
  if (result.lines && result.lines.length > 0) sendPaged(player, result.lines);
  if (result.ok) await ocd(player, caseId);
};

const ocd = async (player: Player, caseId: ci2): Promise<void> => {
  await sra("ui:case:detail", async () => {
    const price = cspr(caseId);
    const actions = ["coins1", "coins5", "keys1", "log", "list", "menu"];
    const form = new ActionFormData()
      .title(`${csnm(player, caseId)} · ${price.coins} ${CURRENCY.symbol} / ${price.keys} ${t(player, "case.keys.word")}`)
      .body(oddsLines(player, caseId).join("\n").slice(0, 1800))
      .button(`${t(player, "ui.case.open.coins")} ×1 · ${price.coins} ${CURRENCY.symbol}`)
      .button(`${t(player, "ui.case.open.coins")} ×5 · ${fpp(caseId)} ${CURRENCY.symbol}`)
      .button(`${t(player, "ui.case.open.keys")} ×1 · ${price.keys}`)
      .button(t(player, "ui.case.log"))
      .button(t(player, "ui.cases"))
      .button(t(player, "ui.menu"));

    const response = await form.show(player);
    if (response.canceled || response.selection === undefined) {
      busyNote(player, response);
      return;
    }
    switch (actions[response.selection]) {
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
        await pncs(player);
        return;
      default:
        await openMenu(player);
    }
  });
};

export const pncs = async (player: Player): Promise<void> => {
  await sra("ui:cases", async () => {
    const actions: string[] = [];
    const form = new ActionFormData().title(t(player, "ui.cases")).body(t(player, "case.note"));
    for (const caseId of csd) {
      const price = cspr(caseId);
      form.button(`${caseId === "basic" ? "§f" : "§d"}${csnm(player, caseId)} · ${price.coins} ${CURRENCY.symbol}${price.keys > 0 ? ` / ${price.keys} ${t(player, "case.keys.word")}` : ""}`);
      actions.push(caseId);
    }
    form.button(t(player, "ui.case.log"));
    actions.push("log");
    form.button(t(player, "ui.menu"));
    actions.push("menu");

    const response = await form.show(player);
    if (response.canceled || response.selection === undefined) {
      busyNote(player, response);
      return;
    }
    const action = actions[response.selection];
    if (action === "log") {
      sendPaged(player, clf(player.name, 12));
      return;
    }
    if (action === "menu") {
      await openMenu(player);
      return;
    }
    if (ici(action)) await ocd(player, action);
  });
};
