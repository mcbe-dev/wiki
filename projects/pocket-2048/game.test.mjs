import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {dictionary} from "./languages.mjs";
import {files} from "./ui.mjs";
import {frame,open,press,rank,read,readRanks,steer} from "./scripts/app.js";
import {actionAt,blockTextures,buttonBase,buttonCount,buttonSlot,fields,filler,items,lead,neighbour,pack,sizes,slotCount,themes} from "./scripts/layout.js";
import {canMove,create,dayOf,maxExp,modeIds,modes,slide,undo,validGame} from "./scripts/rules.js";
import {translator} from "./scripts/translate.js";

const t=translator(dictionary,"en_US"),day=86400000,owner={id:"1",name:"Alex"};
const board=rows=>rows.join(" ").split(/\s+/).map(Number);
const withBoard=(mode,cells,extra={})=>({...create(mode,1),board:cells,top:Math.max(...cells),...extra});
const boot=(raw,now=day,ranks=readRanks())=>open(read(raw),t,ranks,owner,now,()=>.5);
const shown=(app,id,now=day)=>id==="view" ? frame(app,now).panel : frame(app,now).texts[id];
const put=(app,cells,extra)=>{ app.data.games[app.data.mode]=withBoard(app.data.mode,cells,extra); };
const nearlyFull=board(["1 2 1 2","2 1 2 1","1 2 1 2","2 1 3 3"]);

test("merges each pair once toward the move",()=>{
  const game=withBoard("classic",board(["1 1 1 1","2 2 3 0","0 0 0 0","1 0 0 1"]));
  const move=slide(game,"L");
  assert.equal(move.gain,4+4+8+4);
  assert.deepEqual(game.board.slice(0,2),[2,2]);
  assert.deepEqual(game.board.slice(4,6),[3,3]);
  assert.equal(game.board[12],2);
  assert.deepEqual(move.travel.slice(0,4),[0,1,1,2]);
});
test("each direction packs toward its own edge",()=>{
  for(const [dir,at] of [["L",4],["R",7],["U",1],["D",13]]) {
    const game=withBoard("classic",board(["0 0 0 0","0 5 0 0","0 0 0 0","0 0 0 0"]));
    slide(game,dir);
    assert.equal(game.board[at],5,dir);
  }
});
test("a blocked move changes nothing",()=>{
  const game=withBoard("classic",board(["1 2 0 0","0 0 0 0","0 0 0 0","0 0 0 0"])),before=JSON.stringify(game);
  assert.equal(slide(game,"L"),null);
  assert.equal(JSON.stringify(game),before);
});
test("random play keeps the tile sum, ends and survives a save",()=>{
  for(const mode of modeIds) for(let seed=1;seed<12;seed++) {
    let game=create(mode,seed),n=seed;
    while(!game.over && game.moves<4000) {
      const before=game.board.reduce((a,v)=>a+(v && 2**v),0);
      const move=slide(game,"LDRU"[n++%4]);
      if(move) assert.equal(game.board.reduce((a,v)=>a+(v && 2**v),0),before+2**game.board[move.spawned]);
      assert.ok(validGame(JSON.parse(JSON.stringify(game)),mode));
    }
    assert.ok(game.over && !canMove(game));
  }
});
test("undo restores the board and the next tile",()=>{
  const game=create("classic",7),start=[...game.board];
  const dir=[..."LRUD"].find(d=>slide(game,d)),after=[...game.board];
  assert.ok(undo(game));
  assert.deepEqual(game.board,start);
  slide(game,dir);
  assert.deepEqual(game.board,after);
  assert.equal(game.undos,2);
});
test("a new 256 tile adds an undo only once",()=>{
  const game=withBoard("classic",board(["7 7 0 0","0 0 0 0","0 0 0 0","0 0 0 0"]),{undos:1});
  slide(game,"L");
  assert.equal(game.undos,2);
  undo(game);
  slide(game,"L");
  assert.equal(game.undos,1);
});
test("the largest tiles do not merge",()=>{
  const game=withBoard("mini",board([`${maxExp} ${maxExp} 1`,"2 3 4","1 2 1"]));
  assert.equal(slide(game,"L"),null);
});

