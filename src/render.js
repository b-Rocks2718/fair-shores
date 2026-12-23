import { DIRECTIONS, center, corners, edge, key } from './geometry.js';
import { pips, isRed } from './generator.js';
import { startingPieces } from './pieces.js';
import { NUMERALS } from './numerals.js';

// The board is drawn for a phone lying on a table. Each tile carries one large
// motif and one large token, every resource has its own hue *and* lightness,
// and harbors repeat the tile's colour and motif so they match at a glance.
export const COLORS = {lumber:'#1f7a45',brick:'#cf5a2e',wool:'#a9d95b',grain:'#f6c23c',ore:'#8391ad',desert:'#eedcab',gold:'#5e3a1c',sea:'#1f6f7b',any:'#fdf3da'};
export const LABELS = {lumber:'Lumber',brick:'Brick',wool:'Wool',grain:'Grain',ore:'Ore',desert:'Desert',gold:'Gold',sea:'Sea',any:'Any'};
export const SEAT_COLORS = ['#d5362b','#2f6fd6','#f4f1e6','#f28a1c','#2f9a4e','#7a4a2a'];
export const escape = value => String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

const SIZE=48, TILE=SIZE-1.4, INK='#12292c', CREAM='#fdf3da', RED='#c22a1c';
const TOKEN={y:14.5,r:20};
const f = n => +n.toFixed(2);
const hexPoints = (r,cx=0,cy=0) => corners({q:0,r:0},r).map(p=>`${f(p.x+cx)},${f(p.y+cy)}`).join(' ');
const at = (x,y,s,body) => `<g transform="translate(${x} ${y})${s===1?'':` scale(${s})`}">${body}</g>`;

