import { SCENARIOS, getScenario } from './scenarios.js';
import { DEFAULTS, boardStats, isRed, pips, tally } from './generator.js';
import { center, corners, rotateBoard, rotatePoint } from './geometry.js';
import { cornerSpots, simulateDraft } from './draft.js';
import { LABELS, COLORS, SCALE, escape, renderBoard, renderDraft, renderMini, resourceIcon, seatIcon } from './render.js';
import { VERSION, decodeState, encodeState, normalizeState } from './links.js';
import { canonicalSeed, displayName, randomName } from './names.js';
import { saveImage, saveSvg, shareImage, canShareImage } from './export.js';

const $ = id => document.getElementById(id);
const BOOLEANS = Object.keys(DEFAULTS).filter(k=>typeof DEFAULTS[k]==='boolean');
const RESOURCES = ['lumber','brick','wool','grain','ore'];
const small = matchMedia('(max-width: 900px), (max-height: 520px)');
const scenarioOf = board => SCENARIOS.find(s=>s.id===board.scenarioId);
const playersText = n => n>4?'5–6\u00a0players':`${n}\u00a0players`;
const plural = (n,word) => `${n} ${word}${n===1?'':'s'}`;
const list = items => items.length<2?items.join(''):`${items.slice(0,-1).join(', ')} and ${items.at(-1)}`;

const store = {
  get(name,fallback){try{return JSON.parse(localStorage.getItem(name))??fallback;}catch{return fallback;}},
  set(name,value){try{localStorage.setItem(name,JSON.stringify(value));return true;}catch{return false;}},
};

// ---- State. `shown` is the map on screen; `trail` is every map this visit.
let trail=[],index=-1,shown=null,rotation=0,highlight=null,step=0,wakeLock=null;
let showDraft=store.get('fair-shores-draft',false)===true;

// ---- Settings form
function readForm(seed) {
  const checked=name=>document.querySelector(`[name=${name}]:checked`).value;
  return normalizeState({v:VERSION,family:checked('family'),players:Number(checked('players')),seed,
    options:{balance:checked('balance'),variance:Number($('variance').value),...Object.fromEntries(BOOLEANS.map(k=>[k,$(k).checked]))}});
}
function writeForm({family,players,seed,options}) {
  drawFamilies(players,family);
  document.querySelector(`[name=players][value="${players>4?6:players}"]`).checked=true;
  document.querySelector(`[name=balance][value="${options.balance}"]`).checked=true;
  $('variance').value=options.variance;
  for(const k of BOOLEANS)$(k).checked=options[k];
  $('seed').value=seed;
  explainSettings();
}
function drawFamilies(players,selected) {
  const names={base:'Base game',shores:'New Shores',islands:players>4?'Six Islands':'Four Islands',desert:'Through the Desert'};
  const focused=document.activeElement?.name==='family';
  $('families').innerHTML=Object.entries(names).map(([id,name])=>`<label><input type="radio" name="family" value="${id}"${id===selected?' checked':''}><span>${renderMini(getScenario(id,players).tiles)}<b>${name}</b></span></label>`).join('');
  if(focused)document.querySelector('[name=family]:checked').focus();
}
const varianceText = v => v===0?'As even as possible':v<40?'Slightly uneven':v<60?'Uneven':v<=75?'Like a random board':'Lopsided';
function explainSettings() {
  const {family,players,options}=readForm(''),s=getScenario(family,players),notes=[],split=['shores','desert'].includes(family);
  for(const input of document.querySelectorAll('[name=balance]'))input.disabled=options.recommendedTiles;
  $('balanceStarts').disabled=options.recommendedTiles;
  $('variance').disabled=options.recommendedTiles||options.balance==='off';
  $('foreign-row').hidden=!split;
  $('foreignHarbors').disabled=options.recommendedHarbors;
  $('variance-value').textContent=varianceText(options.variance);
  $('balance-help').textContent=options.recommendedTiles?'The rulebook’s printed numbers are used as they are.'
    :options.balance==='total'?'Every resource produces about the same amount.'
    :options.balance==='perTile'?'Every tile is about as strong, so resources with more tiles produce more.'
    :'Number tokens land wherever they land.';
  if(!options.noAdjacentRed)notes.push('Letting 6s and 8s touch is a house rule.');
  if(options.recommendedTiles&&s.recommendedMainVariable)notes.push('The rulebook leaves this mainland open, so it uses the extension’s beginner layout.');
  if(options.recommendedHarbors&&s.harborNote)notes.push(s.harborNote);
  $('settings-note').hidden=!notes.length;$('settings-note').textContent=notes.join(' ');
}

