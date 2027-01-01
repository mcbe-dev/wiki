import { CommandPermissionLevel as Level, CustomCommandParamType as Param,
  CustomCommandStatus as Status, system } from '@minecraft/server';
import { roles, setRole } from './roles.js';

export function installRoles(report = () => {}) {
  system.beforeEvents.startup.subscribe(({ customCommandRegistry: reg }) => {
    reg.registerEnum('aw:action', ['set']);
    reg.registerEnum('aw:role', roles);
    const roleParam = { name: 'aw:role', type: Param.Enum };
    function queue(targets, role) {
      if (!targets?.length || !roles.includes(role)) {
        return { status: Status.Failure, message: 'No target or invalid role' };
      }
      const selected = [...targets];
      system.run(() => {
        for (const p of selected) {
          let ok = false;
          try { ok = setRole(p, role); } catch { /* Player left or write failed. */ }
          report('applied', p, role, ok);
        }
      });
      return { status: Status.Success, message: 'Queued ' + selected.length };
    }
    reg.registerCommand({
      name: 'aw:class', description: 'Set the selected players’ job',
      permissionLevel: Level.GameDirectors,
      mandatoryParameters: [{ name: 'aw:action', type: Param.Enum },
        { name: 'targets', type: Param.PlayerSelector }, roleParam]
    }, (origin, action, targets, role) => {
      report('selection', origin, role, targets, action);
      if (action !== 'set') return { status: Status.Failure, message: 'Expected set' };
      return queue(targets, role);
    });
    reg.registerCommand({
      name: 'aw:job', description: 'Choose your own job',
      permissionLevel: Level.Any, cheatsRequired: false,
      mandatoryParameters: [roleParam]
    }, (origin, role) => {
      const p = origin.sourceEntity;
      const targets = p?.typeId === 'minecraft:player' ? [p] : [];
      report('self', origin, role, targets);
      return queue(targets, role);
    });
  });
}
