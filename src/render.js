import { adjacent, DIRECTIONS, center, corners, edge, key } from './geometry.js';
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

// Small emblems are also the building blocks of the landscape illustrations.
const path = (fill,d) => `<path fill="${fill}" d="${d}"/>`;
const sun = (x,y,r,fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const pine = path('#103930','M-2 10H2V17H-2Z M0-19L7-7 4-8 10 2 6 1 13 12Q0 9-13 12L-6 1-10 2-4-8-7-7Z')
  +path('#42ad72','M0-19L-1-6 1-7-2 3 1 1-2 10-13 12-6 1-10 2-4-8-7-7Z')
  +path('#9fda82','M0-19-3-9-7-7ZM-4-8-6 0-10 2ZM-6 1-9 9-13 12Z');
const brick = (x,y) => at(x,y,1,
  path('#792e23','M-9-3-5-7H9V2L5 6H-9Z')+
  path('#ffdfab','M-9-3-5-7H9L5-3Z')+
  path('#ff9059','M-9-3H5V6H-9Z')+
  path('#db5836','M-9 6-5 4H3L5-3V6Z')+
  path('#ffbd84','M-9-3H5L-8-2-9 5Z'));
const peak = path('#303b58','M-24 14-14 0-10-2 0-18 6-9 9-8 15 1 25 14Z')
  +path('#bacde0','M-24 14-14 0-10-2 0-18-2-4-6 1-5 4-14 14Z')
  +path('#7485a5','M-20 14-10-2-12 5ZM-7 14 1-5 0 3 4 2ZM5-4 18 13 10 7Z')
  +path('#fffdf3','M-11-1 0-18 6-9 9-8 12-3 5-7 4-4 0-9-5-1-5-5Z');
const ear = `<path d="M0 14V-6" stroke="#7b4c0a" stroke-width="2.2" stroke-linecap="round"/><path d="M0-17q3.4 3.6 0 7.6q-3.4-4 0-7.6z" fill="#a4640c"/>${[-8.5,-2.5,3.5].map(d=>`<path d="M-.4 ${d+4}q-6-.6-6.2-7q5.8.6 6.2 7z" fill="#a4640c"/><path d="M.4 ${d+4}q6-.6 6.2-7q-5.8.6-6.2 7z" fill="#7b4c0a"/>`).join('')}` +path('#c9851b','M-1-4Q-5-6-5-10ZM-1 2Q-5 0-5-4ZM-1 8Q-5 6-5 2Z');
const MOTIF = {
  lumber: at(-11,2,.73,pine)+at(11,2,.73,pine)+at(0,0,1,pine),
  brick: path('#803123','M-18 12-12 1H17L22 8 15 13Z')+
    brick(-9,6)+brick(7,6)+brick(-1,-4),
  ore: at(-9,4,.66,peak)+at(5,0,.92,peak),
  wool: '<path d="M-7.5 6v8M-2.5 7v8M4 7v8M8.5 6v8" stroke="#22302a" stroke-width="2.8" stroke-linecap="round"/><path d="M-12.5 6.5a6 6 0 0 1-1.5-10.5a6.5 6.5 0 0 1 7.5-7a7 7 0 0 1 11.5 0a6.5 6.5 0 0 1 7 7a6 6 0 0 1-1 10.5a6 6 0 0 1-7.5 2a7 7 0 0 1-8.5 0a6 6 0 0 1-7.5-2z" fill="#fffdf5"/><path d="M-12.5 6.5a6 6 0 0 1-3-5.5q9 6 27 1.5a6 6 0 0 1-1 4a6 6 0 0 1-7 2a7 7 0 0 1-8.5 0a6 6 0 0 1-7.5-2z" fill="#cfd9c4"/><path d="M9-7.5q2-3.5 6.5-2.5t5 5.5t-4 5.5t-6.5-2.5z" fill="#22302a"/><path d="M12-7Q6-12 5-9Q6-5 12-5ZM16-9Q22-13 22-10L19-7Z" fill="#22302a"/><path d="M-12-4q1-5 5-3 2-5 6-2-4 0-5 4-3-2-6 1M-3-1q2-4 6-2L-3-1" fill="#e2e8d2"/><circle cx="16" cy="-5.5" r="1.2" fill="#fff"/>',
  grain: [[-12,3,-22],[12,3,22],[0,0,0]].map(([x,y,a])=>
    `<g transform="translate(${x} ${y}) rotate(${a})">${ear}</g>`).join(''),
  gold: '<path d="M-17 13-13 3-4 1 1 7 0 13Z" fill="#e79f12"/><path d="M-13 3-4 1 1 7-8 8Z" fill="#fff0a8"/><path d="M0 13 2 4 11 2 17 7 16 13Z" fill="#d98c08"/><path d="M2 4 11 2 17 7 7 8.5Z" fill="#ffdc5c"/><path d="M-9 1-6-9 4-12 10-5 8 1Z" fill="#f2b11d"/><path d="M-6-9 4-12 10-5-1-3Z" fill="#fff6c9"/>'+path('#b66a16','M-1-3 10-5 8 1 0 1ZM7 8.5 17 7 16 13 10 13ZM-8 8 1 7 0 13-6 13Z'),
  desert: '<path d="M-3.5 14V-10a3.5 3.5 0 0 1 7 0V14z" fill="#3f8a4d"/><path d="M-3.5 14V-10a3.5 3.5 0 0 1 3.5-3.5V14z" fill="#6db36a"/><path d="M-3 4h-6.5v-7M3 0h6.5v-7" fill="none" stroke="#3f8a4d" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"/>',
};
// Horizons fade into the local tile colour. Keep the darkest silhouettes
// beside the counter and the lightest opening behind the main subject.
const SKY = {lumber:'#80c591',brick:'#ffac73',ore:'#afc8df',wool:'#e2ef91',grain:'#fff196',gold:'#a26338',desert:'#ffca82'};
const BACK = {
  lumber: path('#338560','M-46-19-36-16-29-23-23-18-18-25-7-17 14-27 20-24 25-28 46-14V40H-46Z')
    +path('#17583f','M-45-3-32-10-29-19-25-11-20-22-15-10-4-14 5-20 13-12 23-23 30-12 33-16 45-4V40H-45Z'),
  ore: path('#758bab','M-48-6-30-24-24-21-14-29-6-22 2-23 21-31 32-18 45-14V40H-48Z')
    +path('#dce6ec','M-26-20-14-29-18-23-20-24ZM12-26 21-31 18-25 17-27Z'),
  wool: path('#93c94c','M-48-22Q-28-31 4-18T48-23V40H-48Z')
    +path('#6cad46','M-48 6Q3-31 48-21V40H-48Z'),
  grain: path('#edaa28','M-50-19Q-31-25 0-18T50-21V40H-50Z')
    +path('#ffda59','M-50-8Q0-22 50-10V40H-50Z'),
  brick: path('#d05c39','M-50-6-31-20-30-26-18-27-16-20-6-14 23-21 25-26 38-26 48-8V40H-50Z')
    +path('#9c3926','M-30-26-18-27-16-20-6-14-21-12-25-21ZM48-8 26-14 33-21 25-26H38Z'),
  desert: sun(-5,-22,11,'#fff6c0')
    +path('#d99457','M-48-7-30-15-28-25H-17L-14-15-7-12 15-17 19-27H25L28-15 46-9V40H-48Z')
    +path('#b86b44','M-28-25H-17L-14-15-7-12-21-11-23-22ZM19-27H25L28-15 37-12 22-14Z'),
  gold: path('#573225','M-48-2-22-28-13-22 0-26 9-19 21-31 47-7V40H-48Z')
    +path('#341f21','M-48 8-30-16-19-22-10-12 14-15 21-23 47 1V40H-48Z'),
};
const FRONT = {
  lumber: path('#0d4939','M-50 7Q-36-5-19 2T50-4V40H-50Z')
    +path('#1a6747','M-44 2Q-20 9 3 26L-18 16-35 17ZM15 16Q28 6 48 2L38 13Z')
    +path('#82ba5c','M-32 17l-4-6 4 3 2-7 1 7 5-3-4 6ZM26 22l-3-6 4 3 3-5-1 7Z'),
  ore: path('#556789','M-48 4-30-13-21-6-12-2 9 1 24-8 31-15 48 4V40H-48Z')
    +path('#95aac3','M-48 4-30-13-33-4-30-5-39 9ZM16 8 31-15 27-2 30-4Z')
    +path('#364664','M-48 0-24 12-6 18 35 5 48-6V40H-48Z')
    +path('#6e81a1','M-40 9-24 12-16 20ZM24 18 35 5 32 13Z'),
  wool: path('#b5db53','M-49 0Q-24-14 10-7T49-3V40H-49Z')
    +path('#86bd3f','M-50 22Q1 8 49-5V40H-50Z')
    +path('#599b42','M-50 5Q-19 9 21 40H-50Z M7 40Q28 16 45 11V40Z')
    +path('#f9f8ac','M-44 0-22-7-21-5-44 3ZM-36 5V-6H-34V4ZM-28 2V-9H-26V1Z')
    +path('#568c34','M26 6l-3-6 4 3 2-5v8ZM-25 9l-5-5 5 2 2-4v7Z'),
  grain: path('#e99e1f','M-50 0Q-4-15 50-7V40H-50Z')
    +path('#ffcf3b','M-50 8Q-14-7 21-8Q-18-3-50 19ZM-43 29Q-19 3 23-8Q-12 4-34 36ZM18 40Q17 9 27-8Q23 9 32 40ZM48 24Q31 5 29-8Q37 8 49 10Z')
    +path('#b96c13','M-43 33Q-23 7 12-4Q-19 10-32 35ZM40 31Q27 12 28-5Q32 14 45 22Z'),
  brick: path('#ef7748','M-48-3-22-12-9-10 8-12 36-17 48-7V40H-48Z')
    +path('#b9482c','M-48 4-26 1-23-4 6-6 34-12 48-9V40H-48Z')
    +path('#903127','M-48 11-23 7-18 14 20 22 29 11 48 6V40H-48Z')
    +path('#e8663e','M-48 11-23 7-20 11-37 14ZM24 21 29 11 48 6 38 12Z'),
  desert: path('#f7df9a','M-48-7Q-30-14 2-6T48-10V40H-48Z')
    +path('#e6ad63','M-48 3Q-23 14 17-1L7 8 48 11V40H-48Z')
    +path('#ffeaa9','M-48 27Q-20 2 48 5Q10 6-12 25L-4 40H-48Z')
    +path('#cd884c','M-29 40Q10 12 48 21L32 40Z'),
  gold: path('#724127','M-48 8-34-10-14-6 13-4 36-13 48 4V40H-48Z')
    +path('#392422','M-48-3-21 13 16 8 48-2V40H-48Z')
    +path('#da8927','M-42 0-30 4-22 14-31 7ZM40-3 29 7 25 18 33 7Z')
    +path('#fff3a4','M-24-32l1 5 5 1-5 1-1 5-1-5-5-1 5-1ZM23-24l2 6 5 2-5 1-2 7-1-7-6-1 6-2Z'),
};
const use = (id,x=0,y=0,s=1) => at(x,y,s,`<use href="#fs-${id}"/>`);
const mirror = body=>`<g transform="scale(-1 1)">${body}</g>`;
const pineAt=(x,y,s)=>use('pine',x,y,s);
const log=(x,y)=>at(x,y,1,path('#622f1a','M0-4L15-7Q20-4 16 1L0 4Z')
  +path('#b76c35','M0-4L15-7 17-5 0-1Z')+sun(0,0,4,'#ffce85')+sun(0,0,2,'#b97438'));
const blade = path('#8c5019','M0 0L-2-15H3V-6Z')+path('#fff0ac','M0-14H2V-6L0-4Z');
const mill = path('#b16b20','M-7 12-4-3H5L9 12Z')+path('#ffe6a3','M-7 12-4-3H1L2 12Z')
  +path('#783b1f','M-8-3 0-11 8-3ZM-3 12V7H0V12Z')
  +[30,120,210,300].map(a=>`<g transform="rotate(${a})">${blade}</g>`).join('')+sun(0,0,2,'#64351f');
const kiln = path('#873122','M-16 11V-1L-7-10V-18H6V-10L16-1V11Z')
  +path('#ff9b59','M-16 11V-1L-7-10V-18H0V-8L-4 0V11Z')
  +path('#ffcb8c','M-17-2H16V1H-17ZM-8-19H7V-16H-8Z')
  +path('#502726','M-9 11V7A8 8 0 0 1 7 7V11Z')+path('#ff851e','M-6 11L-5 5-2 8 1 2 4 11Z')
  +path('#ffe284','M-4 11L-1 7 1 11Z');
const glint=path('#fff6bf','M0-8 1-1 6 0 1 1 0 8-1 1-6 0-1-1Z');

function landscape(r,i) {
  const back=use('back-'+r),front=i===1?mirror(use('front-'+r)):use('front-'+r);
  const emblem=(a,b,s)=>use('art-'+r,a,b,s);
  switch(r) {
    case 'lumber':
      if(i===1) return back+pineAt(-18,-17,1.08)+pineAt(-5,-13,.82)+pineAt(25,-12,.71)+front
        +path('#103930','M-7-7L15-14 34-6 8-3Z')+log(-3,-12)+log(6,-12)+log(1,-20)+pineAt(-30,1,.7);
      if(i===2) return back+path('#9bc776','M-32-1Q0-25 38-14L-8 14Z')
        +path('#367c49','M-40-6Q-15-18 42-1V16H-40Z')+front
        +pineAt(-14,-13,1.29)+pineAt(14,-16,1.1)+pineAt(28,-4,.7);
      return back+pineAt(-25,-11,.87)+pineAt(24,-13,.91)+pineAt(-13,-17,.9)
        +pineAt(11,-16,.9)+pineAt(-2,-16,1.13)+front+pineAt(-32,2,.75)+pineAt(31,3,.55);
    case 'ore':
      if(i===1) return back+use('peak',-13,-16,1.14)+use('peak',12,-16,1.14)+front;
      if(i===2) return back+use('peak',-10,-15,1.26)+front
        +path('#222b3e','M4-6V-19L15-25 25-18V-6Z')
        +path('#bd8955','M3-6V-21H26V-6H22V-18H7V-6Z')
        +path('#ffdb9d','M1-23H28V-20H1ZM5-18H11L6-12ZM22-18H17L22-12Z')
        +path('#72533a','M12-3L29-5 31-3 14-1ZM19 2L34 0 37 2 22 4Z')
        +path('#a8b6c6','M10-8H12L29 6H26ZM17-8H19L38 4H35Z');
      return back+use('peak',0,-12,1.43)+front;
    case 'wool': {
      const sheep=(x,y,s,left=false)=>at(x,y,s,'<ellipse cy="15" rx="17" ry="3" fill="#5b923c"/>'
        +(left?mirror(emblem(0,0,1)):emblem(0,0,1)));
      const flowers=[[-28,15],[28,14],[30,12]].map(([a,b])=>sun(a,b,1.5,'#fff6b3')).join('');
      if(i===1) return back+front+sheep(12,-25,.67)+sheep(-16,-19,.76)+flowers;
      if(i===2) return back+front+path('#729448','M-39-6Q-10-24 36-11L-20 0Z')
        +path('#827b56','M8-14L33-10 40 1 7-5Z')
        +path('#e3d9a0','M9-14L21-12V-8L9-10ZM22-12L34-10V-6L22-8ZM15-8L28-6V-2L15-4ZM29-6L37-5 39 0 29-2Z')
        +sheep(-4,-24,.93,true)+flowers;
      return back+front+sheep(0,-23,1)+flowers;
    }
    case 'grain':
      if(i===1) return back+front+at(10,-22,1.04,mill)+emblem(-17,-15,.71)+use('ear',30,5,.66);
      if(i===2) return back+front+path('#a55a0c','M-20-4L-14-17-5-17 1-4ZM7-6L13-16 20-16 26-6Z')
        +emblem(16,-21,.63)+emblem(-10,-24,.77)
        +path('#ffe18a','M-19-17H-1V-14H-19ZM9-16H22V-13H9Z')
        +path('#743b0d','M-19-14H-1V-12H-19ZM9-13H22V-11H9Z');
      return back+front+emblem(0,-21,1.03)+use('ear',-30,3,.69)+use('ear',31,4,.78);
    case 'brick':
      if(i===1) return back+front+at(6,-18,1,kiln)+emblem(-17,-14,.72)+use('block',28,-1,.7);
      if(i===2) return back+path('#a9422a','M-48-16H-23V-23H-15V-30H25V-22H11V-16H1V-5H-48Z')
        +path('#ffc285','M-15-30H25L22-27H-15ZM-23-23H11L6-20H-23ZM-40-16H1L-4-13H-40Z')
        +front+emblem(12,-16,.9)+use('block',-22,-6,.8)+use('block',-32,4,.74);
      return back+front+at(-4,-21,1.21,path('#8d3224','M-18 12L6 6H20L26 13 1 16Z'))
        +emblem(-4,-21,1.21)+at(29,3,.74,path('#802820','M-9 6L6 0 14 5 8 8Z')+use('block'));
    case 'desert':
      if(i===1) return path('#dc9351','M-48-1Q-26-29-7-19T44-17V25H-48Z')
        +path('#ffedac','M-44-4Q-21-28-7-19Q-19-19-22-9Z')+front
        +emblem(-15,-14,1.38)+emblem(-32,2,.6)+path('#c6894d','M18-5l4-5 5 5ZM28-4l4-3 4 4Z');
      if(i===2) return path('#c68046','M-45-6-24-18-22-29H-6L-3-18 14-8 46-2V13H-45Z')
        +path('#e8a85d','M-45-6-24-18-22-29H-14L-16-19-9-6Z')
        +path('#ffe198','M-23-29H-6L-9-26H-23Z')+front+emblem(18,-13,1.13)+emblem(-24,9,.92);
      return back+front+at(-22,-5,1.21,path('#c78343','M-4 14L4 12 18 15 10 16Z')+emblem(0,0,1))
        +emblem(29,7,.67)+path('#ae743d','M-27 22l4-4 3 4ZM-19 23l2-2 3 2Z');
    case 'gold':
      if(i===1) return back+front+path('#412527','M-34-10-14-32 7-36 26-13-4-9Z')
        +path('#ed9e14','M-36-4-16-25-6-22 4-33 17-28 8-28-4-15-14-19Z')
        +path('#fff2a1','M-24-15-16-25-6-22-15-22ZM-6-22 4-33 2-27Z')
        +emblem(12,-17,.9)+at(-15,-23,.85,glint);
      if(i===2) return back+front+path('#477478','M-21-29Q30-26 7-16T39 3L31 12Q-21-9-1-18T-21-29Z')
        +path('#a4c1a3','M-8-26Q16-24 1-18Q10-23-8-26ZM8-11L36 5Q13-2 8-11Z')
        +emblem(-11,-17,.96)+emblem(20,-20,.55)+at(26,2,.74,glint);
      return back+front+at(0,-22,1.18,path('#2d1f20','M-17 13L1 8 21 12 14 16Z')+emblem(0,0,1))
        +path('#ffbd27','M-34 13l3-7 6 1 2 5ZM24 11l3-5 5 1 1 4Z')
        +path('#fff4aa','M-31 6l6 1-4 3ZM27 6l5 1-3 2Z');
  }
}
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
function landTile(t,delay,index) {
  const {x,y}=center(t,SIZE);
  return `<g class="hex" data-resource="${t.resource}" role="img" aria-label="${escape(tileLabel(t))}" transform="translate(${f(x)} ${f(y)})"><g class="drop" style="--d:${delay}">`
    +`<use href="#fs-tile-${t.resource}-${index}"/>${t.number?token(t.number):''}</g></g>`;
}
// Tapered ripples, staggered over a larger repeat than a single tile.
const swell=path('#a7efde','M-26 1Q-8-2 4-1L26 0Q6 2-3 1ZM-10 6L2 4 14 5 0 6Z');
const waves=[[46,26,.78],[158,59,1],[264,19,.55],[91,139,.52],[212,169,.84],[311,98,.72],[29,202,.69],[146,237,.59],[281,222,1],[56,80,.43]]
  .map(([x,y,s])=>at(x,y,s,swell)).join('');
const fish=path('#a7efde','M-10 0Q-4-7 7-1L12-5V5L7 1Q-4 7-10 0Z')+sun(-6,-.6,.92,'#235d6c');
const seaArt=[
  at(-4,-4,.93,swell)+at(10,9,.52,swell),
  at(-3,-6,.95,fish)+at(9,5,.64,fish)+at(-13,9,.45,fish),
  path('#0a4957','M-25 6L-15-4-8-5-1-16 10-7 12 0 19-3 26 6Z')
    +path('#80d8cc','M-12 1L-1-16-4-3ZM11 5L19-3 16 3Z')+at(0,6,1,swell),
];
function seaTile(tile,i) {
  const c=center(tile,SIZE);
  return at(f(c.x),f(c.y),1,`<polygon points="${hexPoints(SIZE-1.5)}" fill="url(#fs-depth)" stroke="#8fd0d3" stroke-opacity=".39" stroke-width="1.4"/>`
    +`<use href="#fs-water-${[0,1,0,2,0,0,1][i%7]}" opacity=".2"/>`);
}
function defs(used) {
  const group=(id,body)=>`<g id="fs-${id}">${body}</g>`;
  return `<defs><clipPath id="fs-hex"><polygon points="${hexPoints(TILE-1.6)}"/></clipPath>
<pattern id="fs-waves" width="353" height="263" patternUnits="userSpaceOnUse"><g opacity=".14">${waves}</g></pattern>
<linearGradient id="fs-depth" x2="30%" y2="100%"><stop stop-color="#389ca6" stop-opacity=".43"/><stop offset="1" stop-color="#237587" stop-opacity=".29"/></linearGradient>
${seaArt.map((art,i)=>group('water-'+i,art)).join('')}
${group('pine',pine)+group('peak',peak)+group('block',brick(0,0))+group('ear',ear)}
${used.map(r=>`<linearGradient id="fs-sky-${r}" x2="15%" y2="56%"><stop stop-color="${SKY[r]}"/><stop offset="1" stop-color="${COLORS[r]}"/></linearGradient>`
    +group('back-'+r,BACK[r])+group('front-'+r,FRONT[r])+group('art-'+r,MOTIF[r])
    +[0,1,2].map(i=>group(`tile-${r}-${i}`,`<polygon points="${hexPoints(TILE)}" fill="${EDGE[r]}"/><g clip-path="url(#fs-hex)"><polygon points="${hexPoints(TILE)}" fill="url(#fs-sky-${r})"/>${landscape(r,i)}</g>`)).join('')).join('')}</defs>`;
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
    +`<path d="${d}" stroke="${INK}" stroke-width="9" stroke-linecap="round"/><path d="${d}" stroke="#ab6a40" stroke-width="5.4" stroke-linecap="round"/><path d="${d}" stroke="#ffd692" stroke-width="5.4" stroke-dasharray="4 1"/>`
    +`<g transform="translate(${f(x)} ${f(y)})${k===1?'':` scale(${f(k)})`}"><circle r="${RADIUS}" fill="${INK}"/><circle r="${RADIUS-1.6}" fill="${CREAM}"/>`
    +(any?numeral('3:1',28.5,INK)
      :`<circle r="${RADIUS-3.6}" fill="${COLORS[h.resource]}"/>${use('art-'+h.resource,0,-2.8,{ore:.62,grain:.7,wool:.73}[h.resource]??.8)}<rect x="-13" y="9" width="26" height="14" rx="7" fill="${INK}"/>${numeral('2:1',17.5,CREAM,0,16)}`)
    +'</g></g>';
}

// ---- Pieces
const pawn = '<ellipse cy="15" rx="13" ry="4" fill="#0a1f22" opacity=".4"/>'
  +`<path d="M-11 15V11L-8 9Q-4 4-7-1L-5-4A7.7 7.7 0 1 1 5-4L7-1Q4 4 8 9L11 11V15Z" fill="#171f2a" stroke="${CREAM}" stroke-width="2.2" stroke-linejoin="round"/>`
  +path('#3b4c5e','M-5-6A6.4 6.4 0 0 1 4-15Q4-5-5-6ZM-5 0H2L-2 9H-7Q-4 6-5 0Z')
  +path('#81919a','M-5-3H5L6-1H-6ZM-7 10H7L9 12H-9Z')+sun(-2.6,-12,2,'#a5bcca');
const ship = `<g stroke="${CREAM}" stroke-width="1.9" stroke-linejoin="round">
  <path d="M0-23V6" stroke-width="2.6"/>
  <path fill="#17212d" d="M2-19Q15-12 17 1Q10-1 2 2ZM-2-15Q-12-11-16 2L-2 1Z"/>
  <path fill="#603623" d="M-22 4Q-3 8 22 3L14 15H-13Z"/></g>`
  +path('#445b6c','M4-16Q11-9 10-2L4 0ZM-5-11L-7-2-13 0Z')
  +path('#ffb05f','M-1-24L-13-22-1-18ZM-19 6Q0 10 19 5L16 9Q-1 12-16 9Z')
  +path('#c77438','M-16 9L7 11-12 13Z')+at(0,18,.83,swell);
function renderPieces(board,scenario) {
  const pieces=board.pieces||startingPieces(board.tiles,scenario);
  const t=board.tiles.find(t=>key(t)===key(pieces.robber)),r=center(pieces.robber,SIZE);
  let out=`<g class="piece" data-piece="robber" role="img" aria-label="Robber starts on ${LABELS[t.resource]}${t.number?' '+t.number:''}" transform="translate(${f(r.x+(t.number?27.5:8))} ${f(r.y+(t.number?-10:8))})"><title>Robber starts here${t.number?` (leave the ${t.number} token beneath it)`:''}</title>${at(0,0,t.number?.92:1.25,t.number?'<g transform="rotate(-11)">'+pawn+'</g>':pawn)}</g>`;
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
  // Use original tile order and adjacency, both invariant under rotation.
  // Avoid matching neighboring tiles, then balance usage across the board.
  const variants=new Map(),counts=new Map();
  for(const tile of board.tiles) {
    if(tile.resource==='sea')continue;
    const usage=counts.get(tile.resource)??[0,0,0],near=[0,0,0];
    for(const [other,i] of variants)if(other.resource===tile.resource&&adjacent(tile,other))near[i]++;
    const choice=[0,1,2].sort((a,b)=>near[a]-near[b]||usage[a]-usage[b])[0];
    variants.set(tile,choice);
    usage[choice]++;
    counts.set(tile.resource,usage);
  }
  const land=board.tiles.filter(t=>t.resource!=='sea').sort((a,b)=>center(a).y-center(b).y||a.q-b.q);
  const sea=board.tiles.filter(t=>t.resource==='sea'),badges=placeBadges(board.harbors),v=bounds(board,badges);
  const foot=caption?38:0,mid={x:v.x+v.w/2,y:v.y+v.h/2};
  const shore=(r,fill,opacity=1)=>`<g fill="${fill}" opacity="${opacity}" stroke="${fill}" stroke-width="3" stroke-linejoin="round">${land.map(t=>{const c=center(t,SIZE);return `<polygon points="${hexPoints(r-1.7,c.x,c.y)}"/>`;}).join('')}</g>`;
  const ring=t=>{const c=center(t,SIZE);return Math.round(gap(c,mid)/SIZE);};
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${f(v.x)} ${f(v.y)} ${f(v.w)} ${f(v.h+foot)}" role="group" aria-labelledby="board-svg-title board-svg-desc"><title id="board-svg-title">${escape(scenario.title)} map, seed ${escape(board.seed)}</title><desc id="board-svg-desc">${land.length} land tiles. Each tile shows its resource and number token; dots under a number count its pips. Orange outlines mark outer areas, where nobody starts. Piers join each harbor to its two coastal corners. A pawn marks the robber's starting tile. A ship marks the pirate's starting position when in use; a dashed circle means it sits on the sea frame.</desc>${defs([...new Set(land.map(t=>t.resource))])}`
    // The page hides this fill and lets the waves run past the viewBox so the
    // map blends into its surroundings; exported images keep both, clipped.
    +`<rect class="ocean" x="${f(v.x)}" y="${f(v.y)}" width="${f(v.w)}" height="${f(v.h+foot)}" fill="#155560"/><rect class="waves" x="${f(v.x-1500)}" y="${f(v.y-1500)}" width="${f(v.w+3000)}" height="${f(v.h+3000)}" fill="url(#fs-waves)"/>`
    +`<g class="sea">${sea.map(seaTile).join('')}</g>`
    +`<g class="coast">${shore(SIZE+15,'#27888f',.62)}${shore(SIZE+10,'#52b9b5')}${shore(SIZE+6.7,'#c2f4df')}${shore(SIZE+4.5,'#f3e0ae')}${outerOutline(board.tiles)}</g>`
    +`<g class="harbors">${badges.map(harbor).join('')}</g>`
    +`<g class="land">${land.map(t=>landTile(t,ring(t),variants.get(t))).join('')}</g>`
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
