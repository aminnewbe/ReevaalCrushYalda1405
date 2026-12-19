/* =========================================================
 کرش یلدا ۱۴۰۵ — روال (Reevaal.ir) | نسخه v0.7.6 (بر پایه‌ی v0.4.2)
 طبق «سند مرجع ویرایش‌های فنی و محصولی v0.4»
 ========================================================= */

const BUILD='v'+CFG.version;
const loadedTiles={};
function tileURL(n){return loadedTiles[n]||(typeof TILE_DATA!=='undefined'?TILE_DATA[n]:'assets/tiles/'+n+'.webp?v=0.7.6')}
function blobURL(data){const [header,encoded]=data.split(',');return URL.createObjectURL(new Blob([Uint8Array.from(atob(encoded),c=>c.charCodeAt(0))],{type:header.slice(5).split(';')[0]}))}
async function loadTile(n){
 const candidates=[tileURL(n)];
 if(typeof TILE_FALLBACK!=='undefined'){candidates.push(TILE_FALLBACK[n]);try{candidates.push(blobURL(TILE_DATA[n]),blobURL(TILE_FALLBACK[n]))}catch(e){console.warn(e)}}
 for(const src of candidates){try{await new Promise((resolve,reject)=>{const im=new Image();const timeout=setTimeout(()=>reject(Error('timeout')),4000);im.onload=()=>{clearTimeout(timeout);if(im.naturalWidth)resolve();else reject(Error('empty image'))};im.onerror=()=>{clearTimeout(timeout);reject(Error('image load'))};im.src=src});loadedTiles[n]=src;return}catch(e){console.warn('Tile retry',n,e.message)}}
 throw Error('Tile unavailable: '+n);
}

const DEBUG = new URLSearchParams(location.search).has('debug');
const SEED = new URLSearchParams(location.search).get('seed');

// RNG بذردار برای تکرارپذیری آزمون‌ها (فقط با ?seed= در محیط تست)
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const RNG = SEED!==null ? mulberry32(parseInt(SEED)||1) : Math.random;

const SLICES=CFG.sliceOrder, NSL=SLICES.length;
const segById=id=>CFG.segs.find(s=>s.id===id);

const S={b:[],score:0,left:CFG.dur,iv:null,play:false,busy:false,sel:null,ts:null,earned:0,rem:0,phone:'',track:'',won:[],rot:0,spinning:false,lastSp:0,lock:0,cells:null};
const $=id=>document.getElementById(id);
const N=CFG.grid, SWIPE=18, sleep=ms=>new Promise(r=>setTimeout(r,ms));
const fa=n=>String(n).replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d]);
const rnd=()=>Math.floor(RNG()*CFG.items.length);
const cellEl=(r,c)=>S.cells[r*N+c];

let toastT;
function toast(t,ms){const m=$('msg');m.textContent=t;m.style.display='block';clearTimeout(toastT);toastT=setTimeout(()=>{m.style.display='none'},ms)}
function shuffleMsg(on){$('smsg').style.display=on?'block':'none'}

function renderLevels(){
 const M=CFG.miles;$('lvl').innerHTML=M.map((m,i)=>'<tr><td>'+(i<M.length-1?fa(m.min)+' تا '+fa(M[i+1].min-1):fa(m.min)+' به بالا')+'</td><td><b>'+fa(m.spins)+' انار</b></td><td>'+m.name+'</td></tr>').join('');
}
renderLevels();
// Hash routes reflect the authorized in-memory stage, never grant access.
const screenRoutes={start:'',game:'game',spin:'wheel',sum:'result'};
let activeRoute='';
function routeURL(route){return location.pathname+location.search+(route?'#'+route:'')}
function setRoute(route,replace=false){
 activeRoute=route;
 if(location.hash===(route?'#'+route:''))return;
 try{history[replace?'replaceState':'pushState'](null,'',routeURL(route))}catch(e){console.warn('Route update unavailable',e)}
}
function show(n){document.querySelectorAll('.screen').forEach(s=>s.classList.remove('on'));$('s-'+n).classList.add('on');setRoute(screenRoutes[n]);persist()}
function modal(n,on){$(n).classList.toggle('on',on);if(on&&n==='m-up')setRoute('score');if(on&&n==='m-otp')setRoute('register');persist()}
function reconcileRoute(){
 const requested=location.hash.slice(1);
 if(requested===activeRoute)return;
 // Only registration can safely return to the completed score screen.
 if(activeRoute==='register'&&requested==='score'&&!S.play&&!S.spinning){modal('m-otp',false);$('m-up').classList.add('on');setRoute('score',true);return}
 // Do not restart a timer, replay a spin or unlock a stage via URL/history.
 setRoute(activeRoute,true);
}
window.addEventListener('popstate',reconcileRoute);
window.addEventListener('hashchange',reconcileRoute);
setRoute('',true);
function spinsFor(sc){let s=0;CFG.miles.forEach(m=>{if(sc>=m.min)s=m.spins});return s}

function hud(){
 const m=String(Math.floor(S.left/60)).padStart(2,'0'),s=String(S.left%60).padStart(2,'0');
 $('tm').textContent=fa(m)+':'+fa(s);$('tm').classList.toggle('u',S.left<=CFG.urgency&&S.play);$('tm').classList.toggle('urgent5',S.left<=5&&S.play);$('time-label').textContent='زمان باقی‌مانده';
 $('sc').textContent=fa(S.score);S.earned=S.play&&S.score===0?0:spinsFor(S.score);$('sp').textContent=fa(S.earned)+' انار';$('tokens').innerHTML=Array.from({length:3},(_,i)=>'<img class="'+(i<S.earned?'earned':'locked')+'" src="'+tileURL('token')+'" alt="">').join('');
 if(S.play&&S.earned>S.lastSp){const top=CFG.miles[CFG.miles.length-1].spins;toast(S.lastSp===0&&S.earned===1?'اولین انار رو گرفتی! بازی رو کامل کن تا ثبت بشه':S.earned>=top?'فوق‌العاده! '+fa(top)+' انار گرفتی 🎉':'عالی! +۱ انار گرفتی 🎯',1500)}
 S.lastSp=S.earned;
 let pct,hint;const M=CFG.miles,idx=M.reduce((a,m,i)=>S.score>=m.min?i:a,0);
 if(S.play&&S.score===0){pct=0;hint='بازی کن و اولین انارت رو بگیر!'}
 else if(idx<M.length-1){const lo=M[idx].min,hi=M[idx+1].min;pct=Math.round((S.score-lo)/(hi-lo)*100);hint='تا انار '+['اول','دوم','سوم'][idx]+': '+fa(hi-S.score)+' امتیاز مانده'}
 else{pct=100;hint='فوق‌العاده! '+fa(M[idx].spins)+' انار گرفتی 🎉'}
 $('ph').textContent=hint;$('pp').textContent=fa(pct)+'٪';$('pb').style.width=pct+'%';
}

// ---------- بورد و رندر تفاضلی (بدون بازسازی innerHTML) ----------
function ensureBoard(){
 if(S.cells)return;
 const el=$('board');S.cells=[];
 for(let r=0;r<N;r++)for(let c=0;c<N;c++){
  const t=document.createElement('div');t.dataset.r=r;t.dataset.c=c;t.tabIndex=0;t.setAttribute('role','button');t.addEventListener('keydown',e=>{const d={ArrowUp:[-1,0],ArrowDown:[1,0],ArrowLeft:[0,-1],ArrowRight:[0,1]}[e.key];if(d){e.preventDefault();(r+d[0]>=0&&r+d[0]<N&&c+d[1]>=0&&c+d[1]<N)&&S.cells[(r+d[0])*N+c+d[1]]?.focus()}else if(e.key==='Enter'||e.key===' '){e.preventDefault();if(S.play&&!S.busy)tap(r,c)}});
  bindCell(t,r,c);el.appendChild(t);S.cells.push(t);
 }
}
function render(){ const drops=[]; // به‌روزرسانی تفاضلی: فقط متن و کلاس‌های تغییریافته
 for(let r=0;r<N;r++)for(let c=0;c<N;c++){
  const x=S.b[r][c],t=cellEl(r,c);
  const cl='t t'+x.type+(x.sp==='bomb'?' bomb':'')+(x.sp==='rb'?' rb':'')+(S.sel&&S.sel.r===r&&S.sel.c===c?' sel':'');
  if(t.className!==cl)t.className=cl;
  const tx=x.sp==='bomb'?'bomb':x.sp==='rb'?'hafez':CFG.items[x.type];
  t.setAttribute('aria-label',tx+' '+fa(r+1)+'، '+fa(c+1));if(t.dataset.tile!==tx){t.dataset.tile=tx;const im=document.createElement('img');im.src=tileURL(tx);im.alt='';im.draggable=false;t.replaceChildren(im)}
  // v0.4.1: انیمیشن سقوط هر بار از نو شروع می‌شود (کلاس fall قبلی حذف و دوباره اضافه می‌شود)
  if(x.drop){t.style.setProperty('--dy',x.drop+'');t.classList.remove('fall');drops.push(t);x.drop=0}
 }
 for(const t of drops){t._fall?.cancel();if(!matchMedia('(prefers-reduced-motion: reduce)').matches)t._fall=t.animate([{transform:'translateY(calc('+t.style.getPropertyValue('--dy')+' * -1 * (100% + 5px)))'},{transform:'none'}],{duration:CFG.fallMs,easing:'cubic-bezier(.3,.1,.5,1)'})}
}
function clearSelClass(){S.cells&&S.cells.forEach(t=>t.classList.remove('sel'))}

