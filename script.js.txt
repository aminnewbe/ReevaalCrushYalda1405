const CFG={
 grid:7,dur:60,otp:'1234',key:'reevaal_yalda_participants',
 items:['🍉','🍎','🌰','📖','🕯️','☕'],
 // آستانه‌ها بر اساس شبیه‌سازی ۶۰ ثانیه‌ای تنظیم شده‌اند (مقدار اولیه سند: ۳۰۰ و ۷۰۰ که تقریباً همه را به ۳ شانس می‌رساند)
 miles:[{min:0,spins:1,name:'پایه'},{min:1500,spins:2,name:'عالی'},{min:2500,spins:3,name:'فوق‌العاده (سقف)'}],
 segs:[
  {id:'disc50',label:'کد تخفیف ۵۰٪ خدمات روال',short:'تخفیف ۵۰٪',w:25,color:'#e63946',tc:'#fff',type:'discount',code:'YALDA50'},
  {id:'cash500',label:'جایزه نقدی ۵۰۰ هزار تومانی',short:'۵۰۰ هزار تومن',w:2,color:'#ffb703',tc:'#1f1218',type:'cash',cap:2,fb:'disc200'},
  {id:'respin',label:'شانس چرخش مجدد (+۱)',short:'شانس مجدد +۱',w:20,color:'#2a9d8f',tc:'#fff',type:'respin'},
  {id:'disc200',label:'کد تخفیف ۲۰۰ هزار تومانی روال',short:'تخفیف ۲۰۰ تومن',w:25,color:'#457b9d',tc:'#fff',type:'discount',code:'YALDA200K'},
  {id:'empty',label:'پوچ — یلدات مبارک!',short:'یلدات مبارک!',w:20,color:'#6d597a',tc:'#fff',type:'empty'},
  {id:'cash100',label:'جایزه نقدی ۱۰۰ هزار تومانی',short:'۱۰۰ هزار تومن',w:8,color:'#f4a261',tc:'#1f1218',type:'cash',cap:5,fb:'disc200'}
 ]
};
const S={b:[],score:0,left:CFG.dur,iv:null,play:false,busy:false,sel:null,ts:null,earned:1,rem:0,phone:'',track:'',won:[],rot:0,spinning:false};
const $=id=>document.getElementById(id);
const N=CFG.grid, sleep=ms=>new Promise(r=>setTimeout(r,ms));
const fa=n=>String(n).replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d]);
function renderLevels(){
 const M=CFG.miles;$('lvl').innerHTML=M.map((m,i)=>'<tr><td>'+(i<M.length-1?fa(m.min)+' تا '+fa(M[i+1].min-1):fa(m.min)+' به بالا')+'</td><td><b>'+fa(m.spins)+' شانس</b></td><td>'+m.name+'</td></tr>').join('');
}
renderLevels();
function show(n){document.querySelectorAll('.screen').forEach(s=>s.classList.remove('on'));$('s-'+n).classList.add('on')}
function modal(n,on){$(n).classList.toggle('on',on)}
function spinsFor(sc){let s=1;CFG.miles.forEach(m=>{if(sc>=m.min)s=m.spins});return s}
const rnd=()=>Math.floor(Math.random()*CFG.items.length);

let toastT;function toast(t,ms){const m=$('msg');m.textContent=t;m.style.display='block';clearTimeout(toastT);toastT=setTimeout(()=>{m.style.display='none'},ms)}
function hud(){
 const m=String(Math.floor(S.left/60)).padStart(2,'0'),s=String(S.left%60).padStart(2,'0');
 $('tm').textContent=m+':'+s;$('tm').classList.toggle('u',S.left<=10&&S.play);
 $('sc').textContent=S.score;S.earned=spinsFor(S.score);$('sp').textContent=S.earned+' شانس';
 if(S.play&&S.earned>S.lastSp){const top=CFG.miles[CFG.miles.length-1].spins;toast(S.earned>=top?'فوق‌العاده! سقف '+fa(top)+' شانس رو باز کردی 🎉':'عالی! +۱ شانس اضافه گرفتی 🎯',1500)}
 S.lastSp=S.earned;
 let pct,hint;const M=CFG.miles,idx=M.reduce((a,m,i)=>S.score>=m.min?i:a,0);
 if(idx<M.length-1){const lo=M[idx].min,hi=M[idx+1].min;pct=Math.round((S.score-lo)/(hi-lo)*100);hint='تا شانس '+['اول','دوم','سوم','چهارم'][idx+1]+(idx+1===M.length-1?' (سقف)':'')+': '+fa(hi-S.score)+' امتیاز مانده'}
 else{pct=100;hint='فوق‌العاده! سقف '+fa(M[idx].spins)+' شانس گردونه باز شد 🎉'}
 $('ph').textContent=hint;$('pp').textContent=fa(pct)+'٪';$('pb').style.width=pct+'%';
}