// ---- Generating
let worker=null,job=0,busyTimer=0;
function generate(state,seeds=[state.seed]) {
  worker?.terminate();
  worker=new Worker(new URL('./worker.js',import.meta.url),{type:'module'});
  const id=++job;
  clearTimeout(busyTimer);busyTimer=setTimeout(()=>$('board').setAttribute('aria-busy','true'),150);
  const done=()=>{clearTimeout(busyTimer);worker?.terminate();worker=null;$('board').setAttribute('aria-busy','false');};
  worker.onmessage=({data})=>{
    if(data.id!==id)return;
    done();
    if(data.error)return problem(data.error);
    const map={state:{...state,seed:data.board.seed},board:data.board};
    trail=[...trail.slice(0,index+1),map].slice(-100);index=trail.length-1;
    show(map,true);
  };
  worker.onerror=()=>{done();problem('The map generator didn’t start. Reload the page to try again.',false);};
  worker.postMessage({id,scenarioId:getScenario(state.family,state.players).id,seeds,options:state.options,players:state.players,version:state.v});
}
function newMap() {
  // Several candidates, so the worker can keep the one with the fairest draft.
  const state=readForm(''),many=state.options.balanceStarts&&!state.options.recommendedTiles;
  generate(state,Array.from({length:many?16:1},()=>randomName()));
}
function problem(message,undo=true) {
  $('problem-text').textContent=message;$('undo').hidden=!undo||!shown;$('problem').hidden=false;
  if(!shown)$('map-name').textContent='No map yet';
  if(small.matches){closeSetup();$('problem').scrollIntoView({block:'center',behavior:'smooth'});}
}
function travel(by) { if(trail[index+by]){index+=by;show(trail[index],true);} }

// ---- Showing a map
function show(map,deal=false) {
  shown=map;highlight=null;
  map.stats??=boardStats(map.board);map.draft??=simulateDraft(map.board);map.spots??=cornerSpots(map.board);
  const {state,board}=map,s=scenarioOf(board);
  $('problem').hidden=true;
  writeForm(state);
  $('map-name').textContent=displayName(board.seed);
  $('map-sub').textContent=`${s.title}, ${playersText(state.players)}, ${s.points}\u00a0points to win`;
  document.title=`${displayName(board.seed)} · Fair Shores`;
  drawBoard(deal);drawReport();drawNotes();
  $('prev').disabled=index<=0;$('next').disabled=index>=trail.length-1;
  for(const id of ['save','share','export','build'])$(id).disabled=false;
  updateSaved();
  store.set('fair-shores-v1',state);
  history.replaceState(null,'',`#${encodeState(state)}`);
}
const viewed = () => rotateBoard(shown.board,rotation);
function drawBoard(deal=false) {
  hideInspector();
  const box=$('board');
  box.innerHTML=renderBoard(viewed(),scenarioOf(shown.board));
  box.classList.remove('deal');
  if(deal){void box.offsetWidth;box.classList.add('deal');clearTimeout(box.timer);box.timer=setTimeout(()=>box.classList.remove('deal'),1100);}
  drawPicks();applyHighlight();
}
function drawPicks() {
  const overlay=$('board').querySelector('.overlay');
  if(overlay)overlay.innerHTML=(showDraft&&!step?renderDraft(shown.draft,p=>rotatePoint(p,rotation)):'')+'<g class="mark"></g>';
}
function applyHighlight() {
  for(const el of document.querySelectorAll('#board .hex, #board .harbor'))el.classList.toggle('muted',!!highlight&&el.dataset.resource!==highlight);
  for(const el of document.querySelectorAll('#chart button'))el.setAttribute('aria-pressed',String(el.dataset.resource===highlight));
}
function turnBoard() { if(shown){rotation=(rotation+1)%6;drawBoard();} }
// On a phone the report sits below the map; bring the map back when a control
// down there changes it.
function revealBoard() {
  if(!small.matches)return;
  const box=$('board').getBoundingClientRect(),visible=Math.min(box.bottom,innerHeight-70)-Math.max(box.top,0);
  if(visible<box.height*.55)$('stage').scrollIntoView({block:'start',behavior:'smooth'});
}

