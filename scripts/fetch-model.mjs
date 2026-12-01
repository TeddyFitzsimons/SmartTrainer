import { mkdir, cp, readFile, rename, rm } from 'node:fs/promises';
import { createWriteStream } from 'node:fs';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { execFileSync } from 'node:child_process';
await mkdir('public', { recursive: true });
await cp('node_modules/three/examples/jsm/libs/draco/gltf', 'public/draco', { recursive: true });
const target='public/anatomy.glb', temp=target+'.part';
const urls=['https://raw.githubusercontent.com/tiralonghipol/free-muscles/main/public/anatomy.glb','https://tiralonghipol.github.io/free-muscles/anatomy.glb'];
async function valid(path){try{const b=await readFile(path);return b.length>1000&&b.toString('ascii',0,4)==='glTF'&&b.readUInt32LE(4)===2&&b.readUInt32LE(8)===b.length;}catch{return false;}}
if(await valid(target)){console.log('Local model and decoder ready.');process.exit(0);}
for(const url of urls){try{console.log('Downloading anatomy model from '+url);try{const res=await fetch(url,{signal:AbortSignal.timeout(180000)});if(!res.ok||!res.body)throw Error('HTTP '+res.status);await pipeline(Readable.fromWeb(res.body),createWriteStream(temp));}catch{execFileSync('curl',['-fL','--retry','2','--connect-timeout','20','--max-time','180','-o',temp,url],{stdio:'inherit'});}if(!await valid(temp))throw Error('Invalid or incomplete GLB');await rename(temp,target);console.log('Model and decoder ready.');process.exit(0);}catch(e){console.warn(e.message);await rm(temp,{force:true});}}
console.error('Anatomy download failed. Download '+urls[0]+' manually and save as '+target+', then rerun setup.');process.exit(1);
