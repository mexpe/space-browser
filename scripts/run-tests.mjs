import {readdirSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
for(const file of readdirSync(new URL('../tests/',import.meta.url)).filter(f=>f.endsWith('.test.mjs')).sort()){
 const result=spawnSync(process.execPath,['--experimental-strip-types',new URL('../tests/'+file,import.meta.url).pathname],{stdio:'inherit'});
 if(result.status!==0)process.exit(result.status??1);
}
