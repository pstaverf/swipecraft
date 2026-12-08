import { Player } from "@minecraft/server";
import { ActionFormData, ModalFormData } from "@minecraft/server-ui";
import { sra } from "../kernel/guard";
import { t } from "../kernel/i18n";
import { CURRENCY, TRANSFERS } from "../meta/config";
import { sendPaged, busyNote, bn, no, op, report } from "./common";
import { bala, ct, getTunables, lock, sllh, transfer, wl } from "../meta/economy";
import { ll } from "../meta/progress";
import { pnpr } from "./progress";
import { openMenu } from "./menu";

export const pntp = async (player: Player): Promise<void> => {
  await sra("ui:top", async () => {
    const knds = ["kills", "coins", "points"] as const;
    const labe = [t(player, "ui.top.kills"), t(player, "ui.top.coins"), t(player, "ui.top.points")];
    const form = new ActionFormData().title(t(player, "ui.top")).body(labe.join("\n"));
    for (const label of labe) form.button(label);
    form.button(t(player, "ui.close"));
    const response = await form.show(player);
    if (response.canceled || response.selection === undefined) {
      busyNote(player, response);
      return;
    }
    const kind = knds[response.selection];
    if (!kind) return;
    sendPaged(player, ll(player, kind));
  });
};

const otf = async (player: Player): Promise<void> => {
  await sra("ui:transfer", async () => {
    const cand = op(player.id).map((cndd) => cndd.name);
    if (cand.length === 0) {
      player.sendMessage(t(player, "ui.err.noPlayer"));
      return;
    }
    const tunables = getTunables();
    const amou = `${t(player, "ui.amount")} ${CURRENCY.symbol} · ${t(player, "eco.transfer.min", { min: TRANSFERS.minAmount })} · ${t(player, "eco.transfer.max", { max: tunables.maxTransferPerTx })}`;
    const form = new ModalFormData()
      .title(t(player, "ui.transfer"))
      .dropdown(t(player, "ui.pick.player"), cand, { defaultValueIndex: 0 })
      .textField(amou, "1000", { defaultValue: "1000" })
      .submitButton(t(player, "ui.confirm"));

    const response = await form.show(player);
    if (response.canceled || !response.formValues) {
      busyNote(player, response);
      return;
    }
    const values = response.formValues;
    const target = bn(String(values[0] ?? ""));
    const amount = no(values[1], 0);
    if (!target || amount <= 0) {
      player.sendMessage(t(player, "ui.errInput"));
      return;
    }
    report(player, transfer(player, target, amount));
  });
};

const osh = async (player: Player): Promise<void> => {
  await sra("ui:wallet:sell", async () => {
    const form = new ModalFormData()
      .title(t(player, "ui.sell.held"))
      .textField(`${t(player, "ui.amount")} — 1…64`, "1", { defaultValue: "1" })
      .submitButton(t(player, "ui.confirm"));
    const response = await form.show(player);
    if (response.canceled || !response.formValues) {
      busyNote(player, response);
      return;
    }
    report(player, sllh(player, no(response.formValues[0], 1)));
    player.sendMessage(
      t(player, "eco.wallet.balance", {
        coins: bala(player),
        locked: lock(player),
        symbol: CURRENCY.symbol,
      }),
    );
  });
};

export const ow = async (player: Player): Promise<void> => {
  await sra("ui:wallet", async () => {
    const form = new ActionFormData()
      .title(t(player, "ui.wallet"))
      .body(wl(player).join("\n").slice(0, 1800))
      .button(t(player, "ui.transfer"))
      .button(t(player, "ui.sell.held"))
      .button(t(player, "ui.progress"))
      .button(t(player, "ui.top"))
      .button(t(player, "ui.menu"));
    const response = await form.show(player);
    if (response.canceled || response.selection === undefined) {
      busyNote(player, response);
      return;
    }
    if (response.selection === 0) {
      await otf(player);
      return;
    }
    if (response.selection === 1) {
      await osh(player);
      return;
    }
    if (response.selection === 2) {
      await pnpr(player);
      return;
    }
    if (response.selection === 3) {
      await pntp(player);
      return;
    }
    await openMenu(player);
  });
};