// Drag preview is visual only; board mutations remain serialized in swap().
const perf={frames:[],input:[],long:0,queued:0,rejected:0};
const juicePool=[];
let dragFrame=0, queueTimer=0;
function blocked(){return S.busy||Date.now()<S.lock||Date.now()-(S.lastMove||0)<CFG.minMoveMs}
function busyFeedback(){const el=$('board-status');el.textContent='در حال تکمیل حرکت…';el.hidden=false;clearTimeout(S.feedbackTimer);S.feedbackTimer=setTimeout(()=>{el.hidden=true},700)}
function clearDrag(){cancelAnimationFrame(dragFrame);dragFrame=0;const st=S.ts;if(st){for(const t of [st.tile,st.neighbor])if(t){t.classList.remove('drag-live','drag-pressed');t.style.removeProperty('translate')}}S.ts=null}
function direction(dx,dy){return Math.abs(dx)>Math.abs(dy)?[0,Math.sign(dx)]:[Math.sign(dy),0]}
function previewDrag(st){dragFrame=0;if(S.ts!==st||blocked())return;const [dr,dc]=st.dir||direction(st.dx,st.dy);const r=st.r+dr,c=st.c+dc;const n=r>=0&&c>=0&&r<N&&c<N?cellEl(r,c):null;if(st.neighbor&&st.neighbor!==n){st.neighbor.classList.remove('drag-live');st.neighbor.style.removeProperty('translate')}st.neighbor=n;const d=Math.min(st.step,Math.max(0,dc?st.dx*dc:st.dy*dr))*(n?1:.15);st.tile.classList.add('drag-live');st.tile.style.translate=`${dc*d}px ${dr*d}px`;if(n){n.classList.add('drag-live');n.style.translate=`${-dc*d}px ${-dr*d}px`}}
function requestMove(a,b){if(!S.play||Date.now()>=S.endAt)return;if(blocked()){busyFeedback();if(CFG.queueMove&&!S.pending){S.pending={a,b,A:S.b[a.r]?.[a.c],B:S.b[b.r]?.[b.c]};perf.queued++;drainMove()}else perf.rejected++;return}swap(a,b)}
function drainMove(){clearTimeout(queueTimer);if(!S.pending)return;if(!S.play||Date.now()>=S.endAt){S.pending=null;return}if(S.busy)return;const wait=Math.max(S.lock-Date.now(),CFG.minMoveMs-(Date.now()-(S.lastMove||0)),0);if(wait){queueTimer=setTimeout(drainMove,wait+1);return}const {a,b,A,B}=S.pending;S.pending=null;if(A&&B&&S.b[a.r][a.c]===A&&S.b[b.r][b.c]===B){swap(a,b)}else{perf.rejected++;toast('جدول تغییر کرد؛ دوباره حرکت کن',900)}}
function bindCell(t,r,c){
 t.addEventListener('pointerdown',e=>{if(!S.play||S.ts||e.button!==0)return;resetHintIdle();const busy=blocked();if(busy)busyFeedback();S.ts={x:e.clientX,y:e.clientY,r,c,pid:e.pointerId,tile:t,step:t.offsetWidth+CFG.dragGap,A:S.b[r]?.[c],dx:0,dy:0,dir:null,busy};if(!busy)t.classList.add('drag-pressed');try{t.setPointerCapture(e.pointerId)}catch(err){} });
 t.addEventListener('pointermove',e=>{const st=S.ts;if(!st||e.pointerId!==st.pid)return;st.dx=e.clientX-st.x;st.dy=e.clientY-st.y;const d=Math.max(Math.abs(st.dx),Math.abs(st.dy));if(d>=SWIPE&&!st.dir)st.dir=direction(st.dx,st.dy);if(d>=CFG.dragStart&&!st.busy&&!dragFrame)dragFrame=requestAnimationFrame(()=>previewDrag(st));});
 t.addEventListener('pointerup',e=>{const st=S.ts;if(!st||e.pointerId!==st.pid)return;const dx=e.clientX-st.x,dy=e.clientY-st.y;const d=Math.max(Math.abs(dx),Math.abs(dy));const dir=st.dir||(d>=SWIPE?direction(dx,dy):null);clearDrag();if(!S.play)return;if(dir){const [dr,dc]=dir,tr=r+dr,tc=c+dc;if(tr>=0&&tc>=0&&tr<N&&tc<N&&S.b[r][c]===st.A){clearSelClass();S.sel=null;requestMove({r,c},{r:tr,c:tc})}}else if(d<CFG.dragStart&&!blocked())tap(r,c);else if(blocked())busyFeedback();});
 for(const event of ['pointercancel','lostpointercapture'])t.addEventListener(event,e=>{if(S.ts?.pid===e.pointerId)clearDrag()});
}
window.addEventListener('blur',clearDrag);

function tap(r,c){
 if(!S.play||blocked())return; // v0.4.1: اگر زمان وسط لمس تمام شد، حرکت جدید ثبت نشود
 if(!S.sel){S.sel={r,c};cellEl(r,c).classList.add('sel');return}
 const p=S.sel;
 if(p.r===r&&p.c===c){S.sel=null;cellEl(r,c).classList.remove('sel');return}
 if(Math.abs(p.r-r)+Math.abs(p.c-c)===1){
  S.sel=null;cellEl(p.r,p.c).classList.remove('sel');requestMove(p,{r,c});
 }else{
  cellEl(p.r,p.c).classList.remove('sel');S.sel={r,c};cellEl(r,c).classList.add('sel');
 }
}

