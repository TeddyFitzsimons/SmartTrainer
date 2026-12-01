import { spawnSync } from 'node:child_process';
const result=spawnSync(process.execPath,['scripts/fetch-model.mjs'],{stdio:'inherit'});
if(result.status!==0) console.warn('Model setup failed; the workout journal can still run. Retry npm run fetch:model later.');