// ---- Fairness report
function drawReport() {
  const {stats,draft,board,state}=shown,{rows}=stats,{options}=board,max=Math.max(...rows.map(r=>r.total),stats.goldPips),low=Math.min(...rows.map(r=>r.total)),high=Math.max(...rows.map(r=>r.total));
  const named=n=>list(rows.filter(r=>r.total===n).map(r=>LABELS[r.resource].toLowerCase())),sentence=t=>t[0].toUpperCase()+t.slice(1);
  const averages=rows.map(r=>r.average);
  $('resources-verdict').textContent=options.balance==='perTile'&&!options.recommendedTiles
    ?`Tiles average ${Math.min(...averages).toFixed(1)} to ${Math.max(...averages).toFixed(1)} pips each, whatever they produce.`
    :low===high?`Every resource gets exactly ${low} pips.`
    :stats.spread<=2?`Every resource gets ${low}${stats.spread===1?' or ':'–'}${high} pips.`
    :`${sentence(named(high))} ${rows.filter(r=>r.total===high).length>1?'lead':'leads'} with ${high} pips. ${sentence(named(low))} ${rows.filter(r=>r.total===low).length>1?'are':'is'} scarcest with ${low}.`;
  const bars=[...rows,...(stats.goldPips?[{resource:'gold',total:stats.goldPips,count:board.tiles.filter(t=>t.resource==='gold').length}]:[])];
  $('chart').innerHTML=bars.map(r=>`<button type="button" data-resource="${r.resource}" aria-pressed="false" aria-label="${LABELS[r.resource]}: ${plural(r.total,'pip')} on ${plural(r.count,'tile')}. Show on the map"><span class="bar" style="height:${Math.round(8+66*r.total/max)}px;background:${r.resource==='gold'?'#e79f12':COLORS[r.resource]}"><b>${r.total}</b></span>${resourceIcon(r.resource)}<span>${LABELS[r.resource]}</span><small>${plural(r.count,'tile')}</small></button>`).join('');
  $('chart-note').textContent=`Pips are the dots under each number. One pip is one roll in 36.${stats.goldPips?' Gold can become any resource, so it’s counted on its own.':''}${stats.spread>2&&options.balance==='total'&&!options.variance&&!options.recommendedTiles&&state.v>2&&['shores','desert'].includes(state.family)?' The starting island is evened out first, which can leave the whole map a little uneven.':''}`;

  $('draft-verdict').textContent=draft.spread===0?`Every seat starts with ${draft.seats[0].pips} pips.`:`Every seat starts within ${plural(draft.spread,'pip')} of the others.`;
  $('seats').innerHTML=draft.seats.map((seat,i)=>{
    const lacks=RESOURCES.filter(r=>!seat.resources[r]);
    return `<li>${seatIcon(i)}<span>Seat ${seat.seat}</span><span class="covers" role="img" aria-label="${lacks.length?`Missing ${list(lacks.map(r=>LABELS[r].toLowerCase()))}`:'All five resources'}">${RESOURCES.map(r=>resourceIcon(r).replace('class="',`class="${lacks.includes(r)?'lacks ':''}`)).join('')}</span><b aria-label="${seat.pips} pips">${seat.pips}</b></li>`;
  }).join('');
  const {nearBest,best,threshold}=stats.starts,enough=nearBest>=stats.starts.players;
  $('draft-note').textContent=`If each seat takes the strongest open corner, preferring resources it lacks. ${enough?`There’s room for ${nearBest} settlements on corners worth ${threshold}${best>threshold?`–${best}`:''} pips.`:`Only ${plural(nearBest,'settlement')} fit on the best corners (${threshold}${best>threshold?`–${best}`:''} pips), so going early helps${state.options.balanceStarts?'':'. Fair starting spots is off'}.`}`;
  $('show-draft').checked=showDraft;
}