// ---------- board ----------
function matchesAt(){ // returns groups
 const g=[];
 for(let r=0;r<N;r++){let c=0;while(c<N){const hc=S.b[r][c],t=hc&&hc.sp!=='rb'?hc.type:null;let l=1;while(c+l<N&&S.b[r][c+l]&&S.b[r][c+l].sp!=='rb'&&S.b[r][c+l].type===t)l++;
  if(l>=3&&t!==null){const cells=[];for(let k=0;k<l;k++)cells.push({r,c:c+k});g.push({cells,len:l,type:t,o:'H'})}c+=l}}
 for(let c=0;c<N;c++){let r=0;while(r<N){const hc=S.b[r][c],t=hc&&hc.sp!=='rb'?hc.type:null;let l=1;while(r+l<N&&S.b[r+l][c]&&S.b[r+l][c].sp!=='rb'&&S.b[r+l][c].type===t)l++;
  if(l>=3&&t!==null){const cells=[];for(let k=0;k<l;k++)cells.push({r:r+k,c});g.push({cells,len:l,type:t,o:'V'})}r+=l}}
 return g;
}
function swapC(a,b){const t=S.b[a.r][a.c];S.b[a.r][a.c]=S.b[b.r][b.c];S.b[b.r][b.c]=t}
function hasMoves(){
 for(let r=0;r<N;r++)for(let c=0;c<N;c++){
  if(S.b[r][c].sp==='rb')return true;
  for(const [dr,dc] of [[0,1],[1,0]]){const r2=r+dr,c2=c+dc;if(r2>=N||c2>=N)continue;
   if(S.b[r][c].sp==='bomb'&&S.b[r2][c2].sp==='bomb')return true;
   swapC({r,c},{r:r2,c:c2});const ok=matchesAt().length>0;swapC({r,c},{r:r2,c:c2});if(ok)return true}}
 return false;
}
function initBoard(){
 do{
  S.b=Array.from({length:N},()=>Array.from({length:N},()=>({type:rnd(),sp:null})));
  for(let r=0;r<N;r++)for(let c=0;c<N;c++){
   while((c>=2&&S.b[r][c].type===S.b[r][c-1].type&&S.b[r][c].type===S.b[r][c-2].type)||(r>=2&&S.b[r][c].type===S.b[r-1][c].type&&S.b[r][c].type===S.b[r-2][c].type))S.b[r][c].type=rnd();
  }
 }while(!hasMoves()||matchesAt().length);
}
function render(){
 const el=$('board');el.innerHTML='';
 for(let r=0;r<N;r++)for(let c=0;c<N;c++){
  const x=S.b[r][c],t=document.createElement('div');
  t.className='t t'+x.type+(x.drop?' fall':'')+(x.sp==='bomb'?' bomb':'')+(x.sp==='rb'?' rb':'')+(S.sel&&S.sel.r===r&&S.sel.c===c?' sel':'');
  if(x.drop){t.style.setProperty('--dy',x.drop);x.drop=0}t.dataset.r=r;t.dataset.c=c;t.textContent=x.sp==='rb'?'🔮':CFG.items[x.type];
  t.addEventListener('pointerdown',e=>{if(S.play&&!S.busy){S.ts={x:e.clientX,y:e.clientY,r,c};try{t.setPointerCapture(e.pointerId)}catch(err){}}});
  t.addEventListener('pointerup',e=>up(e,r,c));
  el.appendChild(t);
 }
}
const tileEl=(r,c)=>$('board').querySelector(`.t[data-r="${r}"][data-c="${c}"]`);
function floatScore(r,c,p){
 const e=document.createElement('div');e.className='fs';e.textContent='+'+p;
 e.style.left=((c+.5)/N*100)+'%';e.style.top=((r+.5)/N*100)+'%';$('fl').appendChild(e);setTimeout(()=>e.remove(),760);
}
function up(e,r,c){
 if(!S.play||S.busy||!S.ts)return;
 const st=S.ts;S.ts=null;const dx=e.clientX-st.x,dy=e.clientY-st.y;
 if(Math.abs(dx)<20&&Math.abs(dy)<20){tap(st.r,st.c);return}
 let tr=st.r,tc=st.c;
 if(Math.abs(dx)>Math.abs(dy))tc+=dx>0?1:-1;else tr+=dy>0?1:-1;
 if(tr<0||tc<0||tr>=N||tc>=N)return;
 S.sel=null;swap({r:st.r,c:st.c},{r:tr,c:tc});
}
function tap(r,c){
 if(!S.sel){S.sel={r,c};render();return}
 const p=S.sel;
 if(p.r===r&&p.c===c){S.sel=null;render();return}
 if(Math.abs(p.r-r)+Math.abs(p.c-c)===1){S.sel=null;swap(p,{r,c})}else{S.sel={r,c};render()}
}

