import { Player } from "@minecraft/server";
import { ActionFormData, ModalFormData } from "@minecraft/server-ui";
import { sra } from "../kernel/guard";
import { t } from "../kernel/i18n";
import { curr, clan2 } from "../meta/config";
import type { cr5 } from "../types/domain";
import { sendPaged, bn, li, no, repo } from "./common";
import {
  aw,
  cl,
  cm,
  co8,
  cs8,
  cc9,
  dw,
  db2,
  dc3,
  if2,
  ip2,
  jc,
  km,
  lc2,
  sb6,
  sh3,
  sr9,
  th,
  wi,
  wb2,
} from "../meta/clans";
import { getTunables } from "../meta/economy";
import { om4 } from "./menu";

const mone = (player: Player, amount: number): string => `${amount} ${curr.symbol}`;

const oc4 = async (player: Player): Promise<void> => {
  await sra("ui:clan:create", async () => {
    const form = new ModalFormData()
      .title(`${t(player, "ui.clan.create")} · ${mone(player, clan2.createCost)}`)
      .textField(`${t(player, "clan.name.invalid")}`, "Night_Watch", { defaultValue: "" })
      .textField(`${t(player, "clan.tag.invalid")}`, "NWT", { defaultValue: "" })
      .submitButton(t(player, "ui.confirm"));
    const response = await form.show(player);
    if (response.canceled || !response.formValues) {
      bn(player, response);
      return;
    }
    repo(player, cc9(player, String(response.formValues[0] ?? ""), String(response.formValues[1] ?? ""), clan2.createCost));
  });
};

const oma = async (player: Player, targetName: string): Promise<void> => {
  await sra("ui:clan:member", async () => {
    const acti = ["officer", "member", "kick", "back"];
    const form = new ActionFormData()
      .title(targetName)
      .body(cm(player).join("\n").slice(0, 1200))
      .button(t(player, "ui.clan.role.officer"))
      .button(t(player, "ui.clan.role.member"))
      .button(t(player, "ui.clan.kick"))
      .button(t(player, "ui.clan"));
    const response = await form.show(player);
    if (response.canceled || response.selection === undefined) {
      bn(player, response);
      return;
    }
    switch (acti[response.selection]) {
      case "officer":
        repo(player, sr9(player, targetName, "officer" as cr5));
        return;
      case "member":
        repo(player, sr9(player, targetName, "member" as cr5));
        return;
      case "kick":
        repo(player, km(player, targetName));
        return;
      default:
        await om(player);
    }
  });
};

const om = async (player: Player): Promise<void> => {
  await sra("ui:clan:members", async () => {
    const lines = cm(player);
    if (lines.length === 0) {
      player.sendMessage(t(player, "clan.notIn"));
      return;
    }
    const doc = co8(player.id);
    const names = doc ? doc.members.slice().sort((left, righ) => righ.points - left.points).map((member) => member.name) : [];
    const acti = [...names, "back"];
    const form = new ActionFormData().title(t(player, "ui.clan.members")).body(lines.join("\n").slice(0, 1800));
    for (const name of names) form.button(name);
    form.button(t(player, "ui.clan"));
    const response = await form.show(player);
    if (response.canceled || response.selection === undefined) {
      bn(player, response);
      return;
    }
    const action = acti[response.selection];
    if (action === "back" || action === undefined) {
      await oc7(player);
      return;
    }
    await oma(player, action);
  });
};

const ob6 = async (player: Player): Promise<void> => {
  await sra("ui:clan:bank", async () => {
    const acti = ["deposit", "withdraw", "back"];
    const form = new ActionFormData()
      .title(t(player, "ui.clan.bank"))
      .body(cs8(player).join("\n").slice(0, 1200))
      .button(t(player, "ui.clan.bank.deposit"))
      .button(t(player, "ui.clan.bank.withdraw"))
      .button(t(player, "ui.clan"));
    const response = await form.show(player);
    if (response.canceled || response.selection === undefined) {
      bn(player, response);
      return;
    }
    const action = acti[response.selection];
    if (action === "back" || action === undefined) {
      await oc7(player);
      return;
    }
    const moda = new ModalFormData()
      .title(action === "deposit" ? t(player, "ui.clan.bank.deposit") : t(player, "ui.clan.bank.withdraw"))
      .textField(`${t(player, "ui.amount")} ${curr.symbol}`, "1000", { defaultValue: "1000" })
      .submitButton(t(player, "ui.confirm"));
    const mr = await moda.show(player);
    if (mr.canceled || !mr.formValues) {
      bn(player, mr);
      return;
    }
    const amount = no(mr.formValues[0], 0);
    repo(player, action === "deposit" ? db2(player, amount) : wb2(player, amount));
  });
};

