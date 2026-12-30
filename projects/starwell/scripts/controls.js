// Face the console so the native Open action is available from the first frame.
// Keep the eye outside the box. Let Bedrock perform the interaction itself.
export const consoleBox={width:3.4,height:3.0};
export const faceDistance=.24;
export function spot(player) {
  const eye=player.getHeadLocation();
  return {x:eye.x,y:eye.y-consoleBox.height/2,z:eye.z+consoleBox.width/2+faceDistance};
}

const snapshot="starwell:controls_v1";
export function controls(input,hud,visibility) {
  // Parent switches can affect their children. Read everything before the first write
  // and restore parents first, including any per-direction restrictions.
  const categories=[input.Camera,input.Movement,input.LateralMovement,input.Jump,input.Sneak,
    input.Mount,input.Dismount,input.MoveForward,input.MoveBackward,input.MoveLeft,input.MoveRight];
  const elements=[hud.TouchControls,hud.ToolTips,hud.Hotbar,hud.Crosshair];
  function setPermissions(p,saved) {
    const permissions=p.inputPermissions;
    for(const id of categories) {
      const enabled=saved?.enabled.includes(id) ?? false;
      if(permissions.isPermissionCategoryEnabled(id)!==enabled)
        permissions.setPermissionCategory(id,enabled);
    }
  }
  function setHud(p,hidden) {
    const d=p.onScreenDisplay;
    for(const id of elements) {
      const hide=hidden.includes(id);
      if(d.isForcedHidden(id)!==hide)
        d.setHudVisibility(hide?visibility.Hide:visibility.Reset,[id]);
    }
  }
  function acquire(p) {
    // A disconnect is a read-only event. Keep the original state across rejoin.
    const previous=p.getDynamicProperty(snapshot);
    if(typeof previous==="string") return JSON.parse(previous);
    const saved={enabled:categories.filter(id=>p.inputPermissions.isPermissionCategoryEnabled(id)),
      hidden:elements.filter(id=>p.onScreenDisplay.isForcedHidden(id)),rotation:p.getRotation()};
    p.setDynamicProperty(snapshot,JSON.stringify(saved));
    return saved;
  }
  function sync(s) {
    const p=s.player;
    const rotation=p.getRotation();
    if(rotation.x || rotation.y) p.setRotation({x:0,y:0});
    setPermissions(p,null);
    // Keep native Open available on the entity title and Pause on the settings HUD.
    setHud(p,s.open || s.mode==="pending" ? elements : [...s.saved.hidden,hud.Hotbar,hud.Crosshair]);
  }
  function restore(p) {
    const previous=p.getDynamicProperty(snapshot);
    if(typeof previous!=="string") return;
    const saved=JSON.parse(previous);
    setPermissions(p,saved);
    setHud(p,saved.hidden);
    p.setRotation(saved.rotation);
    p.setDynamicProperty(snapshot,undefined);
  }
  return {acquire,sync,restore};
}