// ---------- matching, specials, cascades ----------
function gravity(){
 for(let c=0;c<N;c++){let w=N-1;
  for(let r=N-1;r>=0;r--){if(S.b[r][c]!==null){const x=S.b[r][c];S.b[w][c]=x;if(w!==r){S.b[r][c]=null;x.drop=w-r}w--}}
  while(w>=0){S.b[w][c]={type:rnd(),sp:null,drop:w+1};w--}}
}
function expand(set){ // chain reaction: bombs inside the set also explode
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
async function clearCells(set,pts,at){
 S.score+=pts;if(at)floatScore(at.r,at.c,pts);hud();
 set.forEach(k=>{const [r,c]=k.split(',').map(Number);const e=tileEl(r,c);if(e)e.classList.add('m')});
 await sleep(240);
 set.forEach(k=>{const [r,c]=k.split(',').map(Number);S.b[r][c]=null});
}
async function processMatches(groups,wave,swapped){
 const mult=wave===1?1:Math.pow(1.5,wave-1);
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
  pts+=Math.round((rb?100:bomb?60:30)*mult);
  g.cells.forEach(x=>clear.add(x.r+','+x.c));
  if(rb||bomb){
   let pos=g.cells.find(x=>swapped.some(s=>s.r===x.r&&s.c===x.c)&&!usedSpawn.has(x.r+','+x.c))||g.cells.find(x=>!usedSpawn.has(x.r+','+x.c))||g.cells[Math.floor(len/2)];
   usedSpawn.add(pos.r+','+pos.c); // جلوگیری از بازنویسی اسپاون هم‌مکان
   spawn.push({r:pos.r,c:pos.c,type:g.type,sp:rb?'rb':'bomb',dir:g.o});
  }
 });
 const before=clear.size;expand(clear);pts+=(clear.size-before)*10;
 await clearCells(clear,pts,list[0].cells[0]);
 spawn.forEach(s=>{S.b[s.r][s.c]={type:s.type,sp:s.sp,dir:s.dir}});
 gravity();render();await sleep(230);
}
async function cascades(w){
 let m=matchesAt();
 while(m.length){await processMatches(m,w,[]);w++;m=matchesAt()}
}
async function rainbowSwap(a,b){
 const A=S.b[a.r][a.c],B=S.b[b.r][b.c];
 const other=A.sp==='rb'?B:A;
 const clear=new Set([a.r+','+a.c,b.r+','+b.c]);
 if(A.sp==='rb'&&B.sp==='rb'){for(let r=0;r<N;r++)for(let c=0;c<N;c++)clear.add(r+','+c)}
 else{
  const turnToBombs=other.sp==='bomb';
  for(let r=0;r<N;r++)for(let c=0;c<N;c++)if(S.b[r][c].type===other.type)clear.add(r+','+c);
  if(turnToBombs){ // rainbow + bomb: every same-kind tile explodes as a bomb
   [...clear].forEach(k=>{const [r,c]=k.split(',').map(Number);if(S.b[r][c].type===other.type&&S.b[r][c].sp!=='rb'){S.b[r][c].sp='bomb';S.b[r][c].dir=(r+c)%2?'H':'V'}});
   expand(clear);
  }
 }
 await clearCells(clear,clear.size*15,b);
 gravity();render();await sleep(230);
}
async function swap(a,b){
 S.busy=true;
 const A=S.b[a.r][a.c],B=S.b[b.r][b.c];
 swapC(a,b);render();
 if(A.sp==='rb'||B.sp==='rb'){await rainbowSwap(a,b);await cascades(2);end_turn();return}
 if(A.sp==='bomb'&&B.sp==='bomb'){
  // ترکیب دو بمب: انتخاب تصادفی وزن‌دار — ۷۰٪ صلیبی، ۳۰٪ ناحیه‌ی ۳×۳ ویژه
  const bwEl=document.querySelector('.bw');
  if(Math.random()<0.7){ // صلیبی
   const clear=new Set();for(let i=0;i<N;i++){clear.add(b.r+','+i);clear.add(i+','+b.c)}
   expand(clear);await clearCells(clear,clear.size*12,b);
  }else{ // ناحیه‌ی ۳×۳ ویژه با افکت بصری متمایز
   const clear=new Set();
   for(let r=b.r-1;r<=b.r+1;r++)for(let c=b.c-1;c<=b.c+1;c++)if(r>=0&&r<N&&c>=0&&c<N)clear.add(r+','+c);
   expand(clear);await clearCells(clear,clear.size*15,b);
   if(bwEl){bwEl.classList.add('boom3');setTimeout(()=>bwEl.classList.remove('boom3'),650)}
  }
  gravity();render();await sleep(230);await cascades(2);end_turn();return;
 }
 const m=matchesAt();
 if(!m.length){
  [a,b].forEach(p=>{const e=tileEl(p.r,p.c);if(e)e.classList.add('bad')});
  await sleep(280);swapC(a,b);render();S.busy=false;
  if(S.left<=0&&S.play)endGame();
  return;
 }
 await processMatches(m,1,[a,b]);await cascades(2);end_turn();
}
async function end_turn(){
 if(!hasMoves()){
  toast('🔀 بُر خوردن خودکار جدول',900);await sleep(900);
  do{const f=S.b.flat();for(let i=f.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[f[i],f[j]]=[f[j],f[i]]}
   for(let r=0;r<N;r++)for(let c=0;c<N;c++)S.b[r][c]=f[r*N+c];
  }while(!hasMoves()||matchesAt().length);
  $('msg').style.display='none';
 }
 render();S.busy=false;
 if(S.left<=0&&S.play)endGame();
}

