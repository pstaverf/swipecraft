import { Player } from "@minecraft/server";
import { ActionFormData, ModalFormData } from "@minecraft/server-ui";
import { sra } from "../kernel/guard";
import { t } from "../kernel/i18n";
import { curr, mark2 } from "../meta/config";
import { bn, li, no, repo } from "./common";
import {
  bl2,
  cl2,
  cl5,
  ip,
  lo,
  ml,
  mps,
  ms2,
  ol,
} from "../meta/market";
import type { list4 } from "../types/domain";
import { om4 } from "./menu";

const sn = (typeId: string): string => typeId.replace("minecraft:", "");

const sort2 = (): list4[] => ol().sort((left, righ) => left.price - righ.price);

const ps2 = (page: number): { rows: list4[]; page: number; pages: number } => {
  const open = sort2();
  const pages = Math.max(1, Math.ceil(open.length / mps));
  const curr2 = Math.min(Math.max(page, 0), pages - 1);
  return { rows: open.slice(curr2 * mps, curr2 * mps + mps), page: curr2, pages };
};

const os5 = async (player: Player): Promise<void> => {
  await sra("ui:market:sell", async () => {
    const rows = ip(player, 24);
    const usab = rows.filter((row) => !row.forbidden);
    if (usab.length === 0) {
      player.sendMessage(rows.length === 0 ? t(player, "eco.sell.empty") : t(player, "mkt.forbidden"));
      return;
    }
    const labe = usab.map((row) => row.label);
    const form = new ModalFormData()
      .title(t(player, "ui.market.sell"))
      .dropdown(t(player, "ui.pick.item"), labe, { defaultValueIndex: 0 })
      .textField(t(player, "ui.amount"), "1", { defaultValue: "1" })
      .textField(`${t(player, "ui.price")} ${curr.symbol} · ${mark2.minPrice}…${mark2.maxPrice}`, "1000", {
        defaultValue: String(usab[0]?.suggest ?? mark2.minPrice),
      })
      .submitButton(t(player, "ui.confirm"));

    const response = await form.show(player);
    if (response.canceled || !response.formValues) {
      bn(player, response);
      return;
    }
    const chos = usab[li(labe, response.formValues[0])];
    if (!chos) {
      player.sendMessage(t(player, "ui.errInput"));
      return;
    }
    repo(player, cl5(player, chos.slot, no(response.formValues[1], 1), no(response.formValues[2], chos.suggest)));
  });
};

const oml = async (player: Player): Promise<void> => {
  await sra("ui:market:mine", async () => {
    const mine = lo(player.id);
    const acti: string[] = [];
    const form = new ActionFormData().title(t(player, "ui.market.mine"));
    if (mine.length === 0) {
      form.body(t(player, "ui.err.nothing"));
    } else {
      form.body(
        mine
          .map((row) => `${sn(row.item.typeId)} x${row.item.amount} · ${row.price} ${curr.symbol} · ${Math.max(0, Math.round((row.expiresAt - Date.now()) / 86_400_000))} ${t(player, "ui.days")}`)
          .join("\n"),
      );
      for (const row of mine) {
        form.button(`${t(player, "ui.market.cancel")} · ${sn(row.item.typeId)} x${row.item.amount}`);
        acti.push(row.id);
      }
    }
    form.button(t(player, "ui.market"));
    const tail = acti.length;
    const response = await form.show(player);
    if (response.canceled || response.selection === undefined) {
      bn(player, response);
      return;
    }
    if (response.selection < tail) {
      const id = acti[response.selection];
      if (id) repo(player, cl2(player, id));
      return;
    }
    await ob2(player, 0);
  });
};

const os3 = async (player: Player): Promise<void> => {
  await sra("ui:market:search", async () => {
    const form = new ModalFormData()
      .title(t(player, "ui.market.search"))
      .textField(t(player, "ui.market.search"), "diamond", { defaultValue: "" })
      .submitButton(t(player, "ui.confirm"));
    const response = await form.show(player);
    if (response.canceled || !response.formValues) {
      bn(player, response);
      return;
    }
    const foun2 = ms2(String(response.formValues[0] ?? "")).slice(0, mps);
    if (foun2.length === 0) {
      player.sendMessage(t(player, "ui.pick.none"));
      return;
    }
    player.sendMessage(
      foun2
        .map((row) => `${sn(row.item.typeId)} x${row.item.amount} · ${row.price} ${curr.symbol} · ${row.sellerName} · #${row.id}`)
        .join("\n"),
    );
  });
};

export const ob2 = async (player: Player, page: number): Promise<void> => {
  await sra("ui:market:browse", async () => {
    const view = ps2(page);
    const acti: string[] = [];
    const form = new ActionFormData().title(t(player, "ui.market")).body(ml(player, view.page).join("\n").slice(0, 1800));

    for (const list3 of view.rows) {
      form.button(`${t(player, "ui.market.buy")} · ${sn(list3.item.typeId)} x${list3.item.amount} · ${list3.price} ${curr.symbol}`);
      acti.push(`buy:${list3.id}`);
    }
    if (view.page > 0) {
      form.button(t(player, "ui.market.prev"));
      acti.push("prev");
    }
    if (view.page < view.pages - 1) {
      form.button(t(player, "ui.market.next"));
      acti.push("next");
    }
    form.button(t(player, "ui.market.sell"));
    acti.push("sell");
    form.button(t(player, "ui.market.mine"));
    acti.push("mine");
    form.button(t(player, "ui.market.search"));
    acti.push("search");
    form.button(t(player, "ui.menu"));
    acti.push("menu");

    const response = await form.show(player);
    if (response.canceled || response.selection === undefined) {
      bn(player, response);
      return;
    }
    const action = acti[response.selection];
    if (!action) return;
    if (action.startsWith("buy:")) {
      repo(player, bl2(player, action.slice(4)));
      return;
    }
    if (action === "prev") {
      await ob2(player, view.page - 1);
      return;
    }
    if (action === "next") {
      await ob2(player, view.page + 1);
      return;
    }
    if (action === "sell") {
      await os5(player);
      return;
    }
    if (action === "mine") {
      await oml(player);
      return;
    }
    if (action === "search") {
      await os3(player);
      return;
    }
    await om4(player);
  });
};

export const om3 = async (player: Player): Promise<void> => {
  await ob2(player, 0);
};

export const mal = (count: number): list4[] =>
  ol()
    .sort((left, righ) => righ.createdAt - left.createdAt)
    .slice(0, count);
