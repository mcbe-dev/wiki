// Ordinary chest slots can change while the window is open. Read them afresh before each step.
const recipes = new Map([
  ['minecraft:clay_ball', ['minecraft:brick', 20]],
  ['minecraft:sand', ['minecraft:glass', 10]],
]);

function consume(box, index, stack) {
  if (stack.amount === 1) box.setItem(index);
  else {
    stack.amount--;
    box.setItem(index, stack);
  }
}

export function step(box, state, create) {
  const input = box.getItem(0), fuel = box.getItem(1), output = box.getItem(2);
  const recipe = recipes.get(input?.typeId);
  if (!recipe || !input.isStackableWith(create(input.typeId))) {
    state.input = '';
    state.work = 0;
    return 'idle';
  }
  if (input.typeId !== state.input) {
    state.input = input.typeId;
    state.work = 0;
  }
  const [product, cost] = recipe;
  const result = create(product);
  if (output && (output.amount >= output.maxAmount || !output.isStackableWith(result))) return 'blocked';
  if (!state.heat) {
    if (!fuel?.isStackableWith(create('minecraft:stick'))) return 'cold';
    consume(box, 1, fuel);
    state.heat = 30;
  }
  state.heat--;
  state.work++;
  if (state.work < cost) return 'burn';
  if (output) result.amount = output.amount + 1;
  consume(box, 0, input);
  box.setItem(2, result);
  state.work = 0;
  return 'done';
}
