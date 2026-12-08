import { Player } from "@minecraft/server";
import { ActionFormData, ModalFormData } from "@minecraft/server-ui";
import { sra } from "../kernel/guard";
import { t } from "../kernel/i18n";
import { CURRENCY, MARKET } from "../meta/config";
import { busyNote, labelIndex, no, report } from "./common";
import {
  buyListing,
  canc,
  createListing,
  ip,
  lo,
  ml,
  mps,
  ms2,
  ol,
} from "../meta/market";
import type { lis4 } from "../types/domain";
import { openMenu } from "./menu";

const sn = (typeId: string): string => typeId.replace("minecraft:", "");

const srtd = (): lis4[] => ol().sort((left, righ) => left.price - righ.price);

const pgsl = (page: number): { rows: lis4[]; page: number; pages: number } => {
  const open = srtd();
  const pages = Math.max(1, Math.ceil(open.length / mps));
  const current = Math.min(Math.max(page, 0), pages - 1);
  return { rows: open.slice(current * mps, current * mps + mps), page: current, pages };
};

const pnsl = async (player: Player): Promise<void> => {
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
      .textField(`${t(player, "ui.price")} ${CURRENCY.symbol} · ${MARKET.minPrice}…${MARKET.maxPrice}`, "1000", {
        defaultValue: String(usab[0]?.suggest ?? MARKET.minPrice),
      })
      .submitButton(t(player, "ui.confirm"));

    const response = await form.show(player);
    if (response.canceled || !response.formValues) {
      busyNote(player, response);
      return;
    }
    const chos = usab[labelIndex(labe, response.formValues[0])];
    if (!chos) {
      player.sendMessage(t(player, "ui.errInput"));
      return;
    }
    report(player, createListing(player, chos.slot, no(response.formValues[1], 1), no(response.formValues[2], chos.suggest)));
  });
};

const oml = async (player: Player): Promise<void> => {
  await sra("ui:market:mine", async () => {
    const mine = lo(player.id);
    const actions: string[] = [];
    const form = new ActionFormData().title(t(player, "ui.market.mine"));
    if (mine.length === 0) {
      form.body(t(player, "ui.err.nothing"));
    } else {
      form.body(
        mine
          .map((row) => `${sn(row.item.typeId)} x${row.item.amount} · ${row.price} ${CURRENCY.symbol} · ${Math.max(0, Math.round((row.expiresAt - Date.now()) / 86_400_000))} ${t(player, "ui.days")}`)
          .join("\n"),
      );
      for (const row of mine) {
        form.button(`${t(player, "ui.market.cancel")} · ${sn(row.item.typeId)} x${row.item.amount}`);
        actions.push(row.id);
      }
    }
    form.button(t(player, "ui.market"));
    const tail = actions.length;
    const response = await form.show(player);
    if (response.canceled || response.selection === undefined) {
      busyNote(player, response);
      return;
    }
    if (response.selection < tail) {
      const id = actions[response.selection];
      if (id) report(player, canc(player, id));
      return;
    }
    await pnbr(player, 0);
  });
};

const pnsr = async (player: Player): Promise<void> => {
  await sra("ui:market:search", async () => {
    const form = new ModalFormData()
      .title(t(player, "ui.market.search"))
      .textField(t(player, "ui.market.search"), "diamond", { defaultValue: "" })
      .submitButton(t(player, "ui.confirm"));
    const response = await form.show(player);
    if (response.canceled || !response.formValues) {
      busyNote(player, response);
      return;
    }
    const foun = ms2(String(response.formValues[0] ?? "")).slice(0, mps);
    if (foun.length === 0) {
      player.sendMessage(t(player, "ui.pick.none"));
      return;
    }
    player.sendMessage(
      foun
        .map((row) => `${sn(row.item.typeId)} x${row.item.amount} · ${row.price} ${CURRENCY.symbol} · ${row.sellerName} · #${row.id}`)
        .join("\n"),
    );
  });
};

export const pnbr = async (player: Player, page: number): Promise<void> => {
  await sra("ui:market:browse", async () => {
    const view = pgsl(page);
    const actions: string[] = [];
    const form = new ActionFormData().title(t(player, "ui.market")).body(ml(player, view.page).join("\n").slice(0, 1800));

    for (const lis3 of view.rows) {
      form.button(`${t(player, "ui.market.buy")} · ${sn(lis3.item.typeId)} x${lis3.item.amount} · ${lis3.price} ${CURRENCY.symbol}`);
      actions.push(`buy:${lis3.id}`);
    }
    if (view.page > 0) {
      form.button(t(player, "ui.market.prev"));
      actions.push("prev");
    }
    if (view.page < view.pages - 1) {
      form.button(t(player, "ui.market.next"));
      actions.push("next");
    }
    form.button(t(player, "ui.market.sell"));
    actions.push("sell");
    form.button(t(player, "ui.market.mine"));
    actions.push("mine");
    form.button(t(player, "ui.market.search"));
    actions.push("search");
    form.button(t(player, "ui.menu"));
    actions.push("menu");

    const response = await form.show(player);
    if (response.canceled || response.selection === undefined) {
      busyNote(player, response);
      return;
    }
    const action = actions[response.selection];
    if (!action) return;
    if (action.startsWith("buy:")) {
      report(player, buyListing(player, action.slice(4)));
      return;
    }
    if (action === "prev") {
      await pnbr(player, view.page - 1);
      return;
    }
    if (action === "next") {
      await pnbr(player, view.page + 1);
      return;
    }
    if (action === "sell") {
      await pnsl(player);
      return;
    }
    if (action === "mine") {
      await oml(player);
      return;
    }
    if (action === "search") {
      await pnsr(player);
      return;
    }
    await openMenu(player);
  });
};

export const om2 = async (player: Player): Promise<void> => {
  await pnbr(player, 0);
};

export const mal = (count: number): lis4[] =>
  ol()
    .sort((left, righ) => righ.createdAt - left.createdAt)
    .slice(0, count);
