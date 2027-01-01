export const maxExp=17;
export const modes={
  classic:{size:4,goal:11,undos:3},
  mini:{size:3,goal:8,undos:3},
  big:{size:5,goal:13,undos:3},
  daily:{size:4,goal:11,undos:0}
};
export const modeIds=Object.keys(modes);
export const maxUndos=5;
const bonusFrom=8;

function roll(game) {
  game.seed=(game.seed+0x6d2b79f5)>>>0;
  let t=game.seed;
  t=Math.imul(t^(t>>>15),t|1);
  t^=t+Math.imul(t^(t>>>7),t|61);
  return ((t^(t>>>14))>>>0)/4294967296;
}
export function daySeed(day) {
  let h=2166136261;
  for(const c of day) h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;
  return h;
}
export const dayOf=now=>new Date(now).toISOString().slice(0,10);

function spawn(game) {
  const empty=game.board.flatMap((v,i)=>v ? [] : [i]);
  const at=empty[Math.floor(roll(game)*empty.length)];
  game.board[at]=roll(game)<.9 ? 1 : 2;
  return at;
}
export function create(mode,seed,day="") {
  const {size,undos}=modes[mode];
  const game={mode,board:Array(size*size).fill(0),score:0,moves:0,seed:seed>>>0,undos,top:1,won:false,over:false,day,past:[]};
  spawn(game);
  spawn(game);
  game.top=Math.max(...game.board);
  return game;
}
export function lines(size,dir) {
  return Array.from({length:size},(_,a)=>Array.from({length:size},(_,b)=>({
    L:a*size+b,R:a*size+size-1-b,U:b*size+a,D:(size-1-b)*size+a
  })[dir]));
}
function joins(a,b) {
  return a===b && a<maxExp;
}
export function canMove({board,mode}) {
  const {size}=modes[mode];
  return board.some((v,i)=>!v || (i%size<size-1 && joins(v,board[i+1])) || (i+size<board.length && joins(v,board[i+size])));
}
export function slide(game,dir) {
  const {size}=modes[game.mode],old=game.board;
  const board=old.map(()=>0),merged=new Set(),travel=old.map(()=>0);
  let gain=0;
  for(const line of lines(size,dir)) {
    let next=0;
    line.forEach((from,k)=>{
      const v=old[from];
      if(!v) return;
      const last=line[next-1];
      let to=next;
      if(next && joins(board[last],v) && !merged.has(last)) {
        to=next-1;
        board[last]++;
        merged.add(last);
        gain+=2**(v+1);
      } else board[line[next++]]=v;
      travel[from]=k-to;
    });
  }
  if(!travel.some(Boolean)) return null;
  game.past=[...game.past,[old,game.score,game.seed,game.moves]].slice(-maxUndos);
  game.board=board;
  game.score+=gain;
  game.moves++;
  const spawned=spawn(game),best=Math.max(...board);
  const raised=best>game.top;
  if(raised) {
    game.top=best;
    if(best>=bonusFrom && modes[game.mode].undos) game.undos=Math.min(maxUndos,game.undos+1);
  }
  const reached=!game.won && best>=modes[game.mode].goal;
  if(reached) game.won=true;
  game.over=!canMove(game);
  return {old,travel,merged,spawned,gain,raised,reached,best};
}
export function undo(game) {
  if(!game.undos || !game.past.length) return false;
  [game.board,game.score,game.seed,game.moves]=game.past.pop();
  game.undos--;
  game.over=false;
  return true;
}

const whole=(n,max=Number.MAX_SAFE_INTEGER)=>Number.isInteger(n) && n>=0 && n<=max;
export function validGame(game,mode) {
  const cells=modes[mode].size**2;
  const validBoard=b=>Array.isArray(b) && b.length===cells && b.every(v=>whole(v,maxExp)) && b.some(Boolean);
  return !!game && game.mode===mode && validBoard(game.board) && [game.score,game.moves].every(n=>whole(n)) &&
    whole(game.seed,0xffffffff) && whole(game.undos,maxUndos) && whole(game.top,maxExp) &&
    typeof game.won==="boolean" && typeof game.over==="boolean" && typeof game.day==="string" &&
    Array.isArray(game.past) && game.past.length<=maxUndos &&
    game.past.every(p=>Array.isArray(p) && validBoard(p[0]) && whole(p[1]) && whole(p[2],0xffffffff) && whole(p[3]));
}