// ---- Setup notes and building mode
function rulesFor(board) {
  const s=scenarioOf(board),six=s.players===6;
  const boxes=s.family==='base'?(six?['the base game','its 5–6 player extension']:['the base game']):(six?['the base game','Seafarers','both 5–6 player extensions']:['the base game','Seafarers']);
  const start={
    base:'Put the robber on the desert.',
    islands:`Start on any one or two islands. The robber starts on ${six?'either 12':'the 12'}.`,
    shores:`Place your first settlements on the starting island. The robber starts on ${s.players===3?'the tile with the 12':'the desert'}.`,
    desert:'Place your first settlements on the larger side of the desert. The robber starts on the marked desert.',
  }[s.family];
  const score={base:'First to 10 points on their turn wins.',islands:'Your first settlement on each new island earns 2 extra points.'}[s.family]??'Your first settlement in each outer area earns 2 extra points.';
  return {s,boxes,start,score,pirate:board.pieces.pirate?.location};
}
function drawNotes() {
  const {board}=shown,{s,boxes,start,score}=rulesFor(board);
  $('notes').innerHTML=`<p>You’ll need ${list(boxes)}. ${start} ${score}</p><p><a href="${s.source}#page=${s.page}" target="_blank" rel="noreferrer">Setup in the official rulebook, page ${s.page}</a></p><button class="tool" type="button" id="notes-build"><svg aria-hidden="true"><use href="#i-build"/></svg><span>Build it step by step</span></button>`;
  $('notes-build').onclick=()=>enterBuild();
}
function buildSteps() {
  const {board}=shown,{s,start,score,pirate}=rulesFor(board),sea=s.family!=='base';
  const terrain=tally(board.tiles.map(t=>t.resource)),numbers=tally(board.tiles.filter(t=>t.number).map(t=>t.number)),harbors=tally(board.harbors.map(h=>h.resource));
  const item=(icon,n,label)=>`<li aria-label="${n} ${label}">${icon}<span aria-hidden="true">× ${n}</span></li>`;
  const order=r=>['lumber','brick','wool','grain','ore','desert','gold','sea','any'].indexOf(r),byOrder=o=>Object.entries(o).sort((a,b)=>order(a[0])-order(b[0]));
  const seaIcon='<svg class="resource-icon" viewBox="-26 -23 52 46" aria-hidden="true"><path d="M-25 0-12.5-21.7h25L25 0 12.5 21.7h-25z" fill="#2b8290"/></svg>';
  return [
    {title:'Lay the tiles',text:sea?`Put the sea frame together first, then fill it.${s.family==='islands'?'':s.family==='desert'?' An orange outline marks land past the desert or across the water.':' An orange outline marks the outer islands.'}`:'Put the frame together, then fill it with these tiles.',
      list:byOrder(terrain).map(([r,n])=>item(r==='sea'?seaIcon:resourceIcon(r),n,`${LABELS[r]} tiles`)).join('')},
    {title:'Add the numbers',text:'Place each token as shown. You can ignore their letters.',
      list:Object.entries(numbers).map(([n,c])=>item(`<span class="chip${isRed(+n)?' red':''}">${n}</span>`,c,`tokens numbered ${n}`)).join('')},
    {title:'Set the harbors',text:'Each pier points to a corner that can use the harbor.',
      list:byOrder(harbors).map(([r,n])=>item(r==='any'?'<span class="chip port">3:1</span>':resourceIcon(r),n,r==='any'?'3 to 1 harbors':`2 to 1 ${LABELS[r]} harbors`)).join('')},
    {title:'Ready to play',text:`${start}${pirate?` The pirate ship starts ${pirate==='frame'?'on the sea frame, where the dashed circle is':'on the marked sea tile'}.`:''} ${score}`,list:''},
  ];
}
async function enterBuild() {
  closeSetup();step=1;
  document.body.classList.add('building');
  for(const el of [document.querySelector('.top'),$('setup'),$('report')])el.inert=true;
  $('build-panel').hidden=false;highlight=null;
  drawStep();drawPicks();applyHighlight();hideInspector();
  // Keep the phone awake while hands are busy with cardboard.
  try{wakeLock=await navigator.wakeLock?.request('screen');}catch{/* Not available; the map still works. */}
  if(!step)releaseWake();
}
function releaseWake(){wakeLock?.release().catch(()=>{});wakeLock=null;}
function exitBuild() {
  step=0;delete $('stage').dataset.step;
  document.body.classList.remove('building');
  for(const el of [document.querySelector('.top'),$('setup'),$('report')])el.inert=false;
  $('build-panel').hidden=true;releaseWake();drawPicks();$('build').focus({preventScroll:true});scrollTo(0,0);
}
function drawStep() {
  const steps=buildSteps(),now=steps[step-1];
  $('stage').dataset.step=step;
  $('build-count').textContent=`Step ${step} of ${steps.length}`;$('build-title').textContent=now.title;$('build-text').textContent=now.text;
  $('build-list').innerHTML=now.list;$('build-list').hidden=!now.list;
  $('build-back').disabled=step===1;$('build-next').textContent=step===steps.length?'Done':'Next';
  $('build-title').focus({preventScroll:true});
}