// ---------- lifecycle ----------
function startGame(){
 clearInterval(S.iv);S.lastSp=1;S.score=0;S.left=CFG.dur;S.play=true;S.busy=false;S.sel=null;
 const bwEl0=document.querySelector('.bw');if(bwEl0)bwEl0.classList.remove('boom3'); // پاک‌سازی افکت نیمه‌کاره‌ی ۳×۳
 S.endAt=Date.now()+CFG.dur*1000; // تایمر مبتنی بر ساعت واقعی؛ با پس‌زمینه رفتن تب عقب نمی‌ماند
 initBoard();render();hud();modal('m-up',false);show('game');
 S.iv=setInterval(()=>{S.left=Math.max(0,Math.ceil((S.endAt-Date.now())/1000));hud();if(S.left<=0){clearInterval(S.iv);if(!S.busy)endGame()}},1000);
}
function endGame(){
 if(!S.play)return;S.play=false;S.earned=spinsFor(S.score);hud();
 $('fs').textContent=S.score;$('es').textContent=S.earned;modal('m-up',true);
}

// ---------- storage / OTP ----------
const getR=()=>{try{return JSON.parse(localStorage.getItem(CFG.key))||[]}catch(e){return[]}};
const saveR=r=>{try{localStorage.setItem(CFG.key,JSON.stringify(r))}catch(e){}};
const norm=s=>s.replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).trim();
function trackCode(){const a='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';let s='';for(let i=0;i<6;i++)s+=a[Math.floor(Math.random()*a.length)];return s}
function sendOtp(){
 const p=norm($('ph-in').value);$('pe').textContent='';
 if(!/^09\d{9}$/.test(p)){$('pe').textContent='لطفاً یک شماره موبایل معتبر ۱۱ رقمی (شروع با 09) وارد کنید.';return}
 S.phone=p;$('dv').textContent=CFG.otp;$('o1').style.display='none';$('o2').style.display='block';$('ot-in').value='';$('ot-in').focus();
}
function verifyOtp(){
 $('oe').textContent='';
 if(norm($('ot-in').value)!==CFG.otp){$('oe').textContent='کد تایید نادرست است. (کد آزمایشی: '+CFG.otp+')';return}
 const rs=getR();let u=rs.find(r=>r.phone===S.phone);
 if(!u){let tc;do{tc=trackCode()}while(rs.some(r=>r.trackingCode===tc)); // یکتایی کد رهگیری
  u={phone:S.phone,bestScore:S.score,spinsEarned:S.earned,spinsUsed:0,prizesWon:[],trackingCode:tc,timestamp:new Date().toISOString()};rs.push(u)}
 else if(S.score>u.bestScore){u.bestScore=S.score;if(u.spinsUsed===0)u.spinsEarned=Math.max(u.spinsEarned,S.earned)}
 saveR(rs);
 S.track=u.trackingCode;S.rem=u.spinsEarned-u.spinsUsed;S.won=[...u.prizesWon];
 if(S.rem<=0){modal('m-otp',false);summary();return}
 modal('m-otp',false);setupSpin();show('spin');
}

