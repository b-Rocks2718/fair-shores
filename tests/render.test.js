import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {SCENARIOS} from '../src/scenarios.js';
import {generateBoard,tally,validateBoard} from '../src/generator.js';
import {adjacent,center,edge,rotateBoard,rotatePoint} from '../src/geometry.js';
import {renderBoard} from '../src/render.js';

test('harbor badges never cover each other or a number token',()=>{
 for(const s of SCENARIOS)for(let i=0;i<25;i++){
  const board=generateBoard(s.id,`badge-${i}`),svg=renderBoard(board,s);
  const badges=[...svg.matchAll(/<g transform="translate\((\S+) (\S+)\)(?: scale\((\S+)\))?"><circle r="20" fill="#12292c"\/>/g)].map(m=>({x:+m[1],y:+m[2],r:20*(+m[3]||1)}));
  assert.equal(badges.length,board.harbors.length);
  badges.forEach((a,j)=>badges.slice(j+1).forEach(b=>assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>=a.r+b.r-.5,`${s.id} ${i}`)));
  for(const t of board.tiles.filter(t=>t.number)){const c=center(t,48);for(const b of badges)assert.ok(Math.hypot(c.x-b.x,c.y+14.5-b.y)>=20+b.r-.5,`${s.id} ${i} token`);}
 }
});
test('turning the board keeps every neighbor, harbor and piece in place',()=>{
 for(const id of ['base-4','shores-4','desert-6']){
  const board=generateBoard(id,'turn');
  assert.deepEqual(rotateBoard(board,6),board);assert.deepEqual(rotateBoard(board,0),board);
  for(let k=1;k<6;k++){
   const turned=rotateBoard(board,k);
   board.tiles.forEach((a,i)=>board.tiles.forEach((b,j)=>assert.equal(adjacent(a,b),adjacent(turned.tiles[i],turned.tiles[j]))));
   board.harbors.forEach((h,i)=>{const from=edge(h,h.side),to=edge(turned.harbors[i],turned.harbors[i].side),p=rotatePoint(from.a,k);assert.ok(Math.hypot(p.x-to.a.x,p.y-to.a.y)<.001);});
   assert.deepEqual(tally(turned.tiles.map(t=>t.resource+t.number)),tally(board.tiles.map(t=>t.resource+t.number)));
  }
 }
});
test('matching numbers stay apart when asked, in every scenario',()=>{
 for(const s of SCENARIOS)for(let i=0;i<12;i++)for(const extra of [{},{balance:'off',balanceStarts:false},{noAdjacentRed:false},{noAdjacentResources:true}]){
  const board=generateBoard(s.id,`same-${i}`,{noAdjacentSame:true,...extra});
  assert.deepEqual(validateBoard(board),[]);
  assert.ok(!board.tiles.some((a,j)=>a.number&&board.tiles.slice(j+1).some(b=>b.number===a.number&&adjacent(a,b))));
 }
});
test('seeds and captions are escaped in the drawing',()=>{
 const s=SCENARIOS[0],svg=renderBoard(generateBoard(s.id,'<script>"'),s,{caption:'<img> & co'});
 assert.ok(!svg.includes('<script>')&&!svg.includes('<img>')&&svg.includes('&lt;img&gt; &amp; co'));
});
test('the offline worker lists every file the page needs',()=>{
 const worker=readFileSync('public/sw.js','utf8');
 const names=worker.match(/\.\.\.\[([^\]]+)\]/)[1].match(/\w+/g);
 assert.deepEqual(names.sort(),readdirSync('src').filter(f=>f.endsWith('.js')).map(f=>f.slice(0,-3)).sort());
});
