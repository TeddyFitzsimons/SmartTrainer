import {readFile,writeFile,rename,mkdir,rm} from 'node:fs/promises';
const path='public/free-exercises.json',url='https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/dist/exercises.json';
await mkdir('public',{recursive:true});
function valid(data){return Array.isArray(data)&&data.length>500&&data.every(e=>typeof e.name==='string'&&Array.isArray(e.primaryMuscles)&&Array.isArray(e.secondaryMuscles));}
try{const existing=JSON.parse(await readFile(path,'utf8'));if(valid(existing)){console.log(`${existing.length} Free Exercise DB entries ready.`);process.exit(0);}}catch{}
try{const res=await fetch(url,{signal:AbortSignal.timeout(25000)});if(!res.ok)throw Error('HTTP '+res.status);const data=await res.json();if(!valid(data))throw Error('Unexpected dataset schema');await writeFile(path+'.part',JSON.stringify(data));await rename(path+'.part',path);console.log(`Downloaded ${data.length} public-domain exercises.`);}catch(e){await rm(path+'.part',{force:true});console.warn('Optional Free Exercise DB import failed: '+e.message+' — built-in library remains available.');}
