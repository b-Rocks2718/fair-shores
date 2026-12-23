import test from 'node:test';
import assert from 'node:assert/strict';
import {SCENARIOS} from '../src/scenarios.js';
import {generateBoard,pips} from '../src/generator.js';
import {cornerSpots,draftCost,simulateDraft} from '../src/draft.js';
import {edge} from '../src/geometry.js';

for(const s of SCENARIOS)test(`${s.id}: the simulated draft is legal for every seat`,()=>{
 for(const players of s.id==='base-4'?[3,4]:[s.players])for(let seed=0;seed<8;seed++){
  const board=generateBoard(s.id,`draft-${seed}`,{},{players}),draft=simulateDraft(board);
  assert.equal(draft.seats.length,players);
  const picks=draft.seats.flatMap(seat=>seat.picks);
  assert.ok(draft.seats.every(seat=>seat.picks.length===2));
  // Snake order: 1, 2, … n, n, … 1.
  draft.seats.forEach((seat,i)=>assert.deepEqual(seat.picks.map(p=>p.turn),[i+1,2*players-i]));
  // The distance rule: no two settlements at the same corner or one road apart.
  picks.forEach((a,i)=>picks.slice(i+1).forEach(b=>assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>1.001)));
  if(['shores','desert'].includes(s.family))assert.ok(picks.every(p=>p.tiles.some(t=>t.group==='main')&&p.tiles.every(t=>t.group!=='foreign')));
  for(const seat of draft.seats)assert.equal(seat.pips,seat.picks.flatMap(p=>p.tiles).reduce((sum,t)=>sum+pips(t.number),0));
  const totals=draft.seats.map(s=>s.pips);assert.equal(draft.spread,Math.max(...totals)-Math.min(...totals));
 }
});
test('every seat opens with the best corner it could take',()=>{
 const board=generateBoard('base-4','opening'),first=simulateDraft(board).seats[0].picks[0];
 assert.ok(cornerSpots(board).every(s=>s.pips+1.5*Object.keys(s.resources).length+(s.harbor?.25:0)<=first.pips+1.5*Object.keys(first.resources).length+(first.harbor?.25:0)+1e-9));
});
test('choosing between a few seeds makes seats measurably fairer',()=>{
 let single=0,chosen=0;
 for(let i=0;i<12;i++){
  const spreads=Array.from({length:12},(_,k)=>simulateDraft(generateBoard('base-4',`fair-${i}-${k}`))).sort((a,b)=>draftCost(a)-draftCost(b));
  chosen+=spreads[0].spread;single+=simulateDraft(generateBoard('base-4',`fair-${i}-0`)).spread;
 }
 assert.ok(chosen<single*.7,`${chosen} vs ${single}`);
});
test('corners report their harbor, payout chance and whether starting there is legal',()=>{
 for(const id of ['base-4','shores-4']){
  const board=generateBoard(id,'corners'),spots=cornerSpots(board);
  for(const h of board.harbors){const e=edge(h,h.side);for(const p of [e.a,e.b])assert.ok(spots.some(s=>Math.hypot(s.x-p.x,s.y-p.y)<.001&&s.harbor));}
  for(const s of spots){
   assert.equal(s.pips,s.tiles.reduce((sum,t)=>sum+pips(t.number),0));
   assert.ok(s.chance*36<=s.pips+1e-9);
   assert.equal(s.start,id==='base-4'||(s.tiles.some(t=>t.group==='main')&&s.tiles.every(t=>t.group!=='foreign')));
  }
 }
});