test("everyone gets the same daily board and a new one the next day",()=>{
  const a=boot(undefined),b=boot(undefined);
  for(const app of [a,b]) press(press(app,"menu",day) && app,"daily",day);
  assert.deepEqual(a.data.games.daily.board,b.data.games.daily.board);
  assert.equal(a.data.games.daily.day,"1970-01-02");
  press(a,"D",day) ; press(a,"L",day);
  const next=boot(JSON.stringify(a.data),day*2);
  assert.equal(next.data.games.daily.day,dayOf(day*2));
  assert.equal(next.data.games.daily.score,0);
  assert.equal(shown(next,"best",day*2),"0");
});
test("boards keep separate games across a save",()=>{
  const app=boot(undefined);
  for(const dir of "LDRU") press(app,dir,day);
  const classic=[...app.data.games.classic.board];
  press(app,"menu",day);
  press(app,"big",day);
  assert.equal(app.data.games.big.board.length,25);
  const back=boot(JSON.stringify(app.data));
  assert.equal(back.data.mode,"big");
  assert.deepEqual(back.data.games.classic.board,classic);
});
test("damaged saves fall back to a fresh game",()=>{
  for(const raw of ["",undefined,"{","null","[]",'{"mode":"x","games":{"classic":{"board":[99]}},"stats":{"mini":{"best":-4}}}']) {
    const app=boot(raw);
    assert.ok(validGame(app.data.games.classic,"classic"));
    assert.equal(app.data.stats.mini.best,0);
  }
  assert.deepEqual(readRanks('{"classic":[{"id":4}],"mini":7}'),{classic:[],mini:[],big:[],daily:[]});
});

test("a full board opens the result and undo returns to play",()=>{
  const app=boot(undefined);
  put(app,nearlyFull,{moves:9});
  for(let i=0;i<40 && app.view==="play";i++) press(app,"LRUD"[i%4],day);
  assert.equal(app.view,"over");
  assert.equal(app.data.stats.classic.games,1);
  assert.equal(shown(app,"view"),"dialog");
  press(app,"second",day);
  assert.equal(app.view,"play");
  assert.ok(canMove(app.data.games.classic));
});
test("reaching the goal offers to continue once",()=>{
  const app=boot(undefined);
  put(app,board(["10 10 0 0","0 0 0 0","0 0 0 0","0 0 0 0"]));
  assert.ok(press(app,"L",day).includes("win"));
  assert.equal(shown(app,"title"),"Goal reached!");
  press(app,"ok",day);
  assert.equal(app.view,"play");
  assert.equal(shown(app,"goal"),"4096");
  assert.ok(!press(app,"R",day).includes("win"));
});
test("new asks before dropping a game in progress",()=>{
  const app=boot(undefined);
  for(let i=0;i<12;i++) press(app,"LDRU"[i%4],day);
  const {board:before}=app.data.games.classic;
  press(app,"new",day);
  assert.equal(app.view,"restart");
  press(app,"ok",day);
  assert.deepEqual(app.data.games.classic.board,before);
  press(app,"new",day);
  press(app,"first",day);
  assert.equal(app.data.games.classic.moves,0);
  assert.equal(app.data.stats.classic.games,1);
});
test("arrow keys and enter reach every panel choice",()=>{
  for(const [view,all] of Object.entries(items)) {
    const seen=new Set([Object.keys(all)[0]]);
    for(const id of seen) for(const dir of "LRUD") seen.add(neighbour(view,id,dir));
    assert.equal(seen.size,Object.keys(all).length,view);
  }
  const app=boot(undefined);
  press(app,"menu",day);
  for(const id of ["R","ok"]) press(app,id,day);
  assert.notEqual(app.cursor,"classic");
});
test("panel presses do nothing while the panel is closed",()=>{
  const app=boot(undefined),before=JSON.stringify(app.data);
  for(const id of ["classic","sound","back","first","second","ok","blocks"]) assert.deepEqual(press(app,id,day),[]);
  assert.equal(JSON.stringify(app.data),before);
});
test("every button slot leads back to its action in the view that shows it",()=>{
  assert.deepEqual(Object.keys(items.menu),[...modeIds,...themes,"sound","records","resume"]);
  for(const id of ["U","D","L","R","undo","new","menu","ok"]) assert.equal(actionAt(buttonSlot(id)-buttonBase,"play"),id);
  for(const [view,all] of Object.entries(items)) for(const id of Object.keys(all))
    assert.equal(actionAt(buttonSlot(id)-buttonBase,view==="dialog" ? "over" : view),id);
  assert.equal(actionAt(buttonSlot("classic")-buttonBase,"play"),undefined);
});
test("the ranking matches the best score after an undo",()=>{
  const app=boot(undefined);
  put(app,board(["3 3 0 0","0 0 0 0","0 0 0 0","0 0 0 0"]));
  press(app,"L",day);
  press(app,"undo",day);
  press(app,"menu",day);
  press(app,"records",day);
  assert.equal(shown(app,"stat0"),"16");
  assert.equal(shown(app,"rank0"),"16");
});
test("the menu key leaves every panel",()=>{
  const app=boot(undefined);
  for(const [from,to] of [["play","menu"],["menu","play"],["records","menu"],["win","play"],["restart","play"]]) {
    app.view=from;
    press(app,"menu",day);
    assert.equal(app.view,to,from);
  }
});
test("a daily score from an earlier day leaves the new ranking alone",()=>{
  const ranks=readRanks();
  assert.ok(rank(ranks,owner,{mode:"daily",day:"2027-01-02",score:40}));
  assert.ok(!rank(ranks,{id:"2",name:"Late"},{mode:"daily",day:"2027-01-01",score:900}));
  assert.deepEqual(ranks.daily.map(r=>r.score),[40]);
});
test("rankings keep one best row per player",()=>{
  const ranks=readRanks(),game={mode:"classic",day:"",score:40};
  assert.ok(rank(ranks,owner,game));
  assert.ok(!rank(ranks,owner,{...game,score:20}));
  rank(ranks,{id:"2",name:"Sam"},{...game,score:60});
  rank(ranks,owner,{...game,score:80});
  assert.deepEqual(ranks.classic.map(r=>[r.name,r.score]),[["Alex",80],["Sam",60]]);
});