// ---------- منطق تطبیق و ویژه‌ها ----------
function matchesAt(){
 const g=[];
 for(let r=0;r<N;r++){let c=0;while(c<N){const hc=S.b[r][c],t=hc&&!hc.sp?hc.type:null;let l=1;while(c+l<N&&S.b[r][c+l]&&!S.b[r][c+l].sp&&S.b[r][c+l].type===t)l++;
  if(l>=3&&t!==null){const cells=[];for(let k=0;k<l;k++)cells.push({r,c:c+k});g.push({cells,len:l,type:t,o:'H'})}c+=l}}
 for(let c=0;c<N;c++){let r=0;while(r<N){const hc=S.b[r][c],t=hc&&!hc.sp?hc.type:null;let l=1;while(r+l<N&&S.b[r+l][c]&&!S.b[r+l][c].sp&&S.b[r+l][c].type===t)l++;
  if(l>=3&&t!==null){const cells=[];for(let k=0;k<l;k++)cells.push({r:r+k,c});g.push({cells,len:l,type:t,o:'V'})}r+=l}}
 return g;
}
function swapC(a,b){const t=S.b[a.r][a.c];S.b[a.r][a.c]=S.b[b.r][b.c];S.b[b.r][b.c]=t}
function countMoves(limit=Infinity){
 let count=0;
 for(let r=0;r<N;r++)for(let c=0;c<N;c++)for(const [dr,dc] of [[0,1],[1,0]]){
  const r2=r+dr,c2=c+dc;if(r2>=N||c2>=N)continue;
  const a={r,c},b={r:r2,c:c2};let ok=!!(S.b[r][c].sp||S.b[r2][c2].sp);
  if(!ok){swapC(a,b);ok=matchesAt().length>0;swapC(a,b)}
  if(ok&&++count>=limit)return count;
 }return count;
}
function findHintMove(){
 for(let r=0;r<N;r++)for(let c=0;c<N;c++)for(const [dr,dc] of [[0,1],[1,0]]){
  const a={r,c},b={r:r+dr,c:c+dc};if(b.r>=N||b.c>=N)continue;
  if(S.b[r][c].sp||S.b[b.r][b.c].sp)return {a,b};
  swapC(a,b);let valid;try{valid=matchesAt().length>0}finally{swapC(a,b)}
  if(valid)return {a,b};
 }return null;
}
function clearHint(){if(S.hintGhost)S.hintGhost.remove();S.hintGhost=null;S.cells?.forEach(t=>t.classList.remove('hint-cell','hint-source','hint-target'));}
function resetHintIdle(){clearHint();S.hintAt=Date.now();}
function hintTick(now=Date.now()){
 if(!S.play||S.busy||S.ts||document.hidden||now>=S.endAt||!CFG.hint.enabled){resetHintIdle();return;}
 if(S.hintGhost||S.hintCount>=Math.min(2,CFG.hint.max)||now-S.hintAt<CFG.hint.delayMs)return;
 const move=findHintMove();if(!move)return;
 const a=cellEl(move.a.r,move.a.c),b=cellEl(move.b.r,move.b.c),board=$('board');
 const ar=a.getBoundingClientRect(),br=b.getBoundingClientRect(),base=board.getBoundingClientRect();
 const ghost=a.querySelector('img').cloneNode();ghost.className='hint-ghost';ghost.setAttribute('aria-hidden','true');
 ghost.style.left=(ar.left+ar.width/2-base.left)+'px';ghost.style.top=(ar.top+ar.height/2-base.top)+'px';ghost.style.width=ar.width*.82+'px';ghost.style.height=ar.height*.82+'px';
 const dx=br.left+br.width/2-ar.left-ar.width/2,dy=br.top+br.height/2-ar.top-ar.height/2;
 ghost.style.setProperty('--hint-dx',dx*CFG.hint.motion/100+'px');ghost.style.setProperty('--hint-dy',dy*CFG.hint.motion/100+'px');
 a.classList.add('hint-cell','hint-source');b.classList.add('hint-cell','hint-target');board.appendChild(ghost);S.hintGhost=ghost;S.hintCount++;
}
function hasMoves(){return countMoves(1)>0}
function stabilize(){
 if(!matchesAt().length&&hasMoves())return;
 const specials=S.b.flat().filter(x=>x&&x.sp);
 // Rebuild normal tiles, preserve every special. A deterministic pattern is the bounded fallback.
 initBoard();
 specials.forEach((x,i)=>{S.b[Math.floor(i/N)][i%N]=x});
 // If special insertion creates matches, remove them by changing ordinary cells only.
 // Dense special boards can be made match-free by treating specials as independent types.
 if(matchesAt().length||!hasMoves()){
  for(let r=0;r<N;r++)for(let c=0;c<N;c++)if(!S.b[r][c].sp)S.b[r][c]={type:(r+2*c)%CFG.items.length,sp:null};
  if(!hasMoves()) { // no specials implies a fresh board is safe
   initBoard();
  }
 }
 if(matchesAt().length||!hasMoves())throw Error('board invariant');
}
function initBoard(){
 let attempts=0; do{
  S.b=Array.from({length:N},()=>Array.from({length:N},()=>({type:rnd(),sp:null})));
  for(let r=0;r<N;r++)for(let c=0;c<N;c++){
   while((c>=2&&S.b[r][c].type===S.b[r][c-1].type&&S.b[r][c].type===S.b[r][c-2].type)||(r>=2&&S.b[r][c].type===S.b[r-1][c].type&&S.b[r][c].type===S.b[r-2][c].type))S.b[r][c].type=rnd();
  }
 }while((countMoves(3)<3||matchesAt().length)&&++attempts<100);
 if(countMoves(3)<3||matchesAt().length){S.b=Array.from({length:N},(_,r)=>Array.from({length:N},(_,c)=>({type:(r+2*c)%6,sp:null})));for(let r of [0,2,4]){S.b[r][0].type=0;S.b[r][1].type=1;S.b[r][2].type=0;S.b[r+1][1].type=0;} if(matchesAt().length||countMoves(3)<3)throw Error("initial board invariant");}
}
function gravity(){
 for(let c=0;c<N;c++){let w=N-1;
  for(let r=N-1;r>=0;r--){if(S.b[r][c]!==null){const x=S.b[r][c];S.b[w][c]=x;if(w!==r){S.b[r][c]=null;x.drop=w-r}w--}}
  while(w>=0){S.b[w][c]={type:rnd(),sp:null,drop:w+1};w--}}
}
function expand(set){
 const q=[...set];const seen=new Set(set);
 while(q.length){const k=q.pop();const [r,c]=k.split(',').map(Number);const x=S.b[r][c];
  if(x&&x.sp==='bomb'){
   const add=[];
   if(x.dir==='V'){for(let i=0;i<N;i++)add.push(i+','+c)}
   else{for(let i=0;i<N;i++)add.push(r+','+i)}
   add.forEach(a=>{if(!seen.has(a)){seen.add(a);set.add(a);q.push(a)}});
  }}
 return set;
}
let yaldaMouse=null;
document.addEventListener('pointermove',e=>{yaldaMouse=e.pointerType==='mouse'&&e.target.closest?.('#board')?{x:e.clientX,y:e.clientY}:null},{passive:true});
function cursorSeeds(){
 if(!yaldaMouse||!matchMedia('(hover:hover) and (pointer:fine)').matches||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 for(let i=0;i<4;i++){const e=document.createElement('i');e.className='cursor-seed';e.setAttribute('aria-hidden','true');e.style.left=yaldaMouse.x+'px';e.style.top=yaldaMouse.y+'px';e.style.setProperty('--dx',Math.cos(i*Math.PI/2)*18+'px');e.style.setProperty('--dy',Math.sin(i*Math.PI/2)*18+'px');document.body.appendChild(e);setTimeout(()=>e.remove(),500)}
}
function floatScore(r,c,p){
 cursorSeeds();
 const e=document.createElement('div');e.className='fs';e.textContent='+'+fa(p);
 e.style.left=((c+.5)/N*100)+'%';e.style.top=((r+.5)/N*100)+'%';$('fl').appendChild(e);setTimeout(()=>e.remove(),760);
}
async function clearCells(set,pts,at){
 S.score+=pts;if(at)floatScore(at.r,at.c,pts);hud();
 set.forEach(k=>{const [r,c]=k.split(',').map(Number);const e=cellEl(r,c);if(e)e.classList.add('m')});if(at&&!matchMedia('(prefers-reduced-motion: reduce)').matches){for(let i=0;i<Math.min(8,CFG.juice,Math.max(0,8-$('fl').querySelectorAll('.juice').length));i++){const p=juicePool.pop()||document.createElement('i');p.className='juice';p.style.left=((at.c+.5)/N*100)+'%';p.style.top=((at.r+.5)/N*100)+'%';const a=Math.random()*Math.PI*2,r=25+Math.random()*65;p.style.setProperty('--dx',Math.cos(a)*r+'px');p.style.setProperty('--dy',Math.sin(a)*r+'px');p.style.background=['#FF6600','#D4AF37','#9E1B32','#588157','#6366F1'][i%5];$('fl').append(p);setTimeout(()=>{p.remove();if(juicePool.length<8)juicePool.push(p)},650)}}
 await sleep(CFG.clearMs);
 set.forEach(k=>{const [r,c]=k.split(',').map(Number);S.b[r][c]=null});
}
async function processMatches(groups,wave,swapped){
 // سقف منطقی ضریب موج (حداکثر ×۴) و هم‌راستاسازی پاداش بمب زنجیره‌ای با ضریب
 const mult=Math.min(wave,CFG.scoring.maxCombo);
 const clear=new Set(),spawn=[];let pts=0;const usedSpawn=new Set();
 const par=groups.map((_,i)=>i),find=i=>par[i]===i?i:(par[i]=find(par[i]));
 for(let i=0;i<groups.length;i++)for(let j=i+1;j<groups.length;j++){
  if(groups[i].type!==groups[j].type)continue;
  if(groups[j].cells.some(b=>groups[i].cells.some(a=>a.r===b.r&&a.c===b.c)))par[find(j)]=find(i);
 }
 const mg={};
 groups.forEach((g,i)=>{const k=find(i);const m=mg[k]=mg[k]||{cells:[],type:g.type,o:g.o};
  g.cells.forEach(x=>{if(!m.cells.some(y=>y.r===x.r&&y.c===x.c))m.cells.push(x)})});
 const list=Object.values(mg);
 list.forEach(g=>{
  const len=g.cells.length,rb=len>=5,bomb=len===4;
  pts+=CFG.scoring.match[Math.min(len-3,3)]*mult;
  g.cells.forEach(x=>clear.add(x.r+','+x.c));
  if(rb||bomb){
   let pos=g.cells.find(x=>swapped.some(s=>s.r===x.r&&s.c===x.c)&&!usedSpawn.has(x.r+','+x.c))||g.cells.find(x=>!usedSpawn.has(x.r+','+x.c))||g.cells[Math.floor(len/2)];
   usedSpawn.add(pos.r+','+pos.c);
   spawn.push({r:pos.r,c:pos.c,type:g.type,sp:rb?'rb':'bomb',dir:g.o});
  }
 });
 const before=clear.size;expand(clear);
 pts+=[...clear].filter(k=>{const [r,c]=k.split(",").map(Number);return S.b[r][c].sp==='bomb'}).length*CFG.scoring.bomb*mult;
 await clearCells(clear,pts,list[0].cells[0]);
 spawn.forEach(s=>{S.b[s.r][s.c]={type:s.type,sp:s.sp,dir:s.dir}});
 gravity();render();await sleep(CFG.fallMs);
}
async function cascades(w){
 let m=matchesAt();
 while(m.length&&w<=30){await processMatches(m,w,[]);w++;m=matchesAt()}if(m.length){stabilize();render()}
}
async function rainbowSwap(a,b){
 const A=S.b[a.r][a.c],B=S.b[b.r][b.c];
 const other=A.sp==='rb'?B:A;
 const clear=new Set([a.r+','+a.c,b.r+','+b.c]);
 if(A.sp==='rb'&&B.sp==='rb'){for(let r=0;r<N;r++)for(let c=0;c<N;c++)clear.add(r+','+c)}
 else{
  const turnToBombs=other.sp==='bomb';
  for(let r=0;r<N;r++)for(let c=0;c<N;c++)if(S.b[r][c].type===other.type)clear.add(r+','+c);
  if(turnToBombs){
   [...clear].forEach(k=>{const [r,c]=k.split(',').map(Number);if(S.b[r][c].type===other.type&&S.b[r][c].sp!=='rb'){S.b[r][c].sp='bomb';S.b[r][c].dir=(r+c)%2?'H':'V'}});
   expand(clear);
  }
 }
 await clearCells(clear,CFG.scoring.rainbow,b);
 gravity();render();await sleep(CFG.fallMs);
}
async function swap(a,b){
 if(!S.play||S.busy||Date.now()>=S.endAt||Date.now()-(S.lastMove||0)<CFG.minMoveMs)return;
 resetHintIdle();S.lastMove=Date.now();
 try{
 S.busy=true;
 const A=S.b[a.r][a.c],B=S.b[b.r][b.c];
 swapC(a,b);render();
 if(A.sp==='rb'||B.sp==='rb'){await rainbowSwap(a,b);await cascades(2);await end_turn();return}
 if(A.sp==='bomb'&&B.sp==='bomb'){
  const bwEl=document.querySelector('.bw');
  if(RNG()<0.7){ // ۷۰٪ صلیبی
   const clear=new Set();for(let i=0;i<N;i++){clear.add(b.r+','+i);clear.add(i+','+b.c)}
   expand(clear);await clearCells(clear,CFG.scoring.bomb*2,b);
  }else{ // ۳۰٪ ناحیه ۳×۳ ویژه
   const clear=new Set();
   for(let r=b.r-1;r<=b.r+1;r++)for(let c=b.c-1;c<=b.c+1;c++)if(r>=0&&r<N&&c>=0&&c<N)clear.add(r+','+c);
   expand(clear);await clearCells(clear,CFG.scoring.bomb*2,b);
   if(bwEl){bwEl.classList.add('boom3');setTimeout(()=>bwEl.classList.remove('boom3'),650)}
  }
  gravity();render();await sleep(CFG.fallMs);await cascades(2);await end_turn();return;
 }
 if(A.sp==='bomb'||B.sp==='bomb'){const pos=A.sp==='bomb'?b:a;const clear=expand(new Set([pos.r+','+pos.c]));await clearCells(clear,CFG.scoring.bomb,pos);gravity();render();await sleep(CFG.fallMs);await cascades(2);await end_turn();return}
 const m=matchesAt();
 if(!m.length){
  [a,b].forEach(p=>{const e=cellEl(p.r,p.c);if(e)e.classList.add('bad')});
  await sleep(CFG.backMs);swapC(a,b);render();
  if(S.left<=0&&S.play)endGame();
  return;
 }
 await processMatches(m,1,[a,b]);await cascades(2);await end_turn();
 }catch(e){console.error(e);initBoard();render();toast("خطای حرکت؛ جدول بازسازی شد",2000)}finally{if(S.play){stabilize();render()}S.busy=false;persist();resetHintIdle();drainMove();if(S.play&&Date.now()>=S.endAt)endGame()}
}
async function end_turn(){
 stabilize();S.sel=null;clearSelClass();render();persist();
 if(S.left<=0&&S.play)endGame();
}
// ---------- چرخه عمر بازی ----------
async function startGame(){
 if(S.play||S.counting||S.spinning||S.attempts>=CFG.maxAttempts)return;S.attempts=(S.attempts||0)+1;S.counting=true;S.endAt=0;
 clearInterval(S.iv);S.lastSp=0;S.lastMove=0;S.score=0;S.left=CFG.dur;S.play=false;S.busy=false;S.sel=null;clearDrag();S.pending=null;clearTimeout(queueTimer);
 S.lock=Date.now()+200; // محافظت ۲۰۰ms: لمس مضاعف روی دکمه شروع سوایپ حساب نمی‌شود
 const bwEl0=document.querySelector('.bw');if(bwEl0)bwEl0.classList.remove('boom3');
  // تایمر مبتنی بر ساعت واقعی
 initBoard();ensureBoard();clearSelClass();render();hud();modal('m-up',false);show('game');const cd=$('countdown');cd.hidden=false;for(const t of (S.attempts===1?['۳','۲','۱']:['۱'])){cd.textContent=t;await sleep(S.attempts===1?CFG.countdownMs:CFG.replayCountdownMs)}cd.hidden=true;S.counting=false;S.play=true;S.endAt=Date.now()+CFG.dur*1000;hud();persist();
 S.hintCount=0;resetHintIdle();
 S.iv=setInterval(()=>{S.left=Math.max(0,Math.ceil((S.endAt-Date.now())/1000));hud();hintTick();if(S.left<=0){clearInterval(S.iv);if(!S.busy)endGame()}},1000);
}
function endGame(){
 if(!S.play)return;clearDrag();S.pending=null;clearTimeout(queueTimer);clearHint();S.play=false;S.earned=spinsFor(S.score);hud();
 S.best=Math.max(S.best||0,S.score);S.score=S.best;S.earned=spinsFor(S.best);hud();$('fs').textContent=fa(S.score);$('es').textContent=fa(S.earned);$('earned-msg').hidden=!S.earned;$('zero-msg').hidden=!!S.earned;$('m-up').querySelector('.em').hidden=!S.earned;$('b-otp').hidden=!S.earned||getR().some(r=>r.phone===S.phone&&r.spinsUsed>=S.earned+(r.respins||0)&&!r.prizesWon.length);$('b-re').hidden=S.attempts>=CFG.maxAttempts;$('b-re').textContent=CFG.replayLabels[S.earned]+' — '+fa(Math.max(0,CFG.maxAttempts-S.attempts))+' فرصت';modal('m-up',true);
}

// ---------- ذخیره‌سازی و OTP ----------
const getR=()=>{try{return JSON.parse(localStorage.getItem(CFG.key))||[]}catch(e){return[]}};
const saveR=r=>{try{localStorage.setItem(CFG.key,JSON.stringify(r))}catch(e){}};
const norm=s=>s.replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).trim();
function trackCode(){const a='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';let s='';for(let i=0;i<6;i++)s+=a[Math.floor(RNG()*a.length)];return s}
function normPhone(v){
 let p=norm(v).replace(/[\s\-().]/g,'');
 if(p.startsWith('+98'))p='0'+p.slice(3);
 else if(p.startsWith('0098'))p='0'+p.slice(4);
 else if(/^98\d{10}$/.test(p))p='0'+p.slice(2);
 else if(/^9\d{9}$/.test(p))p='0'+p;
 return p;
}
function copyText(t,okMsg){ // سازگار با مرورگرهای درون‌برنامه‌ای (تلگرام/اینستاگرام)
 const done=()=>onPageMsg(okMsg||'کپی شد!');
 try{
  if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(t).then(done).catch(()=>fallback());return}
 }catch(e){}
 fallback();
 function fallback(){
  try{
   const ta=document.createElement('textarea');ta.value=t;ta.style.position='fixed';ta.style.opacity='0';
   document.body.appendChild(ta);ta.focus();ta.select();
   const ok=document.execCommand('copy');document.body.removeChild(ta);
   if(ok)done();else onPageMsg('کپی خودکار ممکن نشد؛ کد را دستی یادداشت کنید: '+t);
  }catch(err){onPageMsg('کپی خودکار ممکن نشد؛ کد را دستی یادداشت کنید: '+t)}
 }
}
function onPageMsg(t){toast(t,t.length>40?5000:2200)} // #msg سراسری است (fixed) و روی همه‌ی صفحه‌ها دیده می‌شود
function sendOtp(){
 const p=normPhone($('ph-in').value);$('pe').textContent='';
 if(!/^09\d{9}$/.test(p)){$('pe').textContent='شماره آزمایشی معتبر وارد کنید.';return}
 if(!$('pv').checked){$('pe').textContent='شرایط نمونه را بپذیرید.';return}
 const rs=getR();if(rs.some(r=>r.phone===p)){$('pe').textContent='این شماره در این مرورگر قبلاً ثبت شده؛ شماره آزمایشی دیگری وارد کنید.';return}
 S.phone=p;persist();modal('m-otp',false);if(S.nextAction==='replay'){startGame();return}enterWheel();
}
function enterWheel(){if(!S.earned||S.play||S.counting)return;const p=S.phone,rs=getR();const old=rs.find(r=>r.phone===p);if(old){S.rem=Math.max(0,Math.max(S.earned,old.spinsEarned)-old.spinsUsed+(old.respins||0));S.won=old.prizesWon.slice();S.track=old.trackingCode;S.respins=old.respins||0;if(!S.rem){summary();return}old.spinsEarned=Math.max(old.spinsEarned,S.earned);old.bestScore=Math.max(old.bestScore,S.score);saveR(rs);modal('m-otp',false);setupSpin();show('spin');return} S.track='';S.rem=S.earned;S.won=[];S.respins=0;
 rs.push({phone:p,bestScore:S.score,spinsEarned:S.earned,spinsUsed:0,respins:0,prizesWon:[],trackingCode:S.track,timestamp:new Date().toISOString()});saveR(rs);
 modal('m-otp',false);setupSpin();show('spin');
}
// ---------- گردونه ۱۲ اسلایسه ----------
const wheelIcons={};
function drawWheel(selected=-1){
 const cv=$('wc'),x=cv.getContext('2d'),arc=2*Math.PI/NSL,cx=160,rad=159,dpr=3;
 cv.width=cv.height=320*dpr;x.setTransform(dpr,0,0,dpr,0,0);x.clearRect(0,0,320,320);
 const cs=getComputedStyle(document.documentElement), colors=['--navy','--brand-charcoal','--green','--purple','--orange'].map(k=>cs.getPropertyValue(k).trim());
 const labels={disc50:['تخفیف','۵۰٪'],disc200:['تخفیف','۲۰۰ هزار'],cash100:['قرعه‌کشی','۱۰۰ هزار','آزمایشی'],cash500:['قرعه‌کشی','۵۰۰ هزار','آزمایشی'],respin:['چرخش','مجدد +۱'],empty:['یلدا','مبارک']};
 SLICES.forEach((sid,i)=>{
 const s=segById(sid),a0=-Math.PI/2+i*arc,mid=a0+arc/2;
 x.save();x.beginPath();x.moveTo(cx,cx);x.arc(cx,cx,rad,a0,a0+arc);x.closePath();x.clip();
 x.fillStyle=colors[i%5];x.fillRect(0,0,320,320);
 const g=x.createRadialGradient(cx,cx,30,cx,cx,rad);g.addColorStop(0,'#0009');g.addColorStop(.55,'#0001');g.addColorStop(.85,'#ffffff18');g.addColorStop(1,'#0005');x.fillStyle=g;x.fillRect(0,0,320,320);
 if(i===selected){x.fillStyle='#ffe59b55';x.fillRect(0,0,320,320)}
 x.strokeStyle='#e6bd68';x.lineWidth=2.5;x.stroke();
 x.translate(cx,cx);x.rotate(mid+Math.PI/2);const angle=mid+Math.PI/2+(selected>=0?S.rot*Math.PI/180:0);var sign=1;if(Math.cos(angle)<0){x.rotate(Math.PI);sign=-1}
 const icon=wheelIcons[s.type];if(icon&&icon.complete&&icon.naturalWidth)x.drawImage(icon,-22,-sign*78-22,44,44);
 const lines=labels[sid]||s.short.split('|');x.textAlign='center';x.textBaseline='middle';x.direction='rtl';x.fillStyle='#fff9ed';x.shadowColor='#0009';x.shadowBlur=2;x.font='700 13px IRANSansXFaNum,Tahoma,sans-serif';
 lines.forEach((t,j)=>x.fillText(t,0,-sign*119+(j-(lines.length-1)/2)*15,76));x.restore();
 });
}
function setupSpin(){
 drawWheel();S.spinning=false;$('rs').textContent=fa(S.rem);$('lr').style.display='none';
 $('b-spin').classList.remove('spin-wait');$('b-spin').removeAttribute('aria-busy');$('b-spin').disabled=S.rem<=0;$('b-spin').textContent='بچرخون! (مصرف ۱ انار)';
}
function pick(){
 // احتمال با وزن‌ها کنترل می‌شود؛ زاویه توقف به مرکز یکی از اسلایس‌های همان جایزه هدایت می‌شود
 const rs=getR(),tot=CFG.segs.reduce((a,s)=>a+s.w,0);
 let r=RNG()*tot,i=0;
 for(;i<CFG.segs.length;i++){if(r<CFG.segs[i].w)break;r-=CFG.segs[i].w}
 if(i>=CFG.segs.length)i=0;
 let seg=CFG.segs[i];
 if(seg.type==='draw'){
  const used=rs.reduce((a,u)=>a+u.prizesWon.filter(p=>p.id===seg.id).length,0);
  if(used>=seg.cap){const f=CFG.segs.findIndex(s=>s.id===seg.fb);if(f>-1)seg=CFG.segs[f]}
 }
 if(seg.type==='respin'&&S.respins>=1)seg=segById('empty');
 let idxs=SLICES.map((sid,k)=>sid===seg.id?k:-1).filter(k=>k>=0);
 if(!idxs.length){seg=segById('empty');idxs=SLICES.map((sid,k)=>sid===seg.id?k:-1).filter(k=>k>=0)} // گارد: جایزه‌ی بدون اسلایس هرگز به اسلایس ۰ نمی‌افتد
 const slice=idxs[Math.floor(RNG()*idxs.length)];
 return {slice,seg};
}
function spin(){
 if(S.spinning||S.rem<=0)return;
 S.spinning=true;$('b-spin').disabled=true;$('b-spin').classList.add('spin-wait');$('b-spin').setAttribute('aria-busy','true');$('b-spin').textContent='انارت داره می‌چرخه…';$('lr').style.display='none';
 const {slice,seg}=pick();
 const rs=getR(),u=rs.find(r=>r.phone===S.phone);
 S.rem--; $('rs').textContent=fa(S.rem);if(u)u.spinsUsed++;
 if(seg.type==='respin'){S.rem++;S.respins++;if(u)u.respins++}
 else{const pr={id:seg.id,title:seg.label,code:seg.code||null,type:seg.type,time:new Date().toISOString()};S.won.push(pr);if(u)u.prizesWon.push(pr);if(seg.type==='draw'&&!S.track){S.track=trackCode();if(u)u.trackingCode=S.track}}
 saveR(rs); persist(); // ثبت فوری نتیجه قبل از انیمیشن
 const sd=360/NSL,center=slice*sd+sd/2;
 const target=(360-center)%360,cur=((S.rot%360)+360)%360,delta=(target-cur+360)%360;
 S.rot+=360*5+delta;$('wh').style.transform='rotate('+S.rot+'deg)';
 setTimeout(()=>{
  S.spinning=false;$('b-spin').classList.remove('spin-wait');$('b-spin').removeAttribute('aria-busy');$('b-spin').textContent='نتیجه آماده‌ست!';drawWheel(slice);$('rs').textContent=fa(S.rem);
  const lr=$('lr');lr.style.display='block';
  lr.textContent=seg.type==='respin'?'ایول! یک شانس چرخش مجدد برنده شدی!':seg.label+(seg.code?' (کد: '+seg.code+')':'');
  if(S.rem>0){$('b-spin').disabled=false;$('b-spin').textContent='چرخاندن شانس بعدی'}
  else setTimeout(summary,1400);
 },4300);
}
function summary(){
 const prizes=S.won.filter(p=>p.type!=='empty');const draw=prizes.some(p=>p.type==='draw');
 $('sum-title').textContent=prizes.length?'یلدات مبارک! نتیجه شانس‌های تو':'یلدات مبارک!';
 $('sum-note').textContent=prizes.length?'نتایج آزمایشی هستند و اعتبار واقعی ندارند.':'این بار انارها جایزه نداشتن، ولی خوش گذشت که کنارمون بودی!';
 $('sum-score').textContent=fa(S.score);$('sum-tokens').textContent=fa(S.earned);
 $('sum-track').hidden=!draw;$('sm-tr').textContent=draw?S.track:'';$('b-copy').hidden=!draw;
 const l=$('pl');l.replaceChildren();
 prizes.forEach(p=>{const li=document.createElement('li');const sp=document.createElement('span');sp.textContent=p.title;if(p.code){sp.append(' — کد: ');const code=document.createElement('bdi');code.dir='ltr';code.textContent=p.code;sp.append(code)}li.appendChild(sp);if(p.code){const b=document.createElement('button');b.className='cpy';b.type='button';b.dataset.code=p.code;b.textContent='کپی کد تخفیف';li.appendChild(b)}l.appendChild(li)});
 $('sum-replay').hidden=S.attempts>=CFG.maxAttempts;$('sum-replay').textContent=CFG.replayLabels[S.earned];$('cat-result').src=assetURL('assets/ui/cat-'+(prizes.length?'win':'comfort')+'.webp');show('sum');
}
// ---------- ادمین و CSV (فقط در محیط آزمایشی با ?debug) ----------
function admin(){
 const rs=getR();$('at-n').textContent=fa(rs.length);const tb=$('at-b');tb.innerHTML='';
 if(!rs.length){tb.innerHTML='<tr><td colspan="5">هنوز رکوردی ثبت نشده است.</td></tr>';return}
 rs.forEach(r=>{const tr=document.createElement('tr');
  [r.phone,fa(r.bestScore),r.prizesWon.map(p=>p.title).join(' | ')||'-',r.trackingCode,new Date(r.timestamp).toLocaleString('fa-IR')].forEach((v,i)=>{const td=document.createElement('td');td.textContent=v;if(i===0||i===3)td.dir='ltr';tr.appendChild(td)});
  tb.appendChild(tr)});
}
function csv(){
 const rs=getR();if(!rs.length){onPageMsg('داده‌ای برای خروجی وجود ندارد.');return}
 const h=['phone','bestScore','spinsEarned','spinsUsed','prizes','trackingCode','timestamp'];
 const rows=rs.map(r=>[r.phone,r.bestScore,r.spinsEarned,r.spinsUsed,r.prizesWon.map(p=>p.code?p.title+' ('+p.code+')':p.title).join(' - '),r.trackingCode,r.timestamp]);
 const t='\ufeff'+[h,...rows].map(r=>r.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(',')).join('\n');
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([t],{type:'text/csv;charset=utf-8;'}));a.download='yalda-1405-'+Date.now()+'.csv';a.click();
}