// ---- Motifs. Flat shapes in three tones, about 36 units wide, centred on 0,0.
const pine = '<path d="M-1.8 12h3.6v5h-3.6z" fill="#5a3517"/><path d="M0-17 7-7H4L9.5 2H6L12 12H-12L-6 2H-9.5L-4-7H-7Z" fill="#0c3d22"/><path d="M0-17V12H-12L-6 2H-9.5L-4-7H-7Z" fill="#46b06c"/>';
const brick = (x,y) => `<path d="M${x} ${y}l3-3.6h13l-3 3.6z" fill="#ffb48c"/><path d="M${x} ${y}h13v7.4h-13z" fill="#e9804f"/><path d="M${x+13} ${y}l3-3.6v7.4l-3 3.6z" fill="#6d210d"/>`;
const MOTIF = {
  lumber: at(-10.5,1.5,.78,pine)+at(10.5,1.5,.78,pine)+at(0,0,1,pine),
  brick: at(-1.2,0,1.18,brick(-16.5,5)+brick(-.5,5)+brick(-8.5,-5.2)),
  wool: '<path d="M-7.5 6v8M-2.5 7v8M4 7v8M8.5 6v8" stroke="#22302a" stroke-width="2.8" stroke-linecap="round"/><path d="M-12.5 6.5a6 6 0 0 1-1.5-10.5a6.5 6.5 0 0 1 7.5-7a7 7 0 0 1 11.5 0a6.5 6.5 0 0 1 7 7a6 6 0 0 1-1 10.5a6 6 0 0 1-7.5 2a7 7 0 0 1-8.5 0a6 6 0 0 1-7.5-2z" fill="#fffdf5"/><path d="M-12.5 6.5a6 6 0 0 1-3-5.5q9 6 27 1.5a6 6 0 0 1-1 4a6 6 0 0 1-7 2a7 7 0 0 1-8.5 0a6 6 0 0 1-7.5-2z" fill="#cfd9c4"/><path d="M9-7.5q2-3.5 6.5-2.5t5 5.5t-4 5.5t-6.5-2.5z" fill="#22302a"/><path d="M10-7l-4.5-1.5 3.5 4z" fill="#22302a"/><circle cx="16" cy="-5.5" r="1.2" fill="#fff"/>',
  grain: [[-9.5,3,-20],[9.5,3,20],[0,0,0]].map(([x,y,a])=>`<g transform="translate(${x} ${y}) rotate(${a})"><path d="M0 14V-6" stroke="#7b4c0a" stroke-width="2.2" stroke-linecap="round"/><path d="M0-17q3.4 3.6 0 7.6q-3.4-4 0-7.6z" fill="#a4640c"/>${[-8.5,-2.5,3.5].map(d=>`<path d="M-.4 ${d+4}q-6-.6-6.2-7q5.8.6 6.2 7z" fill="#a4640c"/><path d="M.4 ${d+4}q6-.6 6.2-7q-5.8.6-6.2 7z" fill="#7b4c0a"/>`).join('')}</g>`).join(''),
  ore: '<path d="M-20 14-8.5-6 3 14Z" fill="#404c66"/><path d="M-20 14-8.5-6-6.5 14Z" fill="#cdd6e6"/><path d="M-8 14 6-16 21 14Z" fill="#333e57"/><path d="M-8 14 6-16 7.5 14Z" fill="#b7c2d6"/><path d="M6-16 12-4 8.6-6 6.6-2.5 3.8-5.8.4-4Z" fill="#fff"/>',
  gold: '<path d="M-17 13-13 3-4 1 1 7 0 13Z" fill="#e79f12"/><path d="M-13 3-4 1 1 7-8 8Z" fill="#fff0a8"/><path d="M0 13 2 4 11 2 17 7 16 13Z" fill="#d98c08"/><path d="M2 4 11 2 17 7 7 8.5Z" fill="#ffdc5c"/><path d="M-9 1-6-9 4-12 10-5 8 1Z" fill="#f2b11d"/><path d="M-6-9 4-12 10-5-1-3Z" fill="#fff6c9"/>',
  desert: '<path d="M-3.5 14V-10a3.5 3.5 0 0 1 7 0V14z" fill="#3f8a4d"/><path d="M-3.5 14V-10a3.5 3.5 0 0 1 3.5-3.5V14z" fill="#6db36a"/><path d="M-3 4h-6.5v-7M3 0h6.5v-7" fill="none" stroke="#3f8a4d" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"/>',
};
// Broad ground shapes behind the motif, so tiles still read as landscape.
const GROUND = {
  lumber: '<path d="M-50 2Q-22-14 6-3T50-8V50H-50Z" fill="#186338"/><path d="M-50 24Q-10 12 50 26V50H-50Z" fill="#12512d"/>',
  brick: '<path d="M-50-4Q-30-26-8-10Q14-32 50-8V50H-50Z" fill="#bd4a20"/><path d="M-50 22Q-8 10 50 24V50H-50Z" fill="#a63d17"/>',
  wool: '<path d="M-50-4Q-18-24 12-8T50-12V50H-50Z" fill="#92c944"/><path d="M-50 22Q-10 8 50 24V50H-50Z" fill="#7fb935"/>',
  grain: '<path d="M-60 50-14-50h14l-46 100zM-32 50 14-50h14l-46 100zM-4 50 42-50h14l-46 100zM24 50 70-50h14l-46 100z" fill="#eaaf24"/>',
  ore: '<path d="M-50 0-34-18-20-4-2-28 18-6 32-22 50 0V50H-50Z" fill="#7381a0"/><path d="M-50 24Q-8 12 50 26V50H-50Z" fill="#66738f"/>',
  desert: '<path d="M-50 2Q-26-18-2-4T50-10V50H-50Z" fill="#e3cb8e"/><path d="M-50 26Q-6 8 50 28V50H-50Z" fill="#d6ba78"/>',
  gold: '<path d="M-50 0-30-20-12-6 8-26 30-8 50-18V50H-50Z" fill="#4c2d13"/><path d="M-50 24Q-8 12 50 26V50H-50Z" fill="#3f240e"/>',
};
const EDGE = {lumber:'#0d3f23',brick:'#7d2a0f',wool:'#5c8f20',grain:'#b57c0c',ore:'#47536d',desert:'#b3965a',gold:'#281506'};

// A resource motif on its own hexagon, for lists and controls outside the map.
export const resourceIcon = r => `<svg class="resource-icon" viewBox="-26 -23 52 46" aria-hidden="true"><polygon points="${hexPoints(25.5)}" fill="${EDGE[r]}"/><polygon points="${hexPoints(23.5)}" fill="${COLORS[r]}"/>${at(0,1,.92,MOTIF[r])}</svg>`;
const house = (fill,label,s=1) => `<g transform="scale(${s})"><path d="M-10 9V-3L0-12 10-3V9Z" fill="${fill}" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>${label?`<g transform="translate(0 .6) scale(.17)" fill="${fill==='#f4f1e6'?INK:'#fff'}"><path d="${NUMERALS[label]}"/></g>`:''}</g>`;
export const seatIcon = i => `<svg class="seat-icon" viewBox="-13 -15 26 27" aria-hidden="true">${house(SEAT_COLORS[i])}</svg>`;