// ---- Inspecting a corner or a tile
const markAt = (p,tiles) => tiles.map(t=>`<polygon points="${corners(t,1).map(c=>`${(c.x*SCALE).toFixed(1)},${(c.y*SCALE).toFixed(1)}`).join(' ')}" fill="none" stroke="#fff" stroke-width="3.5" stroke-linejoin="round"/>`).join('')+(p?`<circle cx="${p.x}" cy="${p.y}" r="9" fill="#fff" stroke="#12292c" stroke-width="3"/>`:'');
function inspect(event) {
  const svg=$('board').querySelector('svg');
  if(!svg||step)return;
  const at=new DOMPoint(event.clientX,event.clientY).matrixTransform(svg.getScreenCTM().inverse());
  const near=(list,limit)=>list.map(o=>({...o,d:Math.hypot(o.px-at.x,o.py-at.y)})).filter(o=>o.d<limit).sort((a,b)=>a.d-b.d)[0];
  // Fingers get a wider target than a mouse pointer.
  const spot=near(shown.spots.map(s=>{const p=rotatePoint(s,rotation);return {s,px:p.x*SCALE,py:p.y*SCALE};}),event.pointerType==='mouse'?15:19);
  const turned=viewed().tiles,tile=spot?null:near(turned.map((t,i)=>{const c=center(t,SCALE);return {t,i,px:c.x,py:c.y};}).filter(o=>o.t.resource!=='sea'),SCALE*.88);
  const id=spot?`s${spot.px},${spot.py}`:tile?`t${tile.i}`:'';
  if(!id)return hideInspector();
  if(id===$('inspector').dataset.id){if(event.type==='click'&&event.pointerType!=='mouse')hideInspector();return;}
  let html,point,marks;
  if(spot) {
    const {s}=spot,shares=Object.entries(s.resources);
    point={x:spot.px,y:spot.py};marks=markAt(point,turned.filter((t,i)=>s.tiles.some(o=>o===shown.board.tiles[i])));
    html=`<b>${plural(s.pips,'pip')} on this corner</b><ul>${shares.map(([r,n])=>`<li>${resourceIcon(r)}<span>${LABELS[r]} ${n}</span></li>`).join('')}</ul><p>Pays on ${Math.round(s.chance*36)} of 36 rolls.${s.harbor?` Has a ${s.harbor==='any'?'3:1 harbor':`2:1 ${LABELS[s.harbor].toLowerCase()} harbor`}.`:''}${s.start?'':' You can’t start here.'}</p>`;
  } else {
    const {t}=tile,n=t.number;
    point={x:tile.px,y:tile.py-SCALE*.7};marks=markAt(null,[t]);
    html=`<b>${LABELS[t.resource]}${n?` ${n}`:''}</b><p>${n?`${plural(pips(n),'pip')}: rolled ${pips(n)} times in 36.`:'Produces nothing.'}${t.group==='foreign'?' Nobody starts here.':''}</p>`;
  }
  $('board').querySelector('.mark').innerHTML=marks;
  const card=$('inspector');card.innerHTML=html;card.dataset.id=id;card.hidden=false;
  // Above the point when it fits, otherwise below, always inside the stage.
  const p=new DOMPoint(point.x,point.y).matrixTransform(svg.getScreenCTM()),stage=$('stage').getBoundingClientRect(),w=card.offsetWidth,h=card.offsetHeight;
  const left=Math.max(8,Math.min(stage.width-w-8,p.x-stage.left-w/2)),above=p.y-stage.top-h-18;
  card.style.transform=`translate(${Math.round(left)}px,${Math.round(above+stage.top>4&&above>4?above:p.y-stage.top+18)}px)`;
}
function hideInspector() {
  const card=$('inspector');card.hidden=true;card.dataset.id='';
  const mark=$('board').querySelector('.mark');if(mark)mark.innerHTML='';
}