// ---------- اتصال رویدادها ----------
// Tutorial uses an independent shuffled bag, without affecting gameplay RNG.
let tutorialBag=[], tutorialLast=null, tutorialReady=false;
function nextTutorialTile(){
 if(!tutorialBag.length){tutorialBag=[...CFG.items];for(let i=tutorialBag.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[tutorialBag[i],tutorialBag[j]]=[tutorialBag[j],tutorialBag[i]]}if(tutorialBag.length>1&&tutorialBag[0]===tutorialLast)[tutorialBag[0],tutorialBag[1]]=[tutorialBag[1],tutorialBag[0]];}
 tutorialLast=tutorialBag.shift();return tutorialLast;
}
function initTutorial(){if(tutorialReady)return;const tiles=[...document.querySelectorAll('.demo-match i')];if(!tiles.length)return;tutorialReady=true;const change=()=>{if(activeRoute!==''||document.hidden)return;const name=nextTutorialTile();for(const tile of tiles)tile.style.backgroundImage='url("'+tileURL(name)+'")'};change();tiles[0].addEventListener('animationiteration',change);}
$('b-start').disabled=true;async function preload(){try{await Promise.all([...CFG.items,'bomb','token'].map(loadTile));document.querySelectorAll('img[data-tile-name]').forEach(im=>im.src=tileURL(im.dataset.tileName));initTutorial();restore();$('b-start').disabled=false;$('b-start').textContent='شروع بازی ۹۰ ثانیه‌ای';$('b-start').onclick=startGame}catch(e){console.error(e);$('b-start').disabled=false;$('b-start').textContent='خطای بارگذاری؛ تلاش مجدد';$('b-start').onclick=()=>{$('b-start').disabled=true;preload()}}}preload();$('b-re').onclick=()=>requestPhone('replay');
function requestPhone(action){$('wait-count').textContent=action==='replay'?'فرصت‌های باقی‌مانده: '+fa(CFG.maxAttempts-S.attempts):fa(S.earned)+' انار';$('b-send').textContent=action==='replay'?'ثبت آزمایشی و بازی مجدد':'ثبت آزمایشی و ورود به گردونه';$('cat-wait').src=assetURL('assets/ui/cat-wait.webp');S.nextAction=action;modal('m-up',false);if(S.phone){if(action==='replay')startGame();else enterWheel();return}document.querySelector('#m-otp h2').textContent=action==='replay'?'ثبت آزمایشی برای بازی مجدد':'فقط یک قدم تا گردونه!';updatePhone();modal('m-otp',true)} $('b-otp').onclick=()=>requestPhone('wheel');
const phoneInput=$('ph-in');
function updatePhone(){
 const p=phoneInput.value; $('phone-count').textContent=fa(p.length)+' از ۱۱ رقم';
 $('b-send').disabled=!/^09\d{9}$/.test(p)||!$('pv').checked;
 $('pe').textContent=p.length>=2&&!p.startsWith('09')?'شماره باید با ۰۹ شروع شود.':'';
}
phoneInput.addEventListener('input',()=>{phoneInput.value=norm(phoneInput.value).replace(/[^\d]/g,'').slice(0,11);updatePhone()});
phoneInput.addEventListener('paste',e=>{e.preventDefault();const p=normPhone(e.clipboardData.getData('text'));if(/^09\d{9}$/.test(p)){phoneInput.value=p;updatePhone()}else{$('pe').textContent='شماره کامل و معتبر وارد کنید.'}});
$('pv').addEventListener('change',updatePhone);updatePhone();$('b-send').onclick=sendOtp;

