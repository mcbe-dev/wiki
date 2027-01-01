import {canMove,create,daySeed,dayOf,modeIds,modes,slide,undo,validGame} from "./rules.js";
import {blockTextures,items,neighbour,panelOf,themes} from "./layout.js";

const noteMs=3500;
const sounds={L:"slide",R:"slide",U:"slide",D:"slide"};
const emptyStats=()=>({games:0,best:0,top:0,wins:0,moves:0});
const whole=n=>Number.isSafeInteger(n) && n>=0;

export function read(raw) {
  let old={};
  try { old=JSON.parse(raw) ?? {}; } catch {}
  const data={mode:modeIds.includes(old.mode) ? old.mode : "classic",theme:themes.includes(old.theme) ? old.theme : "ore",
    sound:old.sound!==false,games:{},stats:{},today:{day:"",best:0}};
  for(const id of modeIds) {
    const game=old.games?.[id],stats=old.stats?.[id];
    if(validGame(game,id)) data.games[id]={...game,over:!canMove(game)};
    data.stats[id]=emptyStats();
    for(const key of Object.keys(data.stats[id])) if(whole(stats?.[key])) data.stats[id][key]=stats[key];
  }
  if(typeof old.today?.day==="string" && whole(old.today.best)) data.today={day:old.today.day,best:old.today.best};
  return data;
}

export const rankLimit=10;
export function readRanks(raw) {
  let old={};
  try { old=JSON.parse(raw) ?? {}; } catch {}
  return Object.fromEntries(modeIds.map(id=>[id,(Array.isArray(old[id]) ? old[id] : [])
    .filter(r=>r && typeof r.id==="string" && typeof r.name==="string" && whole(r.score) && typeof r.day==="string").slice(0,rankLimit)]));
}
export function rank(ranks,player,game) {
  if(!game.score || ranks[game.mode].some(r=>r.day>game.day)) return false;
  const current=ranks[game.mode].filter(r=>r.day===game.day),mine=current.find(r=>r.id===player.id);
  if(mine && mine.score>=game.score) return false;
  ranks[game.mode]=[...current.filter(r=>r!==mine),{id:player.id,name:player.name,score:game.score,day:game.day}]
    .sort((a,b)=>b.score-a.score).slice(0,rankLimit);
  return true;
}

export function open(data,t,ranks,player,now,random=Math.random) {
  const app={data,t,ranks,player,random,view:"play",cursor:"",parity:0,gain:"",gainSide:0,note:"",noteUntil:0,tab:data.mode,
    cells:null,ranked:false};
  enter(app,data.mode,now);
  if(!Object.values(data.stats).some(s=>s.moves)) say(app,"hint",now,15000);
  return app;
}
const current=app=>app.data.games[app.data.mode];
function say(app,key,now,ms=noteMs,...args) {
  app.note=app.t("note."+key,...args);
  app.noteUntil=now+ms;
}
function best(app,mode=app.data.mode) {
  const {today,stats}=app.data;
  return mode==="daily" ? (today.day===app.day ? today.best : 0) : stats[mode].best;
}
function still(app,kind="I",only=null) {
  app.parity^=1;
  const {board}=current(app);
  app.cells={movers:board.map(()=>null),finals:board.map((v,i)=>v ? [only && !only.has(i) ? "I" : kind,0,v] : null)};
}
function enter(app,mode,now) {
  const {data}=app;
  app.day=dayOf(now);
  data.mode=mode;
  const game=data.games[mode];
  if(!game || (mode==="daily" && game.day!==app.day)) fresh(app);
  else still(app);
  show(app,current(app).over ? "over" : "play");
}
function fresh(app) {
  const {data}=app,{mode}=data,daily=mode==="daily";
  data.games[mode]=create(mode,daily ? daySeed(app.day) : Math.floor(app.random()*2**32),daily ? app.day : "");
  data.games[mode].record=best(app);
  app.gain="";
  still(app,"P");
}
function finish(app) {
  const game=current(app);
  if(!game.moves) return;
  if(!game.counted) app.data.stats[game.mode].games++;
  game.counted=true;
  submit(app);
}
export function submit(app) {
  const {mode,day}=current(app),{today,stats}=app.data;
  const score=mode!=="daily" ? stats[mode].best : today.day===day ? today.best : 0;
  if(rank(app.ranks,app.player,{mode,day,score})) app.ranked=true;
}
const starts={menu:app=>app.data.mode,records:app=>"tab"+modeIds.indexOf(app.tab),over:()=>"first",win:()=>"first",restart:()=>"second"};
function show(app,view) {
  app.view=view;
  app.cursor=starts[view]?.(app) ?? "";
}