const oh = async (player: Player): Promise<void> => {
  await sra("ui:clan:home", async () => {
    const acti = ["set", "tp", "back"];
    const form = new ActionFormData()
      .title(t(player, "ui.clan.home"))
      .body(cs8(player).join("\n").slice(0, 1200))
      .button(`${t(player, "ui.clan.home.set")} · ${mone(player, clan2.homeCost)}`)
      .button(`${t(player, "ui.clan.home.tp")} · ${mone(player, clan2.homeTeleportCost)}`)
      .button(t(player, "ui.clan"));
    const response = await form.show(player);
    if (response.canceled || response.selection === undefined) {
      bn(player, response);
      return;
    }
    const action = acti[response.selection];
    if (action === "set") {
      repo(player, sh3(player, clan2.homeCost));
      return;
    }
    if (action === "tp") {
      repo(player, th(player, clan2.homeTeleportCost));
      return;
    }
    await oc7(player);
  });
};

const ow3 = async (player: Player): Promise<void> => {
  await sra("ui:clan:war", async () => {
    const doc = co8(player.id);
    const pending = doc ? doc.wars.filter((war) => !war.matched && war.endsAt > Date.now()) : [];
    const enem = wi().filter((row) => row.id !== (doc ? doc.id : ""));
    const en2 = enem.map((row) => `${row.name} · ${row.members} ${t(player, "clan.war.members")}`);
    const acti = ["declare", "accept", "board", "back"];
    const form = new ActionFormData()
      .title(t(player, "ui.clan.war"))
      .body(
        [
          cs8(player).join("\n"),
          `${t(player, "ui.clan.war.range")}: ${mone(player, clan2.war.stakeMin)}…${mone(player, clan2.war.stakeMax)}, ${t(player, "ui.clan.war.minMembers")}: ${clan2.war.minMembers}`,
        ]
          .join("\n")
          .slice(0, 1600),
      )
      .button(t(player, "ui.clan.war.declare"))
      .button(`${t(player, "ui.clan.war.accept")}${pending.length > 0 ? ` (${pending.length})` : ""}`)
      .button(t(player, "ui.clan.board"))
      .button(t(player, "ui.clan"));

    const response = await form.show(player);
    if (response.canceled || response.selection === undefined) {
      bn(player, response);
      return;
    }
    switch (acti[response.selection]) {
      case "declare": {
        if (en2.length === 0) {
          player.sendMessage(t(player, "clan.enemyNotFound"));
          return;
        }
        const moda = new ModalFormData()
          .title(t(player, "ui.clan.war.declare"))
          .dropdown(t(player, "ui.clan.war.enemy"), en2, { defaultValueIndex: 0 })
          .textField(`${t(player, "ui.clan.war.range")}: ${clan2.war.stakeMin}…${clan2.war.stakeMax}`, String(clan2.war.stakeMin), {
            defaultValue: String(clan2.war.stakeMin),
          })
          .submitButton(t(player, "ui.confirm"));
        const mr = await moda.show(player);
        if (mr.canceled || !mr.formValues) {
          bn(player, mr);
          return;
        }
        const chos = enem[li(en2, mr.formValues[0])];
        if (!chos) {
          player.sendMessage(t(player, "ui.errInput"));
          return;
        }
        repo(player, dw(player, chos.name, no(mr.formValues[1], clan2.war.stakeMin)));
        return;
      }
      case "accept": {
        const firs = pending[0];
        if (!firs) {
          player.sendMessage(t(player, "clan.warNotFound"));
          return;
        }
        const enemy = wi().find((row) => row.id === firs.clanId);
        if (!enemy) {
          player.sendMessage(t(player, "clan.warNotFound"));
          return;
        }
        repo(player, aw(player, enemy.name));
        return;
      }
      case "board": {
        await ob5(player);
        return;
      }
      default:
        await oc7(player);
    }
  });
};