// ---------- wheel ----------
function drawWheel(){
 const cv=$('wc'),x=cv.getContext('2d'),n=CFG.segs.length,arc=2*Math.PI/n,cx=160,rad=cx-4,dpr=2;
 cv.width=cv.height=320*dpr;x.setTransform(dpr,0,0,dpr,0,0);x.clearRect(0,0,320,320);
 CFG.segs.forEach((s,i)=>{
  const a0=-Math.PI/2+i*arc;
  x.beginPath();x.moveTo(cx,cx);x.arc(cx,cx,rad,a0,a0+arc);x.closePath();x.fillStyle=s.color;x.fill();x.lineWidth=2;x.strokeStyle='#fff';x.stroke();
  const mid=a0+arc/2,flip=Math.cos(mid)<0;
  x.save();x.translate(cx,cx);x.rotate(mid);x.fillStyle=s.tc;x.font='bold 14px Vazirmatn,system-ui,Tahoma,sans-serif';
  if(flip){x.rotate(Math.PI);x.textAlign='left';x.fillText(s.short,-(rad-16),5)}else{x.textAlign='right';x.fillText(s.short,rad-16,5)}
  x.restore();
 });
}
function setupSpin(){
 drawWheel();S.spinning=false;$('rs').textContent=fa(S.rem);$('lr').style.display='none';
 $('b-spin').disabled=S.rem<=0;$('b-spin').textContent='بچرخون! 🎡';
}
function pick(){
 const sg=CFG.segs,rs=getR(),tot=sg.reduce((a,s)=>a+s.w,0);
 let r=Math.random()*tot,i=0;
 for(;i<sg.length;i++){if(r<sg[i].w)break;r-=sg[i].w}
 if(i>=sg.length)i=0;
 let ch=sg[i];
 if(ch.type==='cash'){
  const used=rs.reduce((a,u)=>a+u.prizesWon.filter(p=>p.id===ch.id).length,0);
  if(used>=ch.cap){const f=sg.findIndex(s=>s.id===ch.fb);if(f>-1){i=f;ch=sg[f]}}
 }
 return {i,seg:ch};
}
function spin(){
 if(S.spinning||S.rem<=0)return;
 S.spinning=true;$('b-spin').disabled=true;$('lr').style.display='none';
 const {i,seg}=pick();
 const rs=getR(),u=rs.find(r=>r.phone===S.phone);
 S.rem--;if(u)u.spinsUsed++;
 if(seg.type==='respin'){S.rem++;if(u)u.spinsEarned++}
 else{const pr={id:seg.id,title:seg.label,code:seg.code||null,type:seg.type,time:new Date().toISOString()};S.won.push(pr);if(u)u.prizesWon.push(pr)}
 saveR(rs);
 const n=CFG.segs.length,sd=360/n,center=i*sd+sd/2;
 const target=(360-center)%360,cur=((S.rot%360)+360)%360,delta=(target-cur+360)%360;
 S.rot+=360*5+delta;$('wh').style.transform='rotate('+S.rot+'deg)';
 setTimeout(()=>{
  S.spinning=false;$('rs').textContent=fa(S.rem);
  const lr=$('lr');lr.style.display='block';
  lr.textContent=seg.type==='respin'?'🎯 ایول! یک شانس چرخش مجدد برنده شدی!':'🎁 نتیجه: '+seg.label+(seg.code?' (کد: '+seg.code+')':'');
  if(S.rem>0){$('b-spin').disabled=false;$('b-spin').textContent='چرخاندن شانس بعدی 🎡'}
  else setTimeout(summary,1400);
 },4300);
}
function summary(){
 $('sm-ph').textContent=S.phone;$('sm-tr').textContent=S.track;
 const l=$('pl');l.innerHTML='';
 S.won.forEach(p=>{const li=document.createElement('li');if(p.type==='empty')li.className='e';li.textContent=p.code?p.title+' — کد: '+p.code:p.title;l.appendChild(li)});
 show('sum');
}

