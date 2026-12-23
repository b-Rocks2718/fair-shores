// Map seeds double as island names, so a map can be read out across a table.
const FIRST='amber brisk calm copper coral crooked dusky eastern far foggy gentle gilded golden green hidden high iron ivory lone long low lucky misty mossy northern old pale quiet red rocky salty sandy scarlet silver sleepy southern stony stormy sunny swift twin western white wild windy winter'.split(' ');
const SECOND='anchor bay beacon bluff cape channel cliff cove crane crest current drift dune eddy fjord gull harbor haven headland heron hollow inlet isle jetty kelp lagoon lantern ledge lookout marsh mooring narrows oar osprey otter pelican pier point port puffin quay reef ridge sail seal shoal shore sound spit strait tern tide wharf whale'.split(' ');
export function randomName(random=()=>crypto.getRandomValues(new Uint32Array(1))[0]/2**32) {
  const pick=list=>list[Math.floor(random()*list.length)];
  return `${pick(FIRST)}-${pick(SECOND)}-${10+Math.floor(random()*90)}`;
}
function parts(seed) {
  const m=/^([a-z]+)[\s-]+([a-z]+)[\s-]+(\d{2})$/i.exec(seed.trim());
  if(!m)return null;
  const a=m[1].toLowerCase(),b=m[2].toLowerCase();
  return FIRST.includes(a)&&SECOND.includes(b)?[a,b,m[3]]:null;
}
// “Amber Gull 42” typed by hand is the same map as amber-gull-42. Any other
// seed is left exactly as entered, because older maps are case-sensitive.
export const canonicalSeed = seed => parts(seed)?.join('-')??seed.trim();
export const displayName = seed => {
  const p=parts(seed);
  return p&&canonicalSeed(seed)===seed?`${p[0][0].toUpperCase()+p[0].slice(1)} ${p[1][0].toUpperCase()+p[1].slice(1)} ${p[2]}`:seed;
};
