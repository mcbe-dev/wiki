import fs from "node:fs";

export const locales=["en_US","ko_KR"];
const load=locale=>Object.fromEntries(fs.readFileSync(new URL("./texts/"+locale+".lang",import.meta.url),"utf8")
  .split(/\r?\n/).filter(Boolean).map(line=>{
    const at=line.indexOf("=");
    return [line.slice("pocket2048.".length,at),line.slice(at+1)];
  }));
export const dictionary=Object.fromEntries(locales.map(l=>[l,load(l)]));
