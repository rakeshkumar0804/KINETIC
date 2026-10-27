import {readdirSync,readFileSync,existsSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
const files=readdirSync('dist').filter(f=>f.endsWith('.js')).map(f=>'dist/'+f);
const html=readFileSync('dist/index.html','utf8'),ids=new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]));
for(const file of files){const result=spawnSync(process.execPath,['--check',file],{encoding:'utf8'});assert.equal(result.status,0,result.stderr);const source=readFileSync(file,'utf8');for(const m of source.matchAll(/from\s+['"](\.\.?\/[^'"]+)['"]/g))assert.ok(existsSync(resolve(dirname(file),m[1].split('?')[0])),`${file}: missing ${m[1]}`);for(const m of source.matchAll(/\$\('([^']+)'\)/g))assert.ok(ids.has(m[1]),`${file}: missing DOM node ${m[1]}`);}
assert.equal(ids.size,[...html.matchAll(/\bid="([^"]+)"/g)].length,'Duplicate HTML IDs');
console.log(`Checked ${files.length} modules, local imports and ${ids.size} interface IDs.`);
