import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {unzipSync} from "fflate";
import pngjs from "pngjs";
import {sheets} from "./planet.mjs";

const load=dir=>unzipSync(readFileSync(new URL("./build/"+dir+"Starwell.mcaddon",import.meta.url)));
const full=load(""),lite=load("lite/");
assert.deepEqual(Object.keys(lite).sort(),Object.keys(full).sort());
const ids=new Set();
let count=0;
for(const [file,bytes] of Object.entries(full)) {
  if(file.endsWith("manifest.json")) {
    for(const pack of [full,lite]) {
      const {header,modules}=JSON.parse(Buffer.from(pack[file]));
      for(const {uuid} of [header,...modules]) {
        assert.ok(!ids.has(uuid),"Reused UUID "+uuid);
        ids.add(uuid);
      }
    }
  }
  const sheet=file.match(/\/(globe[0-3]|lights|cloud|ring[01])\.png$/);
  if(!sheet) {
    if(file.endsWith(".png") || file.endsWith(".js")) assert.deepEqual(bytes,lite[file],file);
    continue;
  }
  const read=data=>pngjs.PNG.sync.read(Buffer.from(data));
  const a=read(bytes),b=read(lite[file]);
  assert.equal(a.width,b.width);
  assert.equal(a.height,b.height*2);
  const {size:[w,h],cols}=sheet[1].startsWith("ring")?sheets.back:sheet[1]==="cloud"?sheets.cloud:sheets.globe;
  // Both halves of each ring are contiguous. The second half starts exactly
  // halfway through each sheet, so the same stride works for both.
  const line=(image,i,y)=>{
    const offset=4*((Math.floor(i/cols)*h+y)*image.width+(i%cols)*w);
    return image.data.subarray(offset,offset+w*4);
  };
  for(let i=0;i<cols*b.height/h;i++) {
    for(let y=0;y<h;y++) assert.ok(line(a,i*2,y).equals(line(b,i,y)),file+" frame "+i);
    count++;
  }
}
assert.equal(count,416);
console.log("Lite matches all",count,"sampled frames. Scripts, static images and pack identities OK");