$('b-spin').onclick=spin;$('sum-replay').onclick=startGame;
$('pl').addEventListener('click',e=>{const b=e.target.closest('.cpy');if(b)copyText(b.dataset.code,'کد کپی شد!')});
$('b-copy').onclick=()=>copyText(S.track,'کد رهگیری کپی شد!');
$('b-share').onclick=()=>{
 const t='من توی بازی کرش یلدا ۱۴۰۵ روال شرکت کردم! تو هم شانستو امتحان کن: https://aminnewbe.github.io/ReevaalCrushYalda1405/';
 if(navigator.share){navigator.share({title:'کرش یلدا ۱۴۰۵ — روال',text:t,url:'https://aminnewbe.github.io/ReevaalCrushYalda1405/'}).catch(()=>{})}
 else copyText(t,'متن و لینک دعوت کپی شد!');
};
if(DEBUG){$('b-adm').style.display='inline-block';$('b-adm').onclick=()=>{admin();modal('m-adm',true)};$('b-cl').onclick=()=>modal('m-adm',false);$('b-csv').onclick=csv;$('b-clr').onclick=()=>{if(confirm('تمام رکوردهای آزمایشی پاک شوند؟')){localStorage.removeItem(CFG.key);admin()}}}

// به‌روزرسانی فوری زمان و HUD هنگام برگشت به تب
document.addEventListener('visibilitychange',()=>{
 resetHintIdle();
 if(!S.play||!S.iv||document.visibilityState!=='visible')return;
 S.left=Math.max(0,Math.ceil((S.endAt-Date.now())/1000));hud();
 if(S.left<=0&&!S.busy){clearInterval(S.iv);endGame()}
});

