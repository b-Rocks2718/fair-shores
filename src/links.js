import { DEFAULTS } from './generator.js';
export const VERSION=5;
const FAMILIES=['base','shores','islands','desert'];
const BOOLEANS=Object.keys(DEFAULTS).filter(k=>typeof DEFAULTS[k]==='boolean');
// Only settings that differ from these appear in a link. They are part of the
// link format: keep them fixed even if the app's own defaults change later.
const LINK_DEFAULTS={balance:'total',variance:0,balanceStarts:true,noAdjacentHarbors:true,noAdjacentRed:true,noAdjacentSame:false,noAdjacentResources:false,recommendedHarbors:false,recommendedTiles:false,foreignHarbors:true};
const FLAGS={balanceStarts:'any-starts',noAdjacentHarbors:'harbors-touch',noAdjacentRed:'reds-touch',noAdjacentSame:'numbers-apart',noAdjacentResources:'terrain-apart',recommendedHarbors:'book-harbors',recommendedTiles:'book-tiles',foreignHarbors:'home-harbors'};
const BALANCE={perTile:'per-tile',off:'unbalanced'};

// Turn anything from a link or storage into a state the generator accepts.
export function normalizeState(raw) {
  const v=[1,2,3,4].includes(raw?.v)?raw.v:VERSION,given=raw?.options??{},options={...DEFAULTS};
  for(const k of BOOLEANS)if(typeof given[k]==='boolean')options[k]=given[k];
  if(['total','perTile','off'].includes(given.balance))options.balance=given.balance;
  if(Number.isInteger(given.variance)&&given.variance>=0&&given.variance<=100)options.variance=given.variance;
  // Features that arrived later stay off for maps made before them.
  if(v===1)options.balanceStarts=false;
  if(v<4)options.foreignHarbors=false;
  let players=[3,4,5,6].includes(raw?.players)?raw.players:4;
  if(v>=3&&players===5)players=6;
  return {v,family:FAMILIES.includes(raw?.family)?raw.family:'base',players,seed:typeof raw?.seed==='string'?raw.seed.slice(0,64):'',options};
}
// v5/shores/4/amber-gull-42/numbers-apart,variance-40
export function encodeState({v,family,players,seed,options}) {
  const flags=Object.keys(FLAGS).filter(k=>options[k]!==LINK_DEFAULTS[k]).map(k=>FLAGS[k]);
  if(options.balance!==LINK_DEFAULTS.balance)flags.push(BALANCE[options.balance]);
  if(options.variance)flags.push(`variance-${options.variance}`);
  return [`v${v}`,family,players,encodeURIComponent(seed),...(flags.length?[flags.join(',')]:[])].join('/');
}
// Returns null for anything that isn't a map link. Links from before the short
// format hold URI-encoded JSON and still open.
export function decodeState(hash) {
  const text=hash.replace(/^#/,'');
  try {
    const plain=decodeURIComponent(text);
    if(plain.startsWith('{')) {
      const raw=JSON.parse(plain);
      return [1,2,3,4,5].includes(raw.v)?normalizeState(raw):null;
    }
    const m=/^v([1-5])\/(\w+)\/([3-6])\/([^/]+)(?:\/([\w,-]*))?$/.exec(text);
    if(!m||!FAMILIES.includes(m[2]))return null;
    const flags=(m[5]||'').split(','),options={...LINK_DEFAULTS};
    for(const k of Object.keys(FLAGS))if(flags.includes(FLAGS[k]))options[k]=!LINK_DEFAULTS[k];
    for(const k of Object.keys(BALANCE))if(flags.includes(BALANCE[k]))options.balance=k;
    options.variance=Number(flags.find(f=>/^variance-\d+$/.test(f))?.slice(9)??0);
    return normalizeState({v:Number(m[1]),family:m[2],players:Number(m[3]),seed:decodeURIComponent(m[4]),options});
  } catch { return null; }
}