function play(app,dir,now) {
  const game=current(app),{data}=app,size=modes[game.mode].size;
  const move=slide(game,dir);
  app.parity^=1;
  if(!move) {
    app.cells={movers:game.board.map(()=>null),finals:game.board.map(v=>v ? [dir.toLowerCase(),0,v] : null)};
    return ["blocked"];
  }
  app.cells={
    movers:move.old.map((v,i)=>v ? [move.travel[i] ? dir : "S",move.travel[i],v] : null),
    finals:game.board.map((v,i)=>!v ? null : [i===move.spawned ? "P" : !move.merged.has(i) ? "N" : move.raised && v===move.best && v>6 ? "G" : "M",0,v])
  };
  const stats=data.stats[game.mode],events=[sounds[dir]];
  stats.moves++;
  stats.best=Math.max(stats.best,game.score);
  stats.top=Math.max(stats.top,game.top);
  if(game.mode==="daily") data.today={day:game.day,best:Math.max(data.today.day===game.day ? data.today.best : 0,game.score)};
  if(move.gain) {
    app.gain="+"+move.gain;
    app.gainSide^=1;
    events.push("merge"+Math.max(...[...move.merged].map(i=>game.board[i])));
  } else app.gain="";
  if(move.raised && move.best>6) {
    events.push("raise");
    say(app,modes[game.mode].undos && move.best>7 ? "bonus" : "raise",now,noteMs,2**move.best,game.undos);
  }
  if(move.reached) {
    stats.wins++;
    events.push("win");
    show(app,"win");
  }
  if(game.over) {
    events.push("over");
    finish(app);
    show(app,"over");
  }
  return events;
}
function restart(app,now) {
  const game=current(app);
  if(!game.over) finish(app);
  app.day=dayOf(now);
  fresh(app);
  show(app,"play");
  return ["new"];
}
function back(app,now) {
  const game=current(app);
  if(!undo(game)) {
    if(app.view==="play") say(app,modes[game.mode].undos ? "noundo" : "dailyundo",now);
    return ["blocked"];
  }
  app.gain="";
  still(app);
  show(app,"play");
  say(app,"undone",now,noteMs,game.undos);
  return ["undo"];
}
const toMenu=app=>{ show(app,"menu"); return []; };
const toRecords=app=>{ submit(app); app.tab=app.data.mode; show(app,"records"); return []; };
const toPlay=app=>{ show(app,current(app).over ? "over" : "play"); return []; };

function choose(app,id,now) {
  const {data,view}=app;
  if(view==="menu") {
    if(modes[id]) {
      submit(app);
      if(id!==data.mode || id==="daily") enter(app,id,now);
      else toPlay(app);
      return ["new"];
    }
    if(themes.includes(id)) { data.theme=id; app.cursor=id; return []; }
    if(id==="sound") { data.sound=!data.sound; app.cursor=id; return []; }
    return id==="records" ? toRecords(app) : toPlay(app);
  }
  if(view==="records") {
    if(id==="back") return toMenu(app);
    app.tab=modeIds[Number(id.slice(3))];
    app.cursor=id;
    return [];
  }
  if(view==="win") return id==="first" ? toPlay(app) : restart(app,now);
  if(view==="restart") return id==="first" ? restart(app,now) : toPlay(app);
  if(id==="first") return restart(app,now);
  return current(app).undos ? back(app,now) : toMenu(app);
}
const opposite={U:"D",D:"U",L:"R",R:"L"},returnTicks=5;
// Enter and the A button of a gamepad send both "ok" and the button under the pointer.
function aim(session,ids) {
  const {byKeys}=session;
  if(ids.length) session.byKeys=ids.some(id=>opposite[id]);
  if(!ids.includes("ok")) return ids;
  const panel=items[panelOf(session.app.view)];
  const pointed=ids.find(id=>id!=="ok" && (!panel || panel[id] || id==="menu"));
  return [pointed && !(panel && byKeys) ? pointed : "ok"];
}
// A finger that lifts over a button after a swipe also presses that button in the same tick.
export function steer(session,ids,tick) {
  const swiped=ids.find(id=>id.startsWith("swipe"));
  if(!swiped) return aim(session,ids);
  const dir=swiped.at(-1),last=session.swipe;
  if(last && dir===opposite[last.dir] && tick-last.tick<=returnTicks) return [];
  session.swipe={dir,tick};
  return [dir];
}
export function press(app,id,now) {
  const panel=items[panelOf(app.view)];
  if(id==="undo") return app.view==="play" || app.view==="over" ? back(app,now) : [];
  if(id==="menu") return ["play","over","records"].includes(app.view) ? toMenu(app) : toPlay(app);
  if(id==="new") {
    if(app.view!=="play") return app.view==="over" ? restart(app,now) : [];
    if(current(app).moves<3) return restart(app,now);
    show(app,"restart");
    return [];
  }
  if(!panel) return sounds[id] ? play(app,id,now) : [];
  if(sounds[id]) { app.cursor=neighbour(panelOf(app.view),app.cursor,id); return []; }
  if(id==="ok") return choose(app,app.cursor,now);
  return panel[id] ? choose(app,id,now) : [];
}