// ابزار آزمون روی گوشی (فقط با ?debug): نوار خطا به‌جای کنسول و شماره نسخه در فوتر
if(DEBUG){
 const bar=document.createElement('div');bar.id='errbar';
 bar.style.cssText='position:fixed;top:0;left:0;right:0;background:#B91C1C;color:#fff;font-size:12px;padding:6px 10px;z-index:200;display:none;direction:ltr;text-align:left;white-space:pre-wrap';
 document.body.appendChild(bar);
 const showErr=m=>{bar.style.display='block';bar.textContent+=(bar.textContent?'\n':'')+m};
 window.addEventListener('error',e=>showErr(e.message+' @'+String(e.filename||'').split('/').pop()+':'+e.lineno));
 window.addEventListener('unhandledrejection',e=>showErr('Promise: '+((e.reason&&e.reason.message)||e.reason)));
 const f=document.querySelector('footer');if(f){const sp=document.createElement('span');sp.textContent='build '+BUILD;f.appendChild(sp)}
}

if($('designer')&&(typeof TILE_DATA!=='undefined'||new URLSearchParams(location.search).has('design'))){$('toggle-design').hidden=false;const settings=[['اندازه مهره','--tile-scale','range',92,65,100,'%'],['فاصله','--tile-gap','range',5,0,10,'px'],['گردی','--tile-radius','range',8,0,18,'px'],['هندوانه','--tile-0','color','#e3efdf'],['گیلاس','--tile-1','color','#f8e3e8'],['برگ','--tile-2','color','#f6e2cb'],['حافظ','--tile-3','color','#e1e9f7'],['شمع','--tile-4','color','#fff3cf'],['چای','--tile-5','color','#eaddd0'],['بمب','--tile-bomb','color','#f2cfd6']];for(const [name,key,type,value,min,max,unit] of settings){const l=document.createElement('label'),i=document.createElement('input');l.textContent=name;i.type=type;if(type==='range'){i.min=min;i.max=max}i.value=value;i.dataset.key=key;i.oninput=()=>document.documentElement.style.setProperty(key,i.value+(unit||''));l.append(i);$('controls').append(l)}$('toggle-design').onclick=()=>{const open=$('designer').classList.toggle('open');document.body.classList.toggle('design-open',open)};$('reset-design').onclick=()=>{settings.forEach(([n,k,t,v])=>{document.documentElement.style.removeProperty(k);document.querySelector('[data-key="'+k+'"]').value=v})};

}

