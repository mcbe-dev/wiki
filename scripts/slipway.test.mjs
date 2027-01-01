import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createHash } from 'node:crypto';
import { unzipSync } from 'fflate';
import { build, files } from '../trials/addon-runtime/slipway/build.mjs';
import { layout } from '../trials/addon-runtime/slipway/ui.mjs';

const results = JSON.parse(readFileSync(new URL('../trials/addon-runtime/results/slipway.json', import.meta.url)));
const host = layout().small_chest_panel.modifications[0].value[0]['slip_host@common.root_panel'];
const child = (p,k) => p.controls.find(v => Object.hasOwn(v,k))?.[k];
const stack = child(host,'slip_stack');
const player = child(stack,'slip_player');

test('Slipway ships a standalone RP identical to the one in the separate lab pair', t => {
  const dir = mkdtempSync(join(tmpdir(),'slipway-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const rp = join(dir,'rp'), lab = join(dir,'lab');
  build(rp,false);
  build(lab,true);
  const archive = readFileSync(join(rp,'Slipway.mcpack'));
  assert.ok(!existsSync(join(rp,'behavior_packs')));
  assert.ok(!existsSync(join(rp,'SlipwayLab.mcaddon')));
  const packs = unzipSync(readFileSync(join(lab,'SlipwayLab.mcaddon')));
  assert.deepEqual(archive,Buffer.from(packs['resource_packs.mcpack']));
  assert.equal(createHash('sha256').update(archive).digest('hex'),results.rpSha256);
  const raw = unzipSync(archive);
  assert.equal(Object.keys(raw).length,7);
  assert.deepEqual(JSON.parse(Buffer.from(raw['ui/chest_screen.json'])),layout());
  assert.ok(!Object.keys(raw).some(n=>n.startsWith('scripts/')));
  assert.equal(files().behavior_packs['manifest.json'].dependencies[1].version,'2.12.0');
});

test('The title, full input root and real templates survive the modification', () => {
  assert.match(host.ignored,/\$container_size = 27/);
  assert.match(host.ignored,/\$slip_title = 'Slipway'/);
  assert.equal(host.type,undefined);
  const gate = layout()['small_chest_panel/root_panel'].modifications[0].value[0];
  assert.equal(gate.source_control_name,'slip_gate');
  assert.equal(gate.target_property_name,'#visible');
  assert.equal(child(host,'slip_gate').property_bag['#regular'],false);
  assert.ok(child(child(stack,'slip_top'),'slip_grid@chest.small_chest_grid'));
  assert.ok(child(player,'slip_inventory@common.inventory_panel_bottom_half_with_label'));
  assert.ok(child(player,'slip_hotbar@common.hotbar_grid_template'));
  assert.deepEqual(child(host,'selected@common.inventory_selected_icon_button'),{});
  assert.equal(child(player,'slip_switch').toggle_default_state,true);
  assert.equal(stack.orientation,'vertical');
  assert.deepEqual(stack.controls.map(v=>Object.keys(v)[0]),['slip_top','slip_detail','lift_cell','slip_player']);
  assert.deepEqual(child(host,'slip_source').controls.map(v=>Object.values(v)[0].collection_index),[4,8]);
  assert.ok(child(stack,'slip_detail').bindings.some(b=>b.source_property_name==='(#reverse = #folded)'));
  assert.ok(child(stack,'lift_cell').bindings.some(b=>b.source_property_name==='(#plain * .5)' && b.target_property_name==='#size_binding_y_absolute'));
});

test('Client rectangles agree with a fixed grid, a toggle reset and the name override', () => {
  for (const [kind,prefix] of [['release','rp'],['entity','entity']]) {
    const {frames,clientPixels,gui} = results[kind];
    const start = frames[prefix+'Hover'];
    for (const frame of Object.values(frames)) assert.deepEqual(frame.slip_grid,start.slip_grid);
    const dy = 32 * clientPixels[1] / gui[1];
    for(const key of ['slip_player','slip_hotbar','slip_switch']) {
      assert.deepEqual(frames[prefix+'Reset'][key],start[key]);
      for(const i of ['Open',kind==='release'?'Auto':'Pin','Moved']) {
        assert.ok(Math.abs(frames[prefix+i][key][1]-start[key][1]-dy)<=1);
      }
    }
  }
  const {rpLift,rpAgain2} = results.release.frames;
  assert.deepEqual(rpAgain2.slip_player,rpLift.slip_player);
  assert.equal(rpLift.slip_player[1]-results.release.frames.rpReset.slip_player[1],66);
  assert.deepEqual(results.entity.frames.entityFlip.slip_player,results.entity.frames.entityReset.slip_player);
});

test('In a live 27-slot entity, count changes move the inventory along one axis and fill along the other', () => {
  const {counts,clientPixels:[w,h],gui:[gw,gh],frames} = results.entity;
  assert.deepEqual(counts.map(x=>x.quantity),[12,56,28,14,7,3,1]);
  for (const {quantity,measure,lift_cell,slip_player,slip_grid} of counts) {
    const shown = quantity === 1 ? 0 : quantity;
    assert.ok(Math.abs(measure[2]-shown*2*w/gw)<=1);
    assert.ok(Math.abs(lift_cell[3]-shown*.5*h/gh)<=1);
    assert.ok(Math.abs(slip_player[1]-frames.entityHover.slip_player[1]-lift_cell[3])<=1);
    assert.deepEqual(slip_grid,frames.entityHover.slip_grid);
    assert.equal(measure[3],lift_cell[3]);
  }
  const shots = new URL('../static/img/design/addon-runtime/slipway/', import.meta.url);
  for(const name of [...Object.keys(results.release.frames),...Object.keys(frames),'rpGap2','rpHold2','rpAfter2',...counts.map(c=>'quantity'+c.quantity)]) {
    assert.equal(readFileSync(new URL(name+'.png',shots)).toString('ascii',1,4),'PNG');
  }
});
