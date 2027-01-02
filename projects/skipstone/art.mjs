import fs from "node:fs";
import {canvas,encode} from "../pocket-2048/art.mjs";
import {palette} from "./models.mjs";

const hex=c=>c.match(/../g).map(v=>parseInt(v,16));
const mix=(a,b,k)=>a.map((v,i)=>Math.round(v+(b[i]-v)*k));
const ink={".":null,k:"173247",w:"ffffff",c:"fff8e6",y:"ffd23e",o:"e09a1c",r:"ef5b4c",d:"b53a30",g:"59d36a",h:"36a84a",b:"4fc3f0",n:"2a86bd",s:"a9b0b8",t:"6c737e",
  p:"f0c29a",u:"2c3654",l:"9a6a3c",f:"fff0a0"};
const icon=rows=>{
  const lines=rows.trim().split(/\s+/),c=canvas(lines[0].length,lines.length);
  lines.forEach((line,y)=>{
    if(line.length!==c.w) throw Error("Icon row "+line);
    [...line].forEach((code,x)=>{ if(!(code in ink)) throw Error("Ink "+code); if(ink[code]) c.set(x,y,hex(ink[code])); });
  });
  return c;
};
const icons={
  coin:`....kkkk.... ..kkyyyykk.. .kyyyyyyyyk. .kyffooyyyk. kyyfyyyoyyyk kyyfyyyoyyyk kyyfyyyoyyyk kyyfyyyoyyyk .kyfyyyoyyk. .kyyoooyyok. ..kkyyookk.. ....kkkk....`,
  power:`.kk......kk. krrk....krrk kllk....kllk krlk....klrk .krk....krk. .krrk..krrk. ..krrkkrrk.. ...krrrrk... ....kssk.... ....kssk.... .....kk..... ............`,
  spin:`...kkkkkk... ..kbbbbbbk.. .kbbkkkkbbk. kbbk....kbbk kbk......kk. kbk...k..... .....kbk.... .kk.kbbbk... kbbkkbbbbbk. .kbbkkkbbkk. ..kbbbbbbk.. ...kkkkkk...`,
  polish:`.....kk..... ....kffk.... ....kffk.... ...kffffk... kkkfwwwwfkkk kfffwwwwfffk kkkfwwwwfkkk ...kffffk... ....kffk.... ....kffk.... .....kk..... ............`,
  magnet:`............ .kkkk..kkkk. .kwwk..kwwk. .kwwk..kwwk. .krrk..krrk. .krrk..krrk. .krrk..krrk. .krrrkkrrrk. .kdrrrrrrdk. ..kdrrrrdk.. ...kkkkkk... ............`,
  fortune:`............ ...kkk.kkk.. ..kgggkgggk. ..kgggggggk. ...kgghggk.. .kkgghgghkk. kgggghhggggk kgghhghgghgk .kkkkghkkkk. .....khk.... ......khk... .......k....`,
  close:`kk....kk kkk..kkk .kkkkkk. ..kkkk.. ..kkkk.. .kkkkkk. kkk..kkk kk....kk`,
  skin_pebble:`................ ................ ................ ................ .....kkkkkk..... ...kkssssggkk... ..kssssssgggsk.. .kssssssssssssk. .ksskwssskwsssk. kssskkssskkssssk kssssssssssssstk .ktsssskkssssttk ..kttttttttttkk. ...kkkkkkkkkk... ................ ................`,
  skin_golf:`................ .....kkkkkk..... ...kkwwwwwwkk... ..kwwwswwwwwwk.. ..kwwwwwwswwwk.. .kwswwwwwwwwswk. .kwwwwswwwwwwwk. .kwwwwwwwwswwwk. .kwswwwwwwwwwsk. .kwwwwwswwwwssk. ..kwwwwwwwswsk.. ..kwwswwwwsssk.. ...kkwwwssskk... .....kkkkkk..... ................ ................`,
  skin_boss:`.....kkkkkk..... ....kttttttk.... ...kttttttttk... ...ktppppppsk... ...kpkkppkkpk... ...kppkppkppk... ...kpppppppk.... ...kppssssppk... ....kpprrppk.... ..kkkkppppkkkk.. .kuuuwwrrwwuuuk. kuuuuuwrrwuuuuuk kuukuuurruuukuuk kuukuuurruuukuuk kpukuuuuuuuukupk kkkkkkkkkkkkkkkk`
};
icons.skin_boss=icons.skin_boss.replace("...kpppppppk....","...kppppppppk...");
// Nine-slice plates: navy rim, lighter top line, darker foot.
function plate(fill,{size=12,foot=2,rim="173247",alpha=255}={}) {
  const c=canvas(size,size),base=hex(fill);
  c.rect(0,0,size,size,hex(rim));
  c.rect(1,1,size-2,size-2,base,alpha);
  c.rect(1,1,size-2,1,mix(base,[255,255,255],.45),alpha);
  if(foot) c.rect(1,size-1-foot,size-2,foot,mix(base,[10,30,50],.28),alpha);
  for(const [x,y] of [[0,0],[size-1,0],[0,size-1],[size-1,size-1]]) c.set(x,y,[0,0,0],0);
  return c;
}
const tones={green:"59d36a",cream:"fff8e6",blue:"4fc3f0",grey:"8fa3b0"};
// Opaque cover of the result screen: bands of sea that tile sideways.
function sea() {
  const c=canvas(64,64),deep=hex("10486b"),light=hex("1b6a93"),foam=hex("2f8cb8");
  c.rect(0,0,64,64,deep);
  for(let row=0;row<4;row++) for(let x=0;x<64;x++) {
    const y=row*16+Math.round(4+3*Math.sin((x+row*16)/64*Math.PI*4));
    for(let i=0;i<7;i++) c.set(x,(y+i)%64,i===0 ? foam : mix(light,deep,i/7));
  }
  return c;
}
const gradient=()=>{
  const c=canvas(1,32);
  for(let y=0;y<32;y++) c.set(0,y,hex("0a2436"),Math.round(165*(1-y/31)**1.3));
  return c;
};
function ripple() {
  const c=canvas(32,32);
  for(let y=0;y<32;y++) for(let x=0;x<32;x++) {
    const d=Math.hypot(x-15.5,y-15.5);
    if(d>12.2 && d<15.4) c.set(x,y,[255,255,255],230);
    else if(d>7.5 && d<9) c.set(x,y,[214,244,255],150);
  }
  return c;
}
function packIcon() {
  const c=canvas(128,128),sky=hex("8fe0ff"),low=hex("d8f6ff");
  for(let y=0;y<128;y++) c.rect(0,y,128,1,y<74 ? mix(sky,low,y/74) : mix(hex("2f9fd0"),hex("10486b"),(y-74)/54));
  const put=(image,x,y,k)=>{ for(let j=0;j<image.h*k;j++) for(let i=0;i<image.w*k;i++) {
    const at=(Math.floor(j/k)*image.w+Math.floor(i/k))*4;
    if(image.data[at+3]) c.set(x+i,y+j,[...image.data.subarray(at,at+3)]);
  } };
  for(const [x,y,w] of [[8,92,34],[40,100,46],[70,84,56]]) { c.rect(x,y,w,3,[255,255,255]); c.rect(x+6,y+6,w-12,2,[190,236,255]); }
  put(icon(icons.skin_pebble),40,16,5);
  return c;
}
export function drawAll() {
  const write=(name,data)=>{
    const file=new URL("./build/rp/textures/skipstone/"+name+".png",import.meta.url);
    fs.mkdirSync(new URL(".",file),{recursive:true});
    fs.writeFileSync(file,data);
  };
  for(const [name,rows] of Object.entries(icons)) write(name,encode(icon(rows)));
  for(const [name,fill] of Object.entries(tones)) {
    write(name+"_rest",encode(plate(fill)));
    write(name+"_hover",encode(plate(fill,{rim:"ffffff"})));
    write(name+"_press",encode(plate("ffd23e",{foot:0})));
  }
  write("panel",encode(plate("fff8e6",{foot:3})));
  write("dark",encode(plate("1d4a66",{foot:0,rim:"173247"})));
  write("row",encode(plate("f1e4c4",{foot:0,rim:"d9c79a"})));
  write("chip",encode(plate("12364c",{foot:0,rim:"0b2536",alpha:205})));
  write("sea",encode(sea()));
  write("shade",encode(gradient()));
  write("ripple",encode(ripple()));
  write("palette",palette());
  const plain=canvas(4,4);
  plain.rect(0,0,4,4,[255,255,255]);
  write("White",encode(plain));
  write("blank",encode(canvas(16,16)));
  for(const kind of ["bp","rp"]) fs.writeFileSync(new URL("./build/"+kind+"/pack_icon.png",import.meta.url),encode(packIcon()));
}
