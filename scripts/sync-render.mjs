/* The board renderers (realistic look, 3D view, body triangles, silkscreen text) belong to
 * CopperScript, which ships them in its physical editor: crates/copper-editor/assets/render/.
 * The copies in copper_review/web/ must equal the ones at the commit in .copperscript-version,
 * so both tools draw a board alike.
 *   node scripts/sync-render.mjs           copy them from the CopperScript checkout
 *   node scripts/sync-render.mjs --check   fail when a copy differs
 * The checkout is ../CopperScript or COPPERSCRIPT_REPO. Files are read from its pinned commit
 * when Git has it, otherwise from its working files; line endings are not compared. */
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve,join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
export const RENDERERS=['board-look.js','model3d.js','silk-text.js','view3d.js'];
const SOURCE='crates/copper-editor/assets/render';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..'),web=join(root,'copper_review','web');
const compiler=resolve(process.env.COPPERSCRIPT_REPO||join(root,'..','CopperScript'));
const pinned=readFileSync(join(root,'.copperscript-version'),'utf8').trim();
const text=bytes=>bytes.toString('utf8').replace(/\r\n/g,'\n');
function source(name){
  const shown=spawnSync('git',['show',`${pinned}:${SOURCE}/${name}`],{cwd:compiler,windowsHide:true,maxBuffer:1<<26});
  if(shown.status===0)return {text:text(shown.stdout),from:`commit ${pinned.slice(0,12)}`};
  return {text:text(readFileSync(join(compiler,SOURCE,name))),from:'working files (the pinned commit is not in this checkout)'};
}
const check=process.argv.includes('--check');let differing=[],from='';
for(const name of RENDERERS){
  const wanted=source(name);from=wanted.from;
  if(text(readFileSync(join(web,name)))===wanted.text)continue;
  differing.push(name);
  if(!check)writeFileSync(join(web,name),wanted.text);
}
if(check&&differing.length){
  console.error(`${differing.join(', ')}: differs from CopperScript ${SOURCE} at ${from}.\nChange the renderers in CopperScript, move .copperscript-version, then run: npm run sync:render`);
  process.exit(1);
}
console.log(check?`Renderers equal CopperScript ${SOURCE} at ${from}`:`${differing.length?'Updated '+differing.join(', '):'Renderers already current'} from CopperScript ${from}`);