const ob5 = async (player: Player): Promise<void> => {
  await sra("ui:clan:board", async () => {
    const doc = co8(player.id);
    const form = new ModalFormData()
      .title(t(player, "ui.clan.board"))
      .textField(`${t(player, "ui.clan.board.limit")} · ${clan2.boardChars}`, "gg wp", { defaultValue: doc?.board ?? "" })
      .submitButton(t(player, "ui.confirm"));
    const response = await form.show(player);
    if (response.canceled || !response.formValues) {
      bn(player, response);
      return;
    }
    repo(player, sb6(player, String(response.formValues[0] ?? "")));
  });
};

const cd2 = async (player: Player): Promise<void> => {
  const doc = co8(player.id);
  const acti = ["yes", "no"];
  const form = new ActionFormData()
    .title(t(player, "ui.clan.disband"))
    .body(`${t(player, "clan.disbanded", { name: doc?.name ?? "-", fee: 0 }).split(",")[0]}\n${t(player, "ui.clan.disband.warn")}`)
    .button(t(player, "common.yes"))
    .button(t(player, "common.no"));
  const response = await form.show(player);
  if (response.canceled || response.selection === undefined) {
    bn(player, response);
    return;
  }
  if (acti[response.selection] === "yes") repo(player, dc3(player, false));
};

const oi3 = async (player: Player): Promise<void> => {
  await sra("ui:clan:invite", async () => {
    const form = new ModalFormData()
      .title(t(player, "ui.clan.invite"))
      .textField(t(player, "ui.clan.invite.name"), "Steve", { defaultValue: "" })
      .submitButton(t(player, "ui.confirm"));
    const response = await form.show(player);
    if (response.canceled || !response.formValues) {
      bn(player, response);
      return;
    }
    repo(player, ip2(player, String(response.formValues[0] ?? "")));
  });
};

export const oc7 = async (player: Player): Promise<void> => {
  await sra("ui:clan", async () => {
    const doc = co8(player.id);
    const tunables = getTunables();
    if (!doc) {
      const invites = if2(player);
      const acti = ["create", invites.length > 0 ? "join" : "leader", "menu"];
      const form = new ActionFormData()
        .title(t(player, "ui.clan"))
        .body([...cs8(player), `${t(player, "ui.clan.max")}: ${tunables.clanMaxMembers}`].join("\n").slice(0, 1600));
      form.button(`${t(player, "ui.clan.create")} · ${mone(player, clan2.createCost)}`);
      if (invites.length > 0) {
        form.button(`${t(player, "ui.clan.invites")} (${invites.length})`);
      } else {
        form.button(t(player, "ui.clan.leaderboard"));
      }
      form.button(t(player, "ui.menu"));

      const response = await form.show(player);
      if (response.canceled || response.selection === undefined) {
        bn(player, response);
        return;
      }
      const action = acti[response.selection];
      if (action === "create") {
        await oc4(player);
        return;
      }
      if (action === "join") {
        repo(player, jc(player));
        return;
      }
      if (action === "leader") {
        sendPaged(player, cl(player, 10));
        return;
      }
      await om4(player);
      return;
    }

    const acti = ["members", "invite", "board", "home", "bank", "war", "leader", "leave", "disband", "menu"];
    const form = new ActionFormData().title(t(player, "ui.clan")).body(cs8(player).join("\n").slice(0, 1800));
    for (const label of [
      t(player, "ui.clan.members"),
      t(player, "ui.clan.invite"),
      t(player, "ui.clan.board"),
      t(player, "ui.clan.home"),
      t(player, "ui.clan.bank"),
      t(player, "ui.clan.war"),
      t(player, "ui.clan.leaderboard"),
      t(player, "ui.clan.leave"),
      t(player, "ui.clan.disband"),
      t(player, "ui.menu"),
    ]) {
      form.button(label);
    }

    const response = await form.show(player);
    if (response.canceled || response.selection === undefined) {
      bn(player, response);
      return;
    }
    switch (acti[response.selection]) {
      case "members":
        await om(player);
        return;
      case "invite":
        await oi3(player);
        return;
      case "board":
        await ob5(player);
        return;
      case "home":
        await oh(player);
        return;
      case "bank":
        await ob6(player);
        return;
      case "war":
        await ow3(player);
        return;
      case "leader":
        sendPaged(player, cl(player, 10));
        return;
      case "leave":
        repo(player, lc2(player));
        return;
      case "disband":
        await cd2(player);
        return;
      default:
        await om4(player);
    }
  });
};
