import { Player } from "@minecraft/server";
import { ActionFormData, ModalFormData } from "@minecraft/server-ui";
import { sra } from "../kernel/guard";
import { t } from "../kernel/i18n";
import { cc3 } from "../meta/config";
import {
  bc4,
  cc,
  co3,
  cl6 as cosmeticsCatalogLines,
  equipCosmetic,
  ph,
  rc3,
} from "../meta/cosmetics";
import type { ck } from "../types/domain";
import { metaOf } from "../meta/economy";
import { bc6, co9, rs2 } from "../meta/referrals";
import { bn, li, repo } from "./common";
import { om4 } from "./menu";
import "./messages";

const kind3: ck[] = ["trail", "prefix", "suffix", "join"];

interface Row {
  label: string;
  kind: string;
  id: string;
}

export const oc = async (player: Player): Promise<void> => {
  await sra("ui:cosmetics", async () => {
    const state = co3(player);
    const cata = cc();
    const rows: Row[] = [];
    if (state.rolls > 0) rows.push({ label: t(player, "cos.roll.button", { rolls: state.rolls }), kind: "roll", id: "" });
    rows.push({ label: `${t(player, "cos.case.button")} · ${cc3.priceCoins} ₡`, kind: "buycase", id: "" });
    for (const row of cata.filter((item) => !state.owned.includes(item.id))) {
      rows.push({ label: `${row.label} · ${row.priceCoins} ₡`, kind: "buy", id: row.id });
    }
    for (const row of cata.filter((item) => state.owned.includes(item.id))) {
      const equipped = state.equipped[row.kind] === row.id;
      rows.push({ label: `${equipped ? "✓" : "·"} ${row.label}`, kind: equipped ? `clear:${row.kind}` : "equip", id: row.id });
    }
    rows.push({ label: t(player, "cos.history.button"), kind: "history", id: "" });
    rows.push({ label: t(player, "ui.menu"), kind: "menu", id: "" });

    const form = new ActionFormData()
      .title(t(player, "ui.cosmetics"))
      .body(cosmeticsCatalogLines(player).join("\n").slice(0, 1800));
    for (const row of rows) form.button(row.label);

    const response = await form.show(player);
    if (response.canceled || response.selection === undefined) {
      bn(player, response);
      return;
    }
    const action = rows[response.selection];
    if (!action) return;
    if (action.kind === "menu") {
      await om4(player);
      return;
    }
    if (action.kind === "history") {
      player.sendMessage(ph(player).join("\n").slice(0, 900));
      return;
    }
    if (action.kind === "roll") {
      const result = rc3(player, state.rolls, true);
      repo(player, result);
      if (result.lines && result.lines.length > 0) player.sendMessage(result.lines.join("\n").slice(0, 900));
      return;
    }
    if (action.kind === "buycase") {
      await orc(player);
      return;
    }
    if (action.kind === "buy") {
      repo(player, bc4(player, action.id));
      return;
    }
    if (action.kind === "equip") {
      const row = cc().find((cand3) => cand3.id === action.id);
      if (row) repo(player, equipCosmetic(player, row.kind, row.id));
      return;
    }
    if (action.kind.startsWith("clear:")) {
      repo(player, equipCosmetic(player, action.kind.slice(6) as (typeof kind3)[number], ""));
    }
  });
};

const orc = async (player: Player): Promise<void> => {
  await sra("ui:cosmetics:roll", async () => {
    const coun2 = [1, 2, 3, 5];
    const labe = coun2.map((count) => `${count} × ${cc3.priceCoins} ₡`);
    const form = new ModalFormData()
      .title(t(player, "cos.case.title"))
      .dropdown(t(player, "cos.count"), labe, { defaultValueIndex: 0 })
      .submitButton(t(player, "ui.confirm"));
    const response = await form.show(player);
    if (response.canceled || !response.formValues) {
      bn(player, response);
      return;
    }
    const index = li(labe, response.formValues[0], 0);
    const result = rc3(player, coun2[index] ?? 1, false);
    repo(player, result);
    if (result.lines && result.lines.length > 0) player.sendMessage(result.lines.join("\n").slice(0, 900));
  });
};

export const or2 = async (player: Player): Promise<void> => {
  await sra("ui:referral", async () => {
    const code = co9(player);
    const acti = ["copy", "enter", "menu"];
    const form = new ActionFormData()
      .title(t(player, "ui.ref"))
      .body(rs2(player).join("\n").slice(0, 1800))
      .button(t(player, "ref.showCode"))
      .button(t(player, "ref.enter"))
      .button(t(player, "ui.menu"));
    const response = await form.show(player);
    if (response.canceled || response.selection === undefined) {
      bn(player, response);
      return;
    }
    const action = acti[response.selection];
    if (action === "menu") {
      await om4(player);
      return;
    }
    if (action === "copy") {
      player.sendMessage(
        code.length > 0 ? `${t(player, "ref.copyHint", { code })}\n${t(player, "ref.copyRule")}` : t(player, "ref.noCode"),
      );
      return;
    }
    if (metaOf(player).refBy.length > 0) {
      player.sendMessage(t(player, "ref.exists"));
      return;
    }
    const moda = new ModalFormData()
      .title(t(player, "ref.enter"))
      .textField(t(player, "ref.field"), "abcdef23", { defaultValue: "" })
      .submitButton(t(player, "ui.confirm"));
    const fill2 = await moda.show(player);
    if (fill2.canceled || !fill2.formValues) {
      bn(player, fill2);
      return;
    }
    repo(player, bc6(player, String(fill2.formValues[0] ?? "")));
  });
};
