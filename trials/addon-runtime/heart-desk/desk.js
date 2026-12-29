import { ItemStack, world } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { balance, tokenId, withdrawal } from "./withdraw.js";

const icon = "textures/items/heartofthesea_closed";
const home = amount => new ActionFormData()
  .title("하트 보관함  |  Heart Desk")
  .body(`보유 하트  §b${amount}§r   /   Balance  §b${amount}§r\n최대 체력은 변하지 않습니다.\nYour max health stays the same.`)
  .button("하트 인출   /   Withdraw", icon)
  .button("조합법   /   Recipe", "textures/items/paper")
  .button("닫기   /   Close");

const recipe = () => new ActionFormData()
  .title("이름표 조합법  |  Name Tag")
  .body("하트 토큰 1개 + 종이 1장 → 이름표 1개\n조합 칸에 하나씩 놓으세요.\n\n1 Heart Token + 1 Paper → 1 Name Tag\nUse any two crafting slots.")
  .button("돌아가기   /   Back");

const confirm = amount => new ActionFormData()
  .title("인출 확인  |  Withdraw")
  .body(`토큰 1개를 받으려면 빈칸이 필요합니다.\nOne token needs one empty slot.\n\n잔액  /  Balance     ${amount}  →  ${amount - 1}`)
  .button("돌아가기   /   Back")
  .button("1개 인출   /   Confirm", icon);

const feedback = {
  paid: "토큰 1개를 받았습니다. / Received 1 token.",
  full: "빈칸을 하나 만드세요. / Free one slot.",
  empty: "남은 하트가 없습니다. / No credits left.",
  stale: "잔액이 바뀌었습니다. 다시 여세요. / Balance changed. Reopen.",
  refunded: "지급 실패로 잔액을 복구했습니다. / Credit restored.",
  check: "잔액과 가방을 확인하세요. / Check your balance and inventory.",
};

export function install({
  put = (bag, slot, token) => bag.setItem(slot, token),
  observe = (player, event, detail, ticket) => {},
} = {}) {
  const sessions = new Map();
  async function open(player) {
    const id = player.id;
    if (sessions.has(id)) {
      observe(player, "busy", null, null);
      return;
    }
    const session = {};
    sessions.set(id, session);
    const active = () => player.isValid && sessions.get(id) === session;
    async function show(page, form) {
      observe(player, "open", page, null);
      const reply = await form.show(player);
      if (!active()) return;
      observe(player, page, reply.canceled ? reply.cancelationReason : reply.selection, null);
      return reply.canceled ? undefined : reply.selection;
    }
    try {
      while (active()) {
        const quote = balance(player);
        const menu = await show("home", home(quote));
        if (!active()) return;
        if (menu === 1) {
          if (await show("recipe", recipe()) === 0) continue;
          return;
        }
        if (menu !== 0) return;
        if (quote === 0) {
          player.sendMessage(feedback.empty);
          observe(player, "result", "empty", null);
          return;
        }
        const ticket = withdrawal(player, quote, new ItemStack(tokenId, 1), put);
        const answer = await show("confirm", confirm(quote));
        if (!active()) return;
        if (answer === 0) continue;
        if (answer !== 1) return;
        const result = ticket();
        observe(player, "result", result, ticket);
        player.sendMessage(feedback[result] ?? feedback.check);
        return;
      }
    } catch (error) {
      if (active()) {
        observe(player, "error", error.name, null);
        player.sendMessage(feedback.check);
      }
    } finally {
      if (sessions.get(id) === session) sessions.delete(id);
    }
  }

  world.afterEvents.playerLeave.subscribe(({ playerId }) => sessions.delete(playerId));
  world.afterEvents.playerSpawn.subscribe(({ player }) => sessions.delete(player.id));
  world.afterEvents.itemUse.subscribe(({ source, itemStack }) => {
    if (itemStack.typeId === "aw:heart_book") void open(source);
  });
  return open;
}