const numeral = (n,size,fill,x=0,y=0) => `<path d="${NUMERALS[n]}" fill="${fill}" transform="translate(${f(x)} ${f(y)}) scale(${size/100})"/>`;
function token(n) {
  const red=isRed(n),ink=red?RED:INK,p=pips(n);
  return `<g class="token" transform="translate(0 ${TOKEN.y})"><circle cy="1.8" r="${TOKEN.r+.6}" fill="#0a1f22" fill-opacity=".45"/><circle r="${TOKEN.r}" fill="${CREAM}" stroke="${red?RED:'#8b6a35'}" stroke-width="${red?2.4:1.2}"/>`
    +numeral(n,n>9?34:38,ink,0,-4)+Array.from({length:p},(_,i)=>`<circle cx="${f((i-(p-1)/2)*5.2)}" cy="12" r="2.15" fill="${ink}"/>`).join('')+'</g>';
}
const tileLabel = t => `${LABELS[t.resource]}${t.number?`, ${t.number}, ${pips(t.number)} ${pips(t.number)===1?'pip':'pips'}`:''}${t.group==='foreign'?', outer area':''}`;
function landTile(t,delay) {
  const {x,y}=center(t,SIZE);
  return `<g class="hex" data-resource="${t.resource}" role="img" aria-label="${escape(tileLabel(t))}" transform="translate(${f(x)} ${f(y)})"><g class="drop" style="--d:${delay}">`
    +`<use href="#fs-tile-${t.resource}"/>${t.number?token(t.number):''}</g></g>`;
}
function defs(used) {
  return `<defs><clipPath id="fs-hex"><polygon points="${hexPoints(TILE-1.6)}"/></clipPath>
<pattern id="fs-waves" width="120" height="84" patternUnits="userSpaceOnUse"><path d="M10 22q7-6 14 0t14 0M70 62q7-6 14 0t14 0" fill="none" stroke="#8fd0d3" stroke-opacity=".17" stroke-width="2.4" stroke-linecap="round"/></pattern>
${used.map(r=>`<g id="fs-tile-${r}"><polygon points="${hexPoints(TILE)}" fill="${EDGE[r]}"/><g clip-path="url(#fs-hex)"><polygon points="${hexPoints(TILE)}" fill="${COLORS[r]}"/>${GROUND[r]}</g>${r==='desert'?at(-21,-9,1.15,MOTIF.desert)+at(31,4,.6,MOTIF.desert):at(0,-22.5,r==='wool'?.92:.98,MOTIF[r])}</g>`).join('')}</defs>`;
}

// ---- Harbors
const RADIUS=20;
const gap = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
// Keep badges just off the coast. In a narrow bay, pull neighbors back toward
// their own shore so they never cover each other.
function placeBadges(harbors) {
  const list=harbors.map(h=>{
    const e=edge(h,h.side),c=center(h,SIZE),a={x:e.a.x*SIZE,y:e.a.y*SIZE},b={x:e.b.x*SIZE,y:e.b.y*SIZE},m={x:(a.x+b.x)/2,y:(a.y+b.y)/2},len=gap(m,c);
    return {h,a,b,m,n:{x:(m.x-c.x)/len,y:(m.y-c.y)/len},off:28,r:RADIUS};
  });
  const move=o=>{o.x=o.m.x+o.n.x*o.off;o.y=o.m.y+o.n.y*o.off;};
  list.forEach(move);
  for(let i=0;i<40;i++) {
    let crowded=false;
    for(const a of list)for(const b of list)if(a!==b&&gap(a,b)<a.r+b.r+2) {
      crowded=true;
      if(a.off>16)a.off-=.6;else if(a.r>14)a.r-=.4;
      move(a);
    }
    if(!crowded)break;
  }
  return list;
}
function harbor({h,a,b,x,y,r}) {
  const any=h.resource==='any',label=any?'3:1 harbor, any resource':`2:1 ${LABELS[h.resource].toLowerCase()} harbor`;
  const pier=v=>`M${f(v.x)} ${f(v.y)}L${f(x)} ${f(y)}`,d=pier(a)+pier(b),k=r/RADIUS;
  return `<g class="harbor" data-resource="${h.resource}" role="img" aria-label="${label}"><title>${label}</title>`
    +`<path d="${d}" stroke="${INK}" stroke-width="9" stroke-linecap="round"/><path d="${d}" stroke="#e6b877" stroke-width="5.4" stroke-linecap="round"/>`
    +`<g transform="translate(${f(x)} ${f(y)})${k===1?'':` scale(${f(k)})`}"><circle r="${RADIUS}" fill="${INK}"/><circle r="${RADIUS-1.6}" fill="${CREAM}"/>`
    +(any?numeral('3:1',28.5,INK)
      :`<circle r="${RADIUS-3.6}" fill="${COLORS[h.resource]}"/>${at(0,-3.4,.8,MOTIF[h.resource])}<rect x="-13" y="9" width="26" height="14" rx="7" fill="${INK}"/>${numeral('2:1',17.5,CREAM,0,16)}`)
    +'</g></g>';
}

