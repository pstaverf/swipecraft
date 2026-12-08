import { Player, world } from "@minecraft/server";
import { ActionFormData, FormCancelationReason } from "@minecraft/server-ui";
import { t } from "../kernel/i18n";

export interface ur {
  ok: boolean;
  key: string;
  params?: Record<string, string | number>;
}

export interface ub {
  title: string;
  body: string[];
  buttons: string[];
}

export const repo = (player: Player, result: ur): void => {
  player.sendMessage(`${result.ok ? "§a✓" : "§c✗"} ${t(player, result.key, result.params)}`);
};

export const sendPaged = (player: Player, lines: string[], limit = 900): number => {
  const pages: string[] = [];
  let curr2 = "";
  for (const line of lines) {
    const text = String(line ?? "");
    if (text.length > limit) {
      if (curr2.length > 0) pages.push(curr2);
      curr2 = "";
      for (let index = 0; index < text.length; index += limit) pages.push(text.slice(index, index + limit));
      continue;
    }
    if (curr2.length === 0) curr2 = text;
    else if (curr2.length + 1 + text.length <= limit) curr2 = `${curr2}\n${text}`;
    else {
      pages.push(curr2);
      curr2 = text;
    }
  }
  if (curr2.length > 0) pages.push(curr2);
  for (const page of pages) player.sendMessage(page);
  return pages.length;
};

export const note = (player: Player, lines: string[]): void => {
  if (lines.length === 0) {
    player.sendMessage(t(player, "ui.pick.none"));
    return;
  }
  for (const line of lines) player.sendMessage(line);
};

export const op = (ei3?: string): Player[] =>
  world.getAllPlayers().filter((cand3) => cand3.id !== ei3);

export const bn2 = (name: string): Player | undefined =>
  op().find((cand3) => cand3.name.toLowerCase() === name.trim().toLowerCase());

export const bn = (
  player: Player,
  response: { canceled?: boolean; cancelationReason?: FormCancelationReason },
): void => {
  if (response.canceled && response.cancelationReason === FormCancelationReason.UserBusy) {
    player.sendMessage(t(player, "ui.busy"));
  }
};

export const no = (value: unknown, fall = 0): number => {
  if (typeof value === "number") return Number.isFinite(value) ? Math.floor(value) : fall;
  if (typeof value === "boolean") return value ? 1 : 0;
  if (typeof value !== "string") return fall;
  const clea = value.replace(/[^\d.-]/g, "");
  if (clea.length === 0) return fall;
  const pars = Number(clea);
  return Number.isFinite(pars) ? Math.floor(pars) : fall;
};

export const li = (labe: readonly string[], value: unknown, fall = 0): number => {
  if (typeof value === "number") return Number.isInteger(value) && value >= 0 && value < labe.length ? value : fall;
  if (typeof value !== "string" || value.length === 0) return fall;
  const exac = labe.findIndex((label) => label === value);
  if (exac >= 0) return exac;
  const part2 = labe.findIndex((label) => label.includes(value));
  return part2 >= 0 ? part2 : fall;
};

export const lo2 = (values: readonly string[], index: unknown): string | undefined => {
  const posi = typeof index === "number" ? index : Number(index);
  if (!Number.isInteger(posi) || posi < 0 || posi >= values.length) return undefined;
  return values[posi];
};

export const pn = (): string[] => op().map((cand3) => cand3.name);

export const pp3 = async (player: Player, es5 = true): Promise<Player | undefined> => {
  const list = op(es5 ? player.id : undefined);
  if (list.length === 0) {
    player.sendMessage(t(player, "ui.err.noPlayer"));
    return undefined;
  }
  const form = new ActionFormData().title(t(player, "ui.pick.player")).body(`${list.length}`);
  for (const cand3 of list) form.button(cand3.name);
  form.button(t(player, "ui.close"));
  const response = await form.show(player);
  if (response.canceled || response.selection === undefined) {
    bn(player, response);
    return undefined;
  }
  if (response.selection >= list.length) return undefined;
  return list[response.selection];
};

export const lm2 = async (inpu: ub, player: Player): Promise<number | undefined> => {
  const form = new ActionFormData().title(inpu.title).body(inpu.body.join("\n").slice(0, 1800));
  for (const label of inpu.buttons) form.button(label);
  const response = await form.show(player);
  if (response.canceled || response.selection === undefined) {
    bn(player, response);
    return undefined;
  }
  return response.selection;
};
