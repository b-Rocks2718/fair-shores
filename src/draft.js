import { edge, intersections } from './geometry.js';
import { startingGraph } from './starts.js';
import { SCENARIOS } from './scenarios.js';

const pips = n => n && n!==7 ? 6-Math.abs(7-n) : 0;
const near = (a,b) => Math.abs(a.x-b.x)<.001 && Math.abs(a.y-b.y)<.001;

// Everything a settlement on one corner would give you.
function describe(vertex,harborEnds) {
  const resources={};
  for(const t of vertex.tiles) if(t.number)resources[t.resource]=(resources[t.resource]||0)+pips(t.number);
  return {
    x:vertex.x,y:vertex.y,tiles:vertex.tiles,resources,
    pips:Object.values(resources).reduce((a,b)=>a+b,0),
    // Chance that a roll pays out at all: a repeated number counts once.
    chance:[...new Set(vertex.tiles.map(t=>t.number).filter(Boolean))].reduce((sum,n)=>sum+pips(n),0)/36,
    harbor:harborEnds.find(h=>near(h,vertex))?.resource??null,
  };
}
const endsOf = harbors => harbors.flatMap(h=>{const e=edge(h,h.side);return [e.a,e.b].map(p=>({x:p.x,y:p.y,resource:h.resource}));});

// Every corner of the island, flagged when it's legal for a starting settlement.
export function cornerSpots(board) {
  const {family}=SCENARIOS.find(s=>s.id===board.scenarioId),ends=endsOf(board.harbors);
  const starts=startingGraph(board.tiles,family).vertices;
  return intersections(board.tiles).map(v=>({...describe(v,ends),start:starts.some(s=>near(s,v))}));
}

// One pip is 1/36 of a roll. A resource the seat doesn't produce yet is worth
// this many pips extra; a harbor only breaks ties.
const NEW_RESOURCE=1.5,HARBOR=.25;

// Play out the snake draft (1, 2, … n, n … 2, 1) with every seat taking the
// best corner left. This is a yardstick for seat fairness, not a perfect player.
export function simulateDraft(board,players=board.players) {
  const {family}=SCENARIOS.find(s=>s.id===board.scenarioId),graph=startingGraph(board.tiles,family),ends=endsOf(board.harbors);
  const spots=graph.vertices.map(v=>describe(v,ends)),open=spots.map(()=>true);
  const seats=Array.from({length:players},(_,i)=>({seat:i+1,picks:[],resources:{},pips:0}));
  const order=[...seats,...[...seats].reverse()];
  order.forEach((seat,turn)=>{
    let best=-1,bestValue=-Infinity;
    spots.forEach((spot,i)=>{
      if(!open[i])return;
      const fresh=Object.keys(spot.resources).filter(r=>!seat.resources[r]).length;
      const value=spot.pips+NEW_RESOURCE*fresh+(spot.harbor?HARBOR:0);
      if(value>bestValue+1e-9){best=i;bestValue=value;}
    });
    if(best<0)return;
    // The distance rule closes the corner and its direct neighbors.
    open[best]=false;for(const j of graph.neighbors[best])open[j]=false;
    const spot=spots[best];
    seat.picks.push({...spot,turn:turn+1});seat.pips+=spot.pips;
    for(const [r,n] of Object.entries(spot.resources))seat.resources[r]=(seat.resources[r]||0)+n;
  });
  const totals=seats.map(s=>s.pips);
  return {seats,spread:Math.max(...totals)-Math.min(...totals)};
}

// Lower is fairer: the pip gap between seats, then resources left uncovered.
export function draftCost(draft) {
  const missing=draft.seats.map(s=>['lumber','brick','wool','grain','ore'].filter(r=>!s.resources[r]).length);
  return draft.spread+.1*missing.reduce((a,b)=>a+b,0);
}
