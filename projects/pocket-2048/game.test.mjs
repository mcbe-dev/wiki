import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {dictionary} from "./languages.mjs";
import {files,screenTitle} from "./ui.mjs";
import {frame,open,press,rank,read,readRanks} from "./scripts/app.js";
import {actions,blockTextures,buttonBase,finals,items,movers,neighbour,sizes,slotCount,slots,themes} from "./scripts/layout.js";
import {canMove,create,dayOf,maxExp,modeIds,modes,slide,undo,validGame} from "./scripts/rules.js";
import {cross,heading,stale,touch} from "./scripts/swipe.js";
import {translator} from "./scripts/translate.js";

const t=translator(dictionary,"en_US"),day=86400000,owner={id:"1",name:"Alex"};
const board=rows=>rows.join(" ").split(/\s+/).map(Number);
const withBoard=(mode,cells,extra={})=>({...create(mode,1),board:cells,top:Math.max(...cells),...extra});
const boot=(raw,now=day,ranks=readRanks())=>open(read(raw),t,ranks,owner,now,()=>.5);
const shown=(app,id,now=day)=>frame(app,now)[slots[id]];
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
test("every action has its own id and every menu choice is listed",()=>{
  assert.equal(new Set(actions).size,actions.length);
  assert.deepEqual(Object.keys(items.menu),[...modeIds,...themes,"sound","records","resume"]);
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

test("every screen has text for each language and fits the slot name limit",()=>{
  for(const locale of Object.keys(dictionary)) {
    const app=open(read(),translator(dictionary,locale),readRanks(),owner,day,()=>.5);
    for(const view of ["play","menu","records","over","win","restart"]) {
      app.view=view;
      for(const [slot,value] of Object.entries(frame(app,day))) {
        assert.ok(Number(slot)<buttonBase);
        assert.ok(value===null || (value.length && value.length<64 && !value.includes("undefined")),value);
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
  assert.ok(fs.readFileSync(new URL("./scripts/main.js",import.meta.url),"utf8").includes('"'+screenTitle+'"'));
  for(const id of actions) assert.ok(text.includes('"collection_index":'+(buttonBase+actions.indexOf(id))),id);
});
test("a drag moves toward the axis it covers most",()=>{
  const after=(start,cells,wait=0)=>{
    const trail=touch(start,0);
    if(cells.length) cross(trail,cells,1);
    return heading(trail,1+wait);
  };
  assert.deepEqual([[7,[8,9]],[10,[9,8]],[1,[7,13]],[31,[25,19]],[7,[15]]].map(([start,cells])=>after(start,cells)),["R","L","D","U","R"]);
  assert.equal(after(7,[8]),null);
  assert.equal(after(7,[8],3),"R");
  assert.equal(after(7,[14],3),null);
  assert.equal(after(7,[],3),null);
});
test("a press that goes nowhere is dropped",()=>{
  assert.ok(!stale(touch(7,0),10));
  assert.ok(stale(touch(7,0),11));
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
      for(let k=0;k<size*size;k++) for(const [base,ids] of [[movers,mover],[finals,final]]) {
        if(out[base+k]) assert.ok(ids[out[base+k]],out[base+k]);
      }
    }
  }
});
