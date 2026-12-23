import test from 'node:test';
import assert from 'node:assert/strict';
import {DEFAULTS,generateBoard} from '../src/generator.js';
import {VERSION,decodeState,encodeState,normalizeState} from '../src/links.js';
import {canonicalSeed,displayName,randomName} from '../src/names.js';
import {getScenario} from '../src/scenarios.js';

const state=(options={},rest={})=>normalizeState({v:VERSION,family:'base',players:4,seed:'amber-gull-42',options:{...DEFAULTS,...options},...rest});
test('a map with default settings has a short, readable link',()=>{
 assert.equal(encodeState(state()),'v5/base/4/amber-gull-42');
});
test('every setting survives a round trip through a link',()=>{
 for(const [k,v] of Object.entries(DEFAULTS))for(const value of typeof v==='boolean'?[true,false]:k==='balance'?['total','perTile','off']:[0,5,100]){
  const s=state({[k]:value});assert.deepEqual(decodeState('#'+encodeState(s)),s,`${k}=${value}`);
 }
 const all=state({balance:'off',variance:65,noAdjacentHarbors:false,noAdjacentRed:false,noAdjacentSame:true,noAdjacentResources:true,recommendedHarbors:true,recommendedTiles:true,balanceStarts:false,foreignHarbors:false},{family:'desert',players:6});
 assert.deepEqual(decodeState('#'+encodeState(all)),all);
});
test('seeds with unusual characters survive, including slashes and markup',()=>{
 for(const seed of ['a/b','50% off','<b>&"','Ünïcödé','a,b','#','  padded'])assert.equal(decodeState('#'+encodeState(state({},{seed}))).seed,seed);
});
test('links from every earlier version still open the same board',()=>{
 for(const v of [1,2,3,4,5])for(const players of v<3?[3,4,5,6]:[3,4,6]){
  const old={v,family:'shores',players,seed:'tide',options:{balance:'total',noAdjacentHarbors:true,noAdjacentRed:true,noAdjacentResources:false,recommendedHarbors:false,recommendedTiles:false,...(v>1?{balanceStarts:true}:{}),...(v>3?{foreignHarbors:true,variance:0}:{})}};
  const opened=decodeState('#'+encodeURIComponent(JSON.stringify(old)));
  assert.equal(opened.v,v);assert.equal(opened.players,players);
  const id=getScenario('shores',players).id,make=s=>generateBoard(id,s.seed,s.options,{players:s.players,version:s.v});
  assert.deepEqual(make(opened),make(old));
  assert.deepEqual(make(decodeState('#'+encodeState(opened))),make(old));
 }
});
test('anything that is not a map link is refused, not guessed at',()=>{
 for(const bad of ['','#','#nonsense','#v9/base/4/x','#v5/moon/4/x','#v5/base/9/x','#v5/base/4/','#%7Bbroken','#%E0%A4%A','#'+encodeURIComponent('{"v":99}')])assert.equal(decodeState(bad),null,bad);
});
test('damaged settings fall back to safe values',()=>{
 for(const raw of [null,{},{family:7,players:'many',seed:{},options:{balance:'x',variance:-4,noAdjacentRed:'yes'}}])assert.deepEqual(normalizeState(raw),{v:VERSION,family:'base',players:4,seed:'',options:DEFAULTS});
});
test('island names can be typed the way they are read aloud',()=>{
 for(let i=0;i<200;i++){const seed=randomName();assert.match(seed,/^[a-z]+-[a-z]+-\d\d$/);assert.equal(canonicalSeed(displayName(seed)),seed);}
 assert.equal(canonicalSeed(' Amber  gull 42 '),'amber-gull-42');
 // Other seeds are case-sensitive and must stay exactly as entered.
 for(const seed of ['Tide','6d2df1c8ae','My Map 12'])assert.equal(canonicalSeed(seed),seed);
});
