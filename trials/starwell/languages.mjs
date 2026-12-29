import fs from "node:fs";
import assert from "node:assert/strict";

// The same .lang files drive native labels and the per-player InvUI strings.
export const locales=["en_US","ko_KR"];
function load(locale) {
  const entries={};
  for(const line of fs.readFileSync(new URL("./texts/"+locale+".lang",import.meta.url),"utf8").split(/\r?\n/)) {
    if(!line || line.startsWith("##")) continue;
    const match=line.match(/^starwell\.([a-z0-9.]+)=(.+)$/);
    assert.ok(match && !match[2].includes("##") && !line.includes("\t"),locale+" invalid line "+line);
    const [,key,value]=match;
    assert.ok(!Object.hasOwn(entries,key),locale+" duplicate "+key);
    entries[key]=value;
  }
  return entries;
}
export const dictionary=Object.fromEntries(locales.map(l=>[l,load(l)]));
const {en_US:en,ko_KR:ko}=dictionary;
assert.deepEqual(Object.keys(en).sort(),Object.keys(ko).sort(),"Language keys must match");
const params=s=>(s.match(/\{\d+\}/g)??[]).sort();
for(const key of Object.keys(en)) assert.deepEqual(params(en[key]),params(ko[key]),"Parameters for "+key);