// ---- Saved maps
const savedMaps = () => store.get('fair-shores-saved',[]).filter(m=>m&&typeof m.link==='string'&&decodeState(m.link));
const TILE_CODES={lumber:'L',brick:'B',wool:'W',grain:'G',ore:'O',gold:'A',desert:'D',sea:'S'},TILE_NAMES=Object.fromEntries(Object.entries(TILE_CODES).map(([k,v])=>[v,k]));
function updateSaved() {
  const maps=savedMaps(),on=!!shown&&maps.some(m=>m.link===encodeState(shown.state));
  $('save').setAttribute('aria-pressed',String(on));$('save').querySelector('span').textContent=on?'Saved':'Save';
  $('saved-count').textContent=maps.length;$('saved-count').hidden=!maps.length;
}
function toggleSave() {
  const link=encodeState(shown.state),maps=savedMaps(),on=maps.some(m=>m.link===link);
  const next=on?maps.filter(m=>m.link!==link):[{link,tiles:shown.board.tiles.map(t=>TILE_CODES[t.resource]).join('')},...maps];
  toast(store.set('fair-shores-saved',next)?(on?'Removed from saved maps':'Saved on this device'):'This browser is blocking storage, so the map wasn’t saved');
  updateSaved();
}
function drawSaved() {
  const maps=savedMaps();
  $('saved-empty').hidden=maps.length>0;
  $('saved-list').innerHTML=maps.map(m=>{
    const state=decodeState(m.link),s=getScenario(state.family,state.players),name=displayName(state.seed);
    const tiles=s.tiles.map((t,i)=>({...t,resource:TILE_NAMES[m.tiles?.[i]]??t.resource}));
    return `<li><a href="#${escape(m.link)}">${renderMini(tiles)}<div><b>${escape(name)}</b><span>${s.title}, ${playersText(state.players)}</span></div></a><button class="quiet" type="button" data-remove="${escape(m.link)}" aria-label="Remove ${escape(name)}">Remove</button></li>`;
  }).join('');
}

