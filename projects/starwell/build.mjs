import {execFileSync} from "node:child_process";
import {lite} from "./profile.mjs";

const run=(name,...args)=>execFileSync(process.execPath,[name+".mjs",...args],{
  cwd:new URL(".",import.meta.url),stdio:"inherit"
});
const options=process.argv.slice(2);
if(!lite) {
  for(const step of ["art","ui","package","verify","lab"]) run(step,...options);
}
for(const step of ["art","ui","package","verify"]) run(step,...new Set([...options,"--lite"]));
if(!lite) run("compare-packs");
