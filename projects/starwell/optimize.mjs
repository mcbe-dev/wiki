import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import {fileURLToPath} from "node:url";
import pngjs from "pngjs";
import {out} from "./profile.mjs";

const root=fileURLToPath(new URL(".",import.meta.url));
const filesIn=dir=>fs.readdirSync(dir,{recursive:true}).map(f=>path.join(dir,f));
export function optimizePng(files,compression=["-o","4"]) {
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),"starwell-png-"));
  try {
    // Validate the full batch before touching any original.
    const jobs=files.map((file,i)=>{
      const original=fs.readFileSync(file),candidate=path.join(tmp,i+".png");
      fs.writeFileSync(candidate,original);
      return {file,original,candidate};
    });
    if(!jobs.length) return;
    const result=spawnSync("oxipng",[...compression,"--strip","safe","--threads","2","--quiet",...jobs.map(j=>j.candidate)],{encoding:"utf8"});
    if(result.error || result.status!==0) throw Error("oxipng failed. Check PATH. "+(result.error??result.stderr));
    let before=0,after=0;
    const smaller=[];
    for(const {file,original,candidate} of jobs) {
      const output=fs.readFileSync(candidate);
      const a=pngjs.PNG.sync.read(original),b=pngjs.PNG.sync.read(output);
      assert.equal(a.width,b.width,file);
      assert.equal(a.height,b.height,file);
      assert.ok(a.data.equals(b.data),"RGBA changed in "+file);
      before+=original.length;
      after+=Math.min(original.length,output.length);
      if(output.length<original.length) smaller.push({file,output});
    }
    for(const {file,output} of smaller) fs.writeFileSync(file,output);
    console.log(`PNG: ${jobs.length} RGBA matches, ${smaller.length} smaller, ${before} -> ${after} bytes`);
  } finally {
    fs.rmSync(tmp,{recursive:true,force:true});
  }
}

export function optimizePacks() {
  const files=["rp","bp","bridge"].flatMap(kind=>filesIn(path.join(root,out,kind)));
  const png=files.filter(f=>f.endsWith(".png"));
  optimizePng(png);
  if(process.argv.includes("--release")) {
    // The four full-size globes did not shrink with Zopfli. Lite has different
    // scanlines, so try those too. Keep only smaller, pixel-identical results.
    const candidates=png.filter(f=>!/^globe\d+\.png$/.test(path.basename(f)) || process.argv.includes("--lite"));
    optimizePng(candidates,["-o","max","--fast","--zopfli"]);
  }
  const json=files.filter(f=>f.endsWith(".json"));
  let saved=0;
  for(const file of json) {
    const original=fs.readFileSync(file,"utf8"),value=JSON.parse(original);
    const compact=JSON.stringify(value);
    assert.deepEqual(JSON.parse(compact),value,file);
    if(compact===original) continue;
    saved+=Buffer.byteLength(original)-Buffer.byteLength(compact);
    fs.writeFileSync(file,compact);
  }
  console.log(`JSON: ${json.length} compact files, ${saved} additional bytes saved`);
}

if(process.argv[1] && path.resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  optimizePng(filesIn(path.join(root,"assets")).filter(f=>f.endsWith(".png")),["-o","max","--zopfli"]);
}