// ---- Pieces
const pawn = `<ellipse cy="15" rx="12" ry="3.4" fill="#0a1f22" fill-opacity=".4"/><path d="M-10.5 14.5Q-9 9-6.5 6Q-9 2-5-3.5A7.5 7.5 0 1 1 5-3.5Q9 2 6.5 6Q9 9 10.5 14.5Z" fill="#2b3036" stroke="${CREAM}" stroke-width="2" stroke-linejoin="round"/><circle cx="-2.6" cy="-11" r="2" fill="#7d8791"/>`;
const ship = `<path d="M0-24V5" stroke="${INK}" stroke-width="3"/><path d="M2.5-21Q17-10 2.5 1Z" fill="#20262b" stroke="${CREAM}" stroke-width="1.6" stroke-linejoin="round"/><path d="M-2.5-17Q-16-7-2.5 1Z" fill="#20262b" stroke="${CREAM}" stroke-width="1.6" stroke-linejoin="round"/><path d="M-21 5H21L14 16H-14Z" fill="#8a5527" stroke="${CREAM}" stroke-width="1.8" stroke-linejoin="round"/>`;
function renderPieces(board,scenario) {
  const pieces=board.pieces||startingPieces(board.tiles,scenario);
  const t=board.tiles.find(t=>key(t)===key(pieces.robber)),r=center(pieces.robber,SIZE);
  let out=`<g class="piece" data-piece="robber" role="img" aria-label="Robber starts on ${LABELS[t.resource]}${t.number?' '+t.number:''}" transform="translate(${f(r.x+(t.number?27:8))} ${f(r.y+(t.number?-8:8))})"><title>Robber starts here${t.number?` (leave the ${t.number} token beneath it)`:''}</title>${at(0,0,t.number?.92:1.25,pawn)}</g>`;
  if(pieces.pirate) {
    const p=center(pieces.pirate,SIZE),frame=pieces.pirate.location==='frame';
    out+=`<g class="piece" data-piece="pirate" data-location="${pieces.pirate.location}" role="img" aria-label="Pirate starts ${frame?'on this frame position':'on this sea hex'}" transform="translate(${f(p.x)} ${f(p.y)})"><title>Pirate starts ${frame?'on the sea frame; do not add a hex tile':'here'}</title>${frame?'<circle r="30" fill="#0f3c44" fill-opacity=".5" stroke="#a9dcdc" stroke-width="2" stroke-dasharray="5 5"/>':''}${at(0,2,.95,ship)}</g>`;
  }
  return out;
}

// Settlement markers for the simulated draft, numbered in placement order.
export function renderDraft(draft,rotate=p=>p) {
  return draft.seats.flatMap((seat,i)=>seat.picks.map(pick=>{
    const p=rotate(pick);
    return `<g class="pick" data-seat="${i}" transform="translate(${f(p.x*SIZE)} ${f(p.y*SIZE)})"><title>Pick ${pick.turn}: seat ${seat.seat}, ${pick.pips} pips</title>${house(SEAT_COLORS[i],String(pick.turn),1.5)}</g>`;
  })).join('');
}
export const SCALE=SIZE;