const group=n=>String(n).replace(/\B(?=(\d{3})+$)/g,",");
export function frame(app,now) {
  const {data,t,view,parity}=app,game=current(app),{size,goal}=modes[game.mode],panel=panelOf(view);
  const texts={};
  const set=(id,value)=>{ if(value!==null) texts[id]=String(value); };
  const side="ab"[parity],code=cell=>cell ? cell[0]+cell[1]+side+cell[2] : null;
  const target=game.top>=goal ? Math.min(17,game.top+1) : goal,high=best(app);
  set("size",data.theme+size);
  set("score",group(game.score));
  set("best",group(high));
  set("gain",app.gain || null);
  set("gainSide",app.gain ? "ab"[app.gainSide] : null);
  set("label",t("mode."+game.mode)+"  "+size+" x "+size);
  set("goal",2**target);
  set("bar",100-Math.round(game.top/target*100));
  set("undos",game.undos);
  set("note",now<app.noteUntil ? app.note : game.mode==="daily" ? t("note.day",game.day) : t("note.moves",group(game.moves)));
  set("view",panel);
  set("cursor",app.cursor || "none");
  set("theme",data.theme);
  set("sound",t(data.sound ? "sound.on" : "sound.off"));
  set("active",data.mode);
  set("tab",app.tab);
  if(panel==="menu") modeIds.forEach((id,i)=>{
    const saved=data.games[id],live=saved?.moves && !saved.over && (id!=="daily" || saved.day===app.day);
    set("name"+i,t("mode."+id)+"  "+modes[id].size+" x "+modes[id].size);
    set("info"+i,live ? t("info.resume",group(saved.score)) : best(app,id) ? t("info.best",group(best(app,id))) : t("info."+id));
  });
  if(panel==="records") {
    const s=data.stats[app.tab];
    [s.best,s.top ? 2**s.top : 0,s.wins,s.games,s.moves].forEach((n,i)=>set("stat"+i,group(n)));
    set("stat5",app.tab==="daily" ? group(best(app,"daily")) : "-");
    const rows=app.ranks[app.tab].filter(r=>app.tab!=="daily" || r.day===app.day);
    for(let i=0;i<5;i++) {
      set("who"+i,rows[i] ? i+1+".  "+rows[i].name.slice(0,16) : i ? null : t("norank"));
      set("rank"+i,rows[i] ? group(rows[i].score) : null);
    }
  }
  if(panel==="dialog") {
    const record=view==="over" && game.score>(game.record ?? 0);
    set("title",t("title."+(record ? "record" : view)));
    set("tile",data.theme+"4_"+game.top);
    set("block",data.theme==="blocks" ? blockTextures[game.top-1] : null);
    set("lineA",t(view==="restart" ? "line.lose" : "line.score",group(game.score)));
    set("lineB",t(view==="over" ? "line.over" : view==="win" ? "line.win" : "line.keep",game.undos,2**(goal+1)));
    set("actA",t({over:"act.new",win:"act.go",restart:"act.new"}[view]));
    set("actB",view==="over" && game.undos ? t("act.undo",game.undos) : t({over:"act.menu",win:"act.new",restart:"act.cancel"}[view]));
  }
  return {panel,texts,movers:app.cells.movers.map(code),finals:app.cells.finals.map(code)};
}
