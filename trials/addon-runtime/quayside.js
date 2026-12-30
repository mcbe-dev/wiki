import { Player, system } from '@minecraft/server';
import { ActionFormData } from '@minecraft/server-ui';

const lab = false;
const routes = [
  'Keel Point', 'Cedar Quay', 'The Narrows', 'Lightship', 'Old Salt',
  'Lantern Key', 'Beacon Hill', 'Whitecap', 'Sunken Jetty', 'Blue Spit',
  'Windward', 'West Ferry',
];
const trials = ['grid', 'stack', 'blank', 'pad', 'exact', 'step', 'fixed', 'tower', 'bay', 'pier'];
const commands = { empty: 0, few: 3, fit: 4, more: 5, all: 12, stock: 2 };
const log = info => {
  if (lab) console.warn('AW-QUAYS ' + JSON.stringify({ tick: system.currentTick, ...info }));
};

system.afterEvents.scriptEventReceive.subscribe(({ id, sourceEntity: player, message }) => {
  if (id !== 'aw:quays' || !(player instanceof Player)) return;
  const [name, raw = '0'] = message.trim().split(/\s+/);
  const diagnostic = lab && trials.includes(name);
  if (!diagnostic && !Object.hasOwn(commands, name)) return;
  const n = diagnostic ? Number(raw) : commands[name];
  if (!Number.isInteger(n) || n < 0 || n > routes.length) return;
  const title = diagnostic || name === 'empty'
    ? 'Quayside ' + name : name === 'stock' ? 'Other routes' : 'Quayside';
  system.runTimeout(() => {
    if (!player.isValid) return;
    const form = new ActionFormData().title(title).body(n ? 'Stops  ' + n : 'No departures');
    for (let i = 0; i < n; i++) form.button(String(i + 1).padStart(2, '0') + '   ' + routes[i]);
    log({ op: 'open', name, n });
    form.show(player).then(r => {
      const result = r.canceled ? r.cancelationReason : r.selection;
      log({ op: 'reply', name, n, result });
      if (!r.canceled && typeof result === 'number' && Number.isInteger(result) && result >= 0 && result < n && player.isValid) {
        player.sendMessage('Route ' + (result + 1) + ' | ' + routes[result]);
      }
    }).catch(e => log({ op: 'fail', name, n, message: String(e) }));
  }, 5);
});