const themeModes=['auto','light','dark'];let themeMode='auto';try{themeMode=localStorage.getItem('reevaal-theme')||'auto'}catch(e){};const mq=matchMedia('(prefers-color-scheme: dark)');function applyTheme(){const t=themeMode==='auto'?(mq.matches?'dark':'light'):themeMode;document.documentElement.dataset.theme=t;document.querySelector('.brand-logo').src=assetURL('assets/ui/logo-'+t+'.webp');document.querySelector('.game-title').src=assetURL('assets/ui/title-'+t+'.webp');$('theme').textContent='تم: '+({auto:'خودکار',light:'روشن',dark:'تاریک'}[themeMode]);}function assetURL(p){return typeof UI_DATA!=='undefined'?UI_DATA[p]||p:p} $('theme').onclick=()=>{themeMode=themeModes[(themeModes.indexOf(themeMode)+1)%3];try{localStorage.setItem('reevaal-theme',themeMode)}catch(e){}applyTheme()};mq.addEventListener('change',applyTheme);applyTheme();
if(!$('toggle-design').hidden){for(const [label,key,min,max,val,unit] of [['اندازه عنوان','--title-width',50,100,95,'%'],['اندازه لوگو','--logo-size',40,130,72,'px'],['عمق مهره','--tile-depth',0,8,4,'px'],['اندازه گردونه','--wheel-size',220,420,380,'px'],['شدت نور','--glow',0,30,12,'px'],['اندازه پیشی','--cat-size',70,220,140,'px'],['شفافیت پیشی','--cat-opacity',0,100,100,'%']]){const l=document.createElement('label'),i=document.createElement('input');l.textContent=label;i.type='range';i.min=min;i.max=max;i.value=val;i.oninput=()=>{if(key==='speed')CFG.minMoveMs=+i.value;else document.documentElement.style.setProperty(key,i.value+unit)};l.append(i);$('controls').append(l)} $('view-wheel').onclick=()=>{if(S.play||S.counting||S.spinning)return;drawWheel();show('spin');$('b-spin').disabled=true};$('view-start').onclick=()=>{if(!S.play&&!S.counting&&!S.spinning)show('start')};}

// Additional review controls, stored independently by theme.
for(const [type,name] of Object.entries({discount:'discount',draw:'cash',respin:'respin',empty:'yalda'})){const im=new Image();wheelIcons[type]=im;im.src=assetURL('assets/wheel/reward_'+name+'.webp');im.onload=()=>{if(!S.spinning)drawWheel()}}
if(!$('toggle-design').hidden){
 const root=document.documentElement;const extras=[['سرمه‌ای','--navy','#132D6B'],['ذغالی','--brand-charcoal','#221F1F'],['سبز','--green','#588157'],['بنفش','--purple','#6366F1'],['نارنجی','--orange','#FF6600'],['زمینه روشن','--surface-light','#fffaf0'],['زمینه تاریک','--surface-dark','#152441'],['دکمه ورود','--btn-color','#ff6600']];
 const themeKey=()=> 'reevaal-design-'+root.dataset.theme;let values={};function loadDesign(){try{values=JSON.parse(localStorage.getItem(themeKey())||'{}')}catch(e){values={}};for(const [n,k,v] of extras){root.style.setProperty(k,values[k]||v);const el=document.querySelector('[data-extra="'+k+'"]');if(el)el.value=values[k]||v}if(!S.spinning)drawWheel()}
 for(const [n,k,v] of extras){const l=document.createElement('label'),i=document.createElement('input');l.textContent=n;i.type='color';i.value=v;i.dataset.extra=k;i.oninput=()=>{values[k]=i.value;root.style.setProperty(k,i.value);try{localStorage.setItem(themeKey(),JSON.stringify(values))}catch(e){}if(!S.spinning)drawWheel()};l.append(i);$('controls').append(l)}
 const oldReset=$('reset-design').onclick;$('reset-design').onclick=()=>{oldReset();try{localStorage.removeItem(themeKey())}catch(e){}loadDesign()};new MutationObserver(loadDesign).observe(root,{attributes:true,attributeFilter:['data-theme']});loadDesign();
 for(const [n,k,min,max,v,u] of [['موقعیت پیشی','--cat-offset',-50,50,0,'px'],['اندازه متن','--font-scale',13,20,16,'px'],['روشنایی گردونه','--wheel-light',50,150,100,'']]){const l=document.createElement('label'),i=document.createElement('input');l.textContent=n;i.type='range';i.min=min;i.max=max;i.value=v;i.oninput=()=>root.style.setProperty(k,k==='--wheel-light'?i.value/100:i.value+u);l.append(i);$('controls').append(l)}
}

if(!$('toggle-design').hidden){
 const controls=$('controls');const defaults={...CFG.hint};const inputs=[];
 for(const [label,key,min,max,step] of [['راهنمای توقف بازیکن','enabled'],['زمان انتظار راهنما (ثانیه)','delayMs',3,30,1],['حداکثر راهنما در هر دور','max',0,2,1],['شدت هاله راهنما','glow',0,24,1],['دامنه حرکت راهنما','motion',25,100,5]]){
  const l=document.createElement('label'),i=document.createElement('input');l.textContent=label;i.type=key==='enabled'?'checkbox':'range';
  if(key==='enabled')i.checked=CFG.hint.enabled;else{i.min=min;i.max=max;i.step=step;i.value=key==='delayMs'?CFG.hint[key]/1000:CFG.hint[key]}
  i.oninput=()=>{CFG.hint[key]=key==='enabled'?i.checked:key==='delayMs'?+i.value*1000:+i.value;document.documentElement.style.setProperty('--hint-glow',CFG.hint.glow+'px');resetHintIdle()};l.append(i);controls.append(l);inputs.push([key,i]);
 }
 const previous=$('reset-design').onclick;$('reset-design').onclick=()=>{previous();Object.assign(CFG.hint,defaults);for(const [key,i] of inputs){if(key==='enabled')i.checked=defaults[key];else i.value=key==='delayMs'?defaults[key]/1000:defaults[key]}document.documentElement.style.removeProperty('--hint-glow');resetHintIdle()};
}

if(document.fonts)document.fonts.ready.then(()=>{if(!S.spinning)drawWheel()});