// ---------- admin / CSV ----------
function admin(){
 const rs=getR();$('at-n').textContent=rs.length;const tb=$('at-b');tb.innerHTML='';
 if(!rs.length){tb.innerHTML='<tr><td colspan="5">هنوز رکوردی ثبت نشده است.</td></tr>';return}
 rs.forEach(r=>{const tr=document.createElement('tr');
  [r.phone,r.bestScore,r.prizesWon.map(p=>p.title).join(' | ')||'-',r.trackingCode,new Date(r.timestamp).toLocaleString('fa-IR')].forEach(v=>{const td=document.createElement('td');td.textContent=v;tr.appendChild(td)});
  tb.appendChild(tr)});
}
function csv(){
 const rs=getR();if(!rs.length){alert('داده‌ای برای خروجی وجود ندارد.');return}
 const h=['phone','bestScore','spinsEarned','spinsUsed','prizes','trackingCode','timestamp'];
 const rows=rs.map(r=>[r.phone,r.bestScore,r.spinsEarned,r.spinsUsed,r.prizesWon.map(p=>p.code?p.title+' ('+p.code+')':p.title).join(' - '),r.trackingCode,r.timestamp]);
 const t='\ufeff'+[h,...rows].map(r=>r.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(',')).join('\n');
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([t],{type:'text/csv;charset=utf-8;'}));a.download='yalda-1405-'+Date.now()+'.csv';a.click();
}

// ---------- wiring ----------
$('b-start').onclick=startGame;$('b-re').onclick=startGame;
$('b-otp').onclick=()=>{modal('m-up',false);$('o1').style.display='block';$('o2').style.display='none';$('pe').textContent='';modal('m-otp',true)};
$('b-send').onclick=sendOtp;$('b-ver').onclick=verifyOtp;
$('b-chg').onclick=()=>{$('o1').style.display='block';$('o2').style.display='none'};
$('b-spin').onclick=spin;
$('b-copy').onclick=()=>{const t='کمپین یلدا ۱۴۰۵ روال\nکد رهگیری: '+S.track+'\nجوایز: '+S.won.map(p=>p.code?p.title+' ('+p.code+')':p.title).join('، ');
 navigator.clipboard&&navigator.clipboard.writeText(t);alert('کد رهگیری و جوایز کپی شد!')};
$('b-share').onclick=()=>{const t='من توی بازی کرش یلدا ۱۴۰۵ روال شرکت کردم! تو هم شانستو امتحان کن: https://reevaal.ir';
 if(navigator.share)navigator.share({title:'کرش یلدا ۱۴۰۵ — روال',text:t,url:'https://reevaal.ir'});
 else{navigator.clipboard&&navigator.clipboard.writeText(t);alert('متن و لینک دعوت کپی شد!')}};
$('b-adm').onclick=()=>{admin();modal('m-adm',true)};$('b-cl').onclick=()=>modal('m-adm',false);
$('b-csv').onclick=csv;
$('b-clr').onclick=()=>{if(confirm('تمام رکوردهای آزمایشی پاک شوند؟')){localStorage.removeItem(CFG.key);admin()}};
// v0.3: به‌روزرسانی فوری زمان و HUD هنگام برگشت کاربر به تب (بدون معطلی تا تیک بعدی)
document.addEventListener('visibilitychange',()=>{
 if(!S.play||!S.iv||document.visibilityState!=='visible')return;
 S.left=Math.max(0,Math.ceil((S.endAt-Date.now())/1000));hud();
 if(S.left<=0&&!S.busy){clearInterval(S.iv);endGame()}
});