// ---- Small interactions
let toastTimer=0;
function toast(text){$('toast').textContent=text;$('toast').classList.add('on');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('on'),2600);}
const behindSheet = () => [document.querySelector('.top'),$('stage'),$('report')];
function openSetup(){
  hideInspector();for(const el of behindSheet())el.inert=true;
  $('setup').classList.add('open');$('scrim').hidden=false;$('open-setup').setAttribute('aria-expanded','true');$('stage').scrollIntoView({block:'start'});$('close-setup').focus({preventScroll:true});}
function closeSetup(){
  if(!$('setup').classList.contains('open'))return;
  for(const el of behindSheet())el.inert=false;
  $('setup').classList.remove('open');$('scrim').hidden=true;$('open-setup').setAttribute('aria-expanded','false');$('open-setup').focus({preventScroll:true});
}
function toggleMenu(open=$('export-menu').hidden){
  $('export-menu').hidden=!open;$('export').setAttribute('aria-expanded',String(open));
  if(open)$('export-menu').querySelector('button:not([hidden])').focus({preventScroll:true});
}
const fileName = () => `fair-shores-${shown.board.scenarioId}-${shown.board.seed.replace(/[^a-z0-9_-]/gi,'_')}`;
function exportSvg() {
  const s=scenarioOf(shown.board),box=document.createElement('div');
  box.innerHTML=renderBoard(viewed(),s,{caption:`${displayName(shown.board.seed)} · ${s.title}, ${playersText(shown.state.players)}`});
  if(showDraft)box.querySelector('.overlay').innerHTML=renderDraft(shown.draft,p=>rotatePoint(p,rotation));
  return box.firstElementChild;
}
async function share() {
  const url=`${location.origin}${location.pathname}#${encodeState(shown.state)}`,title=`${displayName(shown.board.seed)} · Fair Shores`;
  // Phones and tablets have a share sheet people know; elsewhere, copy.
  if(navigator.share&&matchMedia('(pointer: coarse)').matches){
    try{await navigator.share({title,url});return;}catch(error){if(error.name==='AbortError')return;}
  }
  try{await navigator.clipboard.writeText(url);toast('Link copied');}
  catch{toast('Copy the link from your address bar');}
}