// Outline each group of outer islands once, rather than every tile in it.
function outerOutline(tiles) {
  const land=new Map(tiles.filter(t=>t.resource!=='sea').map(t=>[key(t),t]));
  const d=[...land.values()].filter(t=>t.group==='foreign').flatMap(t=>DIRECTIONS.flatMap(([q,r],side)=>{
    if(land.get(`${t.q+q},${t.r+r}`)?.group==='foreign')return [];
    const e=edge(t,side);return [`M${f(e.a.x*SIZE)} ${f(e.a.y*SIZE)}L${f(e.b.x*SIZE)} ${f(e.b.y*SIZE)}`];
  })).join('');
  return d&&`<path class="outer" d="${d}" stroke="#ff9d2e" stroke-width="5.4" stroke-linecap="round" fill="none"/>`;
}
function bounds(board,badges) {
  const box=[Infinity,Infinity,-Infinity,-Infinity],add=(x,y,rx,ry=rx)=>{box[0]=Math.min(box[0],x-rx);box[1]=Math.min(box[1],y-ry);box[2]=Math.max(box[2],x+rx);box[3]=Math.max(box[3],y+ry);};
  for(const t of board.tiles){const c=center(t,SIZE);add(c.x,c.y,SIZE,SIZE*.866);}
  for(const b of badges)add(b.x,b.y,b.r,b.r+3);
  if(board.pieces?.pirate){const c=center(board.pieces.pirate,SIZE);add(c.x,c.y,30);}
  return {x:box[0]-8,y:box[1]-8,w:box[2]-box[0]+16,h:box[3]-box[1]+16};
}
export function renderBoard(board,scenario,{caption=''}={}) {
  const land=board.tiles.filter(t=>t.resource!=='sea').sort((a,b)=>center(a).y-center(b).y||a.q-b.q);
  const sea=board.tiles.filter(t=>t.resource==='sea'),badges=placeBadges(board.harbors),v=bounds(board,badges);
  const foot=caption?38:0,mid={x:v.x+v.w/2,y:v.y+v.h/2};
  const shore=(r,fill,opacity=1)=>`<g fill="${fill}" fill-opacity="${opacity}">${land.map(t=>{const c=center(t,SIZE);return `<polygon points="${hexPoints(r,c.x,c.y)}"/>`;}).join('')}</g>`;
  const ring=t=>{const c=center(t,SIZE);return Math.round(gap(c,mid)/SIZE);};
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${f(v.x)} ${f(v.y)} ${f(v.w)} ${f(v.h+foot)}" role="group" aria-labelledby="board-svg-title board-svg-desc"><title id="board-svg-title">${escape(scenario.title)} map, seed ${escape(board.seed)}</title><desc id="board-svg-desc">${land.length} land tiles. Each tile shows its resource and number token; dots under a number count its pips. Orange outlines mark outer areas, where nobody starts. Piers join each harbor to its two coastal corners. A pawn marks the robber's starting tile. A ship marks the pirate's starting position when in use; a dashed circle means it sits on the sea frame.</desc>${defs([...new Set(land.map(t=>t.resource))])}`
    // The page hides this fill and lets the waves run past the viewBox so the
    // map blends into its surroundings; exported images keep both, clipped.
    +`<rect class="ocean" x="${f(v.x)}" y="${f(v.y)}" width="${f(v.w)}" height="${f(v.h+foot)}" fill="#155560"/><rect class="waves" x="${f(v.x-1500)}" y="${f(v.y-1500)}" width="${f(v.w+3000)}" height="${f(v.h+3000)}" fill="url(#fs-waves)"/>`
    +`<g class="sea" fill="#2b8290" fill-opacity=".38" stroke="#8fd0d3" stroke-opacity=".3" stroke-width="1.2">${sea.map(t=>{const c=center(t,SIZE);return `<polygon points="${hexPoints(SIZE-1.5,c.x,c.y)}"/>`;}).join('')}</g>`
    +`<g class="coast">${shore(SIZE+11,'#4fb0b5',.55)}${shore(SIZE+4.5,'#f3e0ae')}${outerOutline(board.tiles)}</g>`
    +`<g class="harbors">${badges.map(harbor).join('')}</g>`
    +`<g class="land">${land.map(t=>landTile(t,ring(t))).join('')}</g>`
    +`<g class="pieces">${renderPieces(board,scenario)}</g><g class="overlay"></g>`
    +(caption?`<text x="${f(mid.x)}" y="${f(v.y+v.h+18)}" text-anchor="middle" font-family="Georgia,'Times New Roman',serif" font-weight="700" font-size="18" fill="${CREAM}">${escape(caption)}</text>`:'')
    +'</svg>';
}

// A tiny silhouette of a layout, for scenario buttons and saved maps.
export function renderMini(tiles) {
  const land=tiles.filter(t=>t.resource!=='sea'),c=tiles.map(t=>center(t,10));
  const x=Math.min(...c.map(p=>p.x))-11,y=Math.min(...c.map(p=>p.y))-10,w=Math.max(...c.map(p=>p.x))+11-x,h=Math.max(...c.map(p=>p.y))+10-y;
  return `<svg class="mini" viewBox="${f(x)} ${f(y)} ${f(w)} ${f(h)}" aria-hidden="true">${land.map(t=>{const p=center(t,10);return `<polygon points="${hexPoints(9.4,p.x,p.y)}" fill="${COLORS[t.resource]}"/>`;}).join('')}</svg>`;
}