test("every text survives packing into the shared slots in each language",()=>{
  assert.ok(slotCount<=54);
  const cut=(name,bytes)=>Buffer.from(name).subarray(0,bytes).toString();
  const ranks=readRanks(),name="가나다라마바사아자차카타파하가나";
  for(const mode of modeIds) for(let i=0;i<5;i++) rank(ranks,{id:mode+i,name},{mode,day:mode==="daily" ? dayOf(day) : "",score:3888888+i});
  for(const locale of Object.keys(dictionary)) {
    const app=open(read(),translator(dictionary,locale),ranks,owner,day,()=>.5);
    for(const theme of themes) for(const mode of modeIds) for(const view of ["play","menu","records","over","win","restart"]) {
      Object.assign(app.data,{theme,mode:"classic"});
      put(app,board([`${maxExp} 1 2 3`,"0 0 0 0","0 0 0 0","0 0 0 0"]),{score:3888888,moves:1234567,undos:5});
      Object.assign(app,{view,tab:mode,gain:"+131072"});
      const image=frame(app,day),names=new Map(pack(image));
      assert.ok([...names.keys()].every(slot=>slot<slotCount && (slot<buttonBase || slot>=buttonBase+buttonCount)));
      for(const [id,text] of Object.entries(image.texts)) {
        const {slot,start,end}=fields[id],whole=names.get(slot);
        if(id==="sound" && view!=="menu") continue;
        assert.ok(!text.includes("undefined") && !text.includes(filler) && !text.includes(lead) && whole.length<256,text);
        assert.equal(cut(whole,end).replaceAll(cut(whole,start),"").replaceAll(filler,""),text,id);
      }
    }
  }
  const [en,ko]=Object.values(dictionary),holes=s=>s.match(/\{\d\}/g)?.sort();
  assert.deepEqual(Object.keys(en).sort(),Object.keys(ko).sort());
  for(const key of Object.keys(en)) assert.deepEqual(holes(en[key]),holes(ko[key]),key);
});
test("screen definitions only use known slots, templates, textures and keys",()=>{
  const ui=files.pocket2048,text=JSON.stringify(files);
  const names=new Set(Object.keys(ui).map(key=>key.split("@")[0]));
  for(const [,id] of text.matchAll(/@pocket2048\.(\w+)/g)) assert.ok(names.has(id),id);
  for(const [,index] of text.matchAll(/"collection_index":(\d+)/g)) assert.ok(index<slotCount);
  for(const [,key] of text.matchAll(/"text":"pocket2048\.([^"]+)"/g)) assert.ok(dictionary.en_US[key],key);
  if(fs.existsSync(new URL("./build/rp",import.meta.url)))
    for(const [,name] of text.matchAll(/"textures\/(pocket2048\/\w+)"/g)) assert.ok(fs.existsSync(new URL("./build/rp/textures/"+name+".png",import.meta.url)),name);
  for(let slot=0;slot<slotCount;slot++) assert.ok(text.includes('"collection_index":'+slot+"}") || text.includes('"collection_index":'+slot+","),slot);
});
test("the virtual container screen reads only its own collection",()=>{
  const ui=files.pocket2048,seen=new Set(),walk=id=>{
    if(seen.has(id)) return;
    seen.add(id);
    const key=Object.keys(ui).find(k=>k.split("@")[0]===id),text=JSON.stringify({[key]:ui[key]});
    assert.ok(!text.includes('"container_items"'),id);
    for(const [,next] of text.matchAll(/@pocket2048\.(\w+)/g)) walk(next);
  };
  walk("v_overlay");
  assert.ok(seen.size>50);
});
test("a swipe area never overlaps an area of another direction",()=>{
  const around=[];
  JSON.stringify(files.pocket2048.window,(key,value)=>{ if(/^around\d+$/.test(key)) around.push(value.controls); return value; });
  assert.equal(around.length,64);
  for(const controls of around) {
    const areas=controls.map(control=>{
      const [[id,{size:[w,h],offset:[x,y]}]]=Object.entries(control);
      return {dir:id.at(-1),x,y,X:x+w,Y:y+h};
    });
    assert.equal(new Set(areas.map(a=>a.dir)).size,4);
    for(const a of areas) for(const b of areas)
      assert.ok(a.dir===b.dir || a.X<=b.x || b.X<=a.x || a.Y<=b.y || b.Y<=a.y);
  }
});
test("a swipe starts on the press with a mouse and on the first hover with a finger",()=>{
  const starts=[];
  JSON.stringify(files.pocket2048.window,(key,value)=>{ if(/^from\d+$/.test(key) && value.ignored) starts.push(value); return value; });
  const mouse=starts.filter(toggle=>toggle.ignored==="$touch"),touch=starts.filter(toggle=>toggle.ignored==="(not $touch)");
  assert.equal(mouse.length,68);
  assert.equal(touch.length,68);
  assert.ok(mouse.every(toggle=>!toggle.toggle_on_hover && toggle.button_mappings.length===1));
  assert.ok(touch.every(toggle=>toggle.toggle_on_hover && !toggle.button_mappings.length && !toggle.always_listen_to_input));
});
test("a swipe back right after a swipe is ignored and arrow buttons are not",()=>{
  const session={},swipe=(dir,tick)=>steer(session,["swipe"+dir],tick);
  assert.deepEqual(swipe("L",100),["L"]);
  assert.deepEqual(swipe("R",105),[]);
  assert.deepEqual(swipe("R",106),["R"]);
  assert.deepEqual(swipe("R",107),["R"]);
  assert.deepEqual(swipe("U",108),["U"]);
  assert.deepEqual(steer(session,["D"],109),["D"]);
});
test("a swipe that ends on a button moves the tiles once and leaves the button alone",()=>{
  assert.deepEqual(steer({},["undo","swipeR"],1),["R"]);
  assert.deepEqual(steer({},["R","swipeR"],1),["R"]);
  assert.deepEqual(steer({},["undo"],1),["undo"]);
});
test("gamepad buttons reach the controls that show their hints",()=>{
  const text=JSON.stringify(files.pocket2048);
  for(const key of ["menu_ok","menu_cancel","menu_tab_right","controller_select","controller_secondary_select"]) assert.ok(text.includes(`"from_button_id":"button.${key}"`),key);
  for(const icon of ["face_down","face_right","face_left","face_up","right_bumper"]) assert.ok(text.includes(`"#controller_${icon}_icon"`),icon);
});
test("the A button takes the ring after the D-pad and the pointed button otherwise",()=>{
  const session={app:boot(undefined)};
  press(session.app,"menu",day);
  assert.deepEqual(steer(session,["ok","mini"],1),["mini"]);
  assert.deepEqual(steer(session,["D"],2),["D"]);
  assert.deepEqual(steer(session,["ok","mini"],3),["ok"]);
  assert.deepEqual(steer(session,["ok"],4),["ok"]);
});
test("the A button answers a dialog while the pointer rests on a board button",()=>{
  const session={app:boot(undefined)};
  session.app.view="restart";
  assert.deepEqual(steer(session,["ok","new"],1),["ok"]);
});
test("the A button presses a pointed button on the board even after the D-pad",()=>{
  const session={app:boot(undefined)};
  steer(session,["L"],1);
  assert.deepEqual(steer(session,["ok","undo"],2),["undo"]);
});
test("a late swipe cannot press a button of a dialog",()=>{
  for(const dir of "UDLR") {
    const index=buttonSlot("swipe"+dir)-buttonBase;
    assert.equal(actionAt(index,"play"),"swipe"+dir);
    for(const view of ["over","win","restart"]) assert.equal(actionAt(index,view),undefined);
  }
});
test("every tile value has its own game block",()=>{
  assert.equal(new Set(blockTextures).size,maxExp);
});
test("every cell the game can send has an animation",()=>{
  const ui=files.pocket2048;
  for(const size of sizes) {
    const mover=ui["mover"+size].factory.control_ids,final=ui["final"+size].factory.control_ids;
    const mode=modeIds.find(id=>modes[id].size===size),app=boot(undefined);
    press(app,"menu",day);
    press(app,mode,day);
    for(let i=0;i<300;i++) {
      press(app,"LDRUL"[i%5],day);
      if(app.view!=="play") press(app,app.view==="win" ? "first" : "new",day);
      const out=frame(app,day);
      for(const code of out.movers.filter(Boolean)) assert.ok(mover[code],code);
      for(const code of out.finals.filter(Boolean)) assert.ok(final[code],code);
    }
  }
});