// ---- Events
$('form').addEventListener('change',e=>{
  if(e.target.name==='players'){const f=document.querySelector('[name=family]:checked').value;drawFamilies(Number(e.target.value),f);}
  explainSettings();generate(readForm(shown?.state.seed||randomName()));
});
$('form').addEventListener('submit',e=>e.preventDefault());
$('variance').addEventListener('input',()=>{$('variance-value').textContent=varianceText(Number($('variance').value));});
$('seed-form').addEventListener('submit',e=>{
  e.preventDefault();const seed=canonicalSeed($('seed').value);
  if(!seed)return $('seed').focus();
  $('seed').blur();closeSetup();generate(readForm(seed));
});
$('reset').onclick=()=>{writeForm({...readForm(shown?.state.seed??''),options:DEFAULTS});generate(readForm(shown?.state.seed||randomName()));};
$('undo').onclick=()=>{$('problem').hidden=true;writeForm(shown.state);};
$('new-map').onclick=()=>{newMap();revealBoard();};
$('prev').onclick=()=>travel(-1);$('next').onclick=()=>travel(1);
$('turn').onclick=turnBoard;$('build-turn').onclick=turnBoard;
$('build').onclick=enterBuild;$('build-exit').onclick=exitBuild;
$('build-back').onclick=()=>{step--;drawStep();};
$('build-next').onclick=()=>{if(step===4)return exitBuild();step++;drawStep();};
$('save').onclick=toggleSave;$('share').onclick=share;
$('export').onclick=()=>toggleMenu();
$('export-menu').addEventListener('keydown',e=>{
  const items=[...$('export-menu').querySelectorAll('button:not([hidden])')],i=items.indexOf(document.activeElement);
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();items[(i+(e.key==='ArrowDown'?1:-1)+items.length)%items.length].focus();}
});
$('export-menu').onclick=async e=>{
  const kind=e.target.closest('[data-export]')?.dataset.export;if(!kind)return;
  toggleMenu(false);
  if(kind==='print')return print();
  try{
    if(kind==='svg')saveSvg(exportSvg(),fileName());
    else if(kind==='png')await saveImage(exportSvg(),fileName());
    else await shareImage(exportSvg(),fileName(),displayName(shown.board.seed));
  }catch(error){if(error.name!=='AbortError')toast('That didn’t work. Try the SVG instead');}
};
$('open-setup').onclick=openSetup;$('close-setup').onclick=closeSetup;$('scrim').onclick=closeSetup;
small.addEventListener('change',()=>{closeSetup();hideInspector();});
$('chart').onclick=e=>{
  const button=e.target.closest('button');if(!button)return;
  highlight=highlight===button.dataset.resource?null:button.dataset.resource;hideInspector();applyHighlight();if(highlight)revealBoard();
};
$('show-draft').onchange=e=>{showDraft=e.target.checked;store.set('fair-shores-draft',showDraft);hideInspector();drawPicks();if(showDraft)revealBoard();};
$('board').addEventListener('pointermove',e=>{if(e.pointerType==='mouse')inspect(e);});
$('board').addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')hideInspector();});
$('board').addEventListener('click',inspect);
for(const [button,dialog] of [['open-saved','saved'],['open-about','about']])$(button).onclick=()=>{if(dialog==='saved')drawSaved();$(dialog).showModal();};
for(const dialog of document.querySelectorAll('dialog'))dialog.addEventListener('click',e=>{if(e.target===dialog||e.target.closest('[data-close]'))dialog.close();});
$('saved-list').addEventListener('click',e=>{
  const remove=e.target.closest('[data-remove]');
  if(remove){store.set('fair-shores-saved',savedMaps().filter(m=>m.link!==remove.dataset.remove));drawSaved();updateSaved();return;}
  if(e.target.closest('a')){
    e.preventDefault();$('saved').close();
    const state=decodeState(e.target.closest('a').getAttribute('href'));if(state)generate(state);
  }
});
document.addEventListener('click',e=>{if(!$('export-menu').hidden&&!e.target.closest('.tools'))toggleMenu(false);});
document.addEventListener('visibilitychange',async()=>{if(step&&document.visibilityState==='visible')try{wakeLock=await navigator.wakeLock?.request('screen');}catch{/* Same as above. */}});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){
    if(!$('export-menu').hidden){toggleMenu(false);$('export').focus();}
    else if(document.querySelector('dialog[open]'))return;
    else if(step)exitBuild();else{closeSetup();hideInspector();}
    return;
  }
  if(e.metaKey||e.ctrlKey||e.altKey||document.querySelector('dialog[open]')||e.target.closest('input, [role=menu]'))return;
  const key=e.key.toLowerCase();
  if(key==='r')turnBoard();
  else if(step)return;
  else if(key==='n')newMap();
  else if(e.key==='ArrowLeft')travel(-1);
  else if(e.key==='ArrowRight')travel(1);
});

// ---- Start
function open() {
  const linked=location.hash?decodeState(location.hash):null;
  if(location.hash&&!linked)toast('That map link is damaged, so here’s a new map');
  if(linked?.seed)return generate(linked);
  // Without a link, pick up where this device left off.
  const last=location.hash?null:store.get('fair-shores-v1',null);
  const state=normalizeState(last?{...last,v:VERSION}:null);
  writeForm(state);
  if(state.seed)generate(state);else newMap();
}
window.addEventListener('hashchange',open);
$('export-menu').querySelector('[data-export=share-image]').hidden=!canShareImage();
open();
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('/sw.js').catch(()=>{/* The site works without it. */});