if(!$('toggle-design').hidden){for(const [label,key,min,max] of [['زمان شمارش معکوس (ms)','countdownMs',400,1500],['شروع تپش تایمر','urgency',5,20],['تعداد ذرات','juice',0,8]]){const l=document.createElement('label'),i=document.createElement('input');l.textContent=label;i.type='range';i.min=min;i.max=max;i.value=CFG[key];i.oninput=()=>CFG[key]=+i.value;l.append(i);$('controls').append(l)}for(const [label,key,min,max,val,unit] of [['قطر مفید گردونه','--wheel-inner',75,90,86,'%'],['قطر مرکز','--hub-size',15,24,18,'%'],['شدت تپش','--pulse-scale',105,135,120,'']]){const l=document.createElement('label'),i=document.createElement('input');l.textContent=label;i.type='range';i.min=min;i.max=max;i.value=val;i.oninput=()=>document.documentElement.style.setProperty(key,key==='--pulse-scale'?i.value/100:i.value+unit);l.append(i);$('controls').append(l)}CFG.replayLabels.forEach((v,k)=>{const l=document.createElement('label'),i=document.createElement('input');l.textContent='متن بازی مجدد '+fa(k);i.value=v;i.oninput=()=>CFG.replayLabels[k]=i.value;l.append(i);$('controls').append(l)})}
// Pointer state is held until release, including a captured drag outside the board.
(()=>{const p=document.createElement('i');p.id='paw-cursor';p.hidden=true;p.setAttribute('aria-hidden','true');document.body.append(p);let held=false;const reset=()=>{held=false;p.classList.remove('pressed');p.hidden=true};document.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse'||!matchMedia('(hover:hover) and (pointer:fine)').matches){reset();return}p.hidden=!(held||e.target.closest?.('#board'));p.style.left=e.clientX+'px';p.style.top=e.clientY+'px'},{passive:true});document.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.target.closest?.('#board')){held=true;p.hidden=false;p.style.left=e.clientX+'px';p.style.top=e.clientY+'px';p.classList.add('pressed')}},true);document.addEventListener('pointerup',e=>{held=false;p.classList.remove('pressed');p.hidden=!e.target.closest?.('#board')},true);document.addEventListener('pointercancel',reset);window.addEventListener('blur',reset);document.addEventListener('visibilitychange',reset);if(!$('toggle-design').hidden){for(const [name,key,min,max,v] of [['اندازه پنجه','--paw-size',24,64,38],['سرعت پنجه','--paw-speed',0,300,100]]){const l=document.createElement('label'),i=document.createElement('input');l.textContent=name;i.type='range';i.min=min;i.max=max;i.value=v;i.oninput=()=>document.documentElement.style.setProperty(key,i.value+(key==='--paw-size'?'px':'ms'));l.append(i);$('controls').append(l)}}})();

// Local test snapshot: never a server authority.
function persist(){try{if(!activeRoute)return;const fields=['b','score','left','play','earned','rem','phone','track','won','rot','lastSp','best','attempts','endAt','respins','nextAction'];const data=Object.fromEntries(fields.map(k=>[k,S[k]]));if(S.busy&&activeRoute==='game')return;localStorage.setItem(CFG.key+'-session',JSON.stringify({route:activeRoute,data}));}catch(e){console.warn('snapshot',e)}}
function restore(){try{const q=JSON.parse(localStorage.getItem(CFG.key+'-session')||'null');if(!q||!q.route)return;Object.assign(S,q.data);S.busy=false;S.spinning=false;S.counting=false;if(q.route==='game'||q.route==='score'||q.route==='register'){ensureBoard();render();show('game');if(q.route==='game'){S.play=true;S.endAt=S.endAt||Date.now()+CFG.dur*1000;S.iv=setInterval(()=>{S.left=Math.max(0,Math.ceil((S.endAt-Date.now())/1000));hud();hintTick();if(!S.left&&!S.busy){clearInterval(S.iv);endGame()}},1000);resetHintIdle()}else{S.play=true;endGame();if(q.route==='register')requestPhone(S.nextAction||'wheel')}}else if(q.route==='wheel'){const r=getR().find(r=>r.phone===S.phone);if(r){S.rem=Math.max(0,r.spinsEarned-r.spinsUsed+(r.respins||0));S.won=r.prizesWon.slice();S.track=r.trackingCode;S.respins=r.respins||0}if(S.rem>0){setupSpin();show('spin')}else summary()}else if(q.route==='result')summary();}catch(e){console.warn('restore',e)}}
document.querySelector('.testnote').textContent='نسخه آزمایشی '+fa(CFG.version)+' — بدون جایزه واقعی';
$('cancel-register').onclick=()=>{modal('m-otp',false);modal('m-up',true)};
window.addEventListener('pagehide',persist);
// Global player, independent of screen rendering.
(()=>{const src=typeof MUSIC_DATA!=='undefined'?MUSIC_DATA:'assets/audio/pomegranate_tiles.mp3';let a=new Audio(src),b=new Audio(src),running=false,fade=null,volume=.25,cross=1.5,fadeIn=.5,fadeOut=.3;const btn=$('music-toggle');try{volume=Number(localStorage.getItem('reevaal-music-volume')??.25)}catch(e){}volume=Math.max(0,Math.min(1,volume));a.preload=b.preload='metadata';a.volume=volume;b.volume=0;let pos=0;try{pos=Number(sessionStorage.getItem('reevaal-music-position')||0)}catch(e){}a.addEventListener('loadedmetadata',()=>{if(pos>0&&pos<a.duration)a.currentTime=pos},{once:true});function sync(){btn.textContent=running?'توقف موسیقی':'پخش موسیقی'}function ramp(el,from,to,sec,done){const t=performance.now();function step(now){const f=Math.min(1,(now-t)/Math.max(1,sec*1000));el.volume=Math.max(0,Math.min(1,from+(to-from)*f));if(f<1&&running)requestAnimationFrame(step);else if(done)done()}requestAnimationFrame(step)}async function play(){if(running)return;running=true;sync();a.volume=0;try{await a.play();ramp(a,0,volume,fadeIn)}catch(e){running=false;sync()}}function pause(){running=false;sync();if(fade){b.pause();fade=null}const el=a,initial=el.volume,t=performance.now();function step(now){if(running)return;const f=Math.min(1,(now-t)/Math.max(1,fadeOut*1000));el.volume=initial*(1-f);if(f<1)requestAnimationFrame(step);else el.pause()}requestAnimationFrame(step)}btn.onclick=()=>running?pause():play();document.addEventListener('pointerdown',e=>{if(e.target!==btn)play()},{once:true});function tick(){if(!running||fade||a.paused||!Number.isFinite(a.duration)||a.duration-a.currentTime>cross||cross<=0)return;const old=a,next=b;fade={old,next};next.currentTime=0;next.volume=0;next.play().then(()=>{if(!running||!fade){next.pause();return}ramp(old,old.volume,0,cross,()=>{if(!fade)return;old.pause();old.currentTime=0;a=next;b=old;fade=null});ramp(next,0,volume,cross)}).catch(()=>{fade=null})}for(const el of [a,b]){el.addEventListener('timeupdate',()=>{if(el===a){tick();try{sessionStorage.setItem('reevaal-music-position',a.currentTime)}catch(e){}}});el.addEventListener('ended',()=>{if(el===a&&running&&!fade){el.currentTime=0;el.play().catch(()=>{running=false;sync()})}})}if(!$('toggle-design').hidden){for(const [name,min,max,step,value,fn] of [['بلندی موسیقی',0,100,1,volume*100,v=>{volume=v/100;a.volume=volume;try{localStorage.setItem('reevaal-music-volume',volume)}catch(e){}}],['Crossfade (ثانیه)',0,4,.1,cross,v=>cross=v],['Fade-in (ثانیه)',0,2,.1,fadeIn,v=>fadeIn=v],['Fade-out (ثانیه)',0,2,.1,fadeOut,v=>fadeOut=v]]){const l=document.createElement('label'),i=document.createElement('input');l.textContent=name;i.type='range';i.min=min;i.max=max;i.step=step;i.value=value;i.oninput=()=>fn(+i.value);l.append(i);$('controls').append(l)}}})();
if(!$('toggle-design').hidden){const controls=$('controls');const fields=()=>[...controls.querySelectorAll('input:not([type=file]),select')];const exportBtn=document.createElement('button');exportBtn.className='btn gh';exportBtn.textContent='خروجی تنظیمات';exportBtn.onclick=()=>{const blob=new Blob([JSON.stringify({version:CFG.version,values:fields().map(e=>({value:e.value,checked:e.checked}))},null,2)],{type:'application/json'});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='reevaal-settings.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};const imp=document.createElement('input');imp.type='file';imp.accept='.json';imp.onchange=async()=>{try{const d=JSON.parse(await imp.files[0].text());const f=fields();if(d.version!==CFG.version||d.values.length!==f.length)throw Error('version');d.values.forEach((v,i)=>{const e=f[i];e.value=v.value;e.checked=!!v.checked;e.dispatchEvent(new Event('input'));e.dispatchEvent(new Event('change'))});toast('تنظیمات اعمال شد',1500)}catch(e){toast('فایل تنظیمات ناسازگار است',2000)}};controls.append(exportBtn,imp);}

// Review-only timing controls and lightweight frame sampling.
if(!$('toggle-design').hidden){
 const panel=$('controls'), title=document.createElement('h3');title.textContent='Performance Studio';panel.append(title);
 const inputs={};function syncTiming(){for(const k of ['clearMs','fallMs','backMs'])document.documentElement.style.setProperty('--'+k,CFG[k]+'ms');for(const [k,i] of Object.entries(inputs)){if(i.type==='checkbox')i.checked=CFG[k];else i.value=CFG[k]}}
 for(const [k,label,min,max] of [['clearMs','پاک شدن',80,500],['fallMs','سقوط',80,500],['backMs','برگشت',80,500],['minMoveMs','حداقل حرکت',100,800],['dragStart','شروع بازخورد درگ',1,12],['queueMove','صف حرکت']]){const l=document.createElement('label'),i=document.createElement('input');l.textContent=label;i.type=k==='queueMove'?'checkbox':'range';if(min){i.min=min;i.max=max}i.oninput=()=>{CFG[k]=i.type==='checkbox'?i.checked:+i.value;syncTiming()};inputs[k]=i;l.append(i);panel.append(l)}
 for(const [name,vals] of [['استاندارد',[240,230,280,320]],['سریع',[150,150,180,200]]]){const b=document.createElement('button');b.textContent=name;b.onclick=()=>{[CFG.clearMs,CFG.fallMs,CFG.backMs,CFG.minMoveMs]=vals;syncTiming()};panel.append(b)}
 const out=document.createElement('pre');panel.append(out);let last=0;function sample(t){if(!$('designer').classList.contains('open')||!S.play){last=0}else{if(last){perf.frames.push(t-last);if(perf.frames.length>120)perf.frames.shift()}last=t}requestAnimationFrame(sample)}requestAnimationFrame(sample);try{new PerformanceObserver(l=>{if(S.play)perf.long+=l.getEntries().length}).observe({type:'longtask',buffered:false})}catch(e){}setInterval(()=>{if(!$('designer').classList.contains('open'))return;const f=perf.frames;out.textContent=`FPS estimate: ${f.length?Math.round(1000*f.length/f.reduce((a,b)=>a+b,0)):'—'}\nLong tasks: ${perf.long}\nQueued: ${perf.queued} / rejected: ${perf.rejected}`},1000);syncTiming();
}
