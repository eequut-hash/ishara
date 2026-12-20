/* Rafeeq — file number + clinician panel (added on top of the «خالد» version) */
(function(){
'use strict';
/* PTA_LINE_START */
const AF=[250,500,1000,2000,4000,8000], BF=[500,1000,2000,4000];
const fk=f=>f>=1000?(f/1000)+' kHz':f+' Hz';
function deg(x){return x<=25?'WNL':x<=40?'mild':x<=55?'moderate':x<=70?'moderately severe':x<=90?'severe':'profound'}
function earLine(ac,bc,masked){
  // ac: 6 values (250..8k), bc: 4 values (500..4k) or nulls; masked: bool
  if(ac.some(v=>v==null||isNaN(v)))return {line:null,note:'needs all AC thresholds'};
  const [a250,a500,a1k,a2k,a4k,a8k]=ac;
  if(ac.every(v=>v<=25))return {line:'hearing WNL',note:''};
  const pta=(a500+a1k+a2k)/3, start=deg(pta);
  const hi=[a2k,a4k,a8k];
  const two=(s,e)=>s===e?s:`${s} %CFG% to ${e}`;
  let cfg,txt,suffix='';
  if(a4k-a2k>=15&&a4k-a8k>=10){cfg='notch';const e=deg(a4k);txt=(start===e?e:`${start} to ${e}`)+' notch at 4 kHz'}
  else if((a1k+a2k)/2-a500>=15&&(a1k+a2k)/2-a4k>=15){txt=`${start} cookie-bite`}
  else if((a250+a500)/2-(a4k+a8k)/2>=15){const e=deg(Math.min(...hi));txt=two(start,e).replace('%CFG%','rising');if(start===e)txt+=' rising'}
  else if(a2k-a1k>=25||a4k-a2k>=25){const e=deg(Math.max(...hi));txt=two(start,e).replace('%CFG%','precipitously sloping');if(start===e)txt+=' precipitously sloping';if(start==='WNL')suffix=' at high frequencies'}
  else if(Math.max(...ac)-Math.min(...ac)<=15){txt=`${start} flat`}
  else {const e=deg(Math.max(...hi));txt=two(start,e).replace('%CFG%','sloping');if(start===e)txt+=' sloping';if(start==='WNL')suffix=' at high frequencies'}
  // type
  if(bc.every(v=>v==null||isNaN(v)))return {line:`${txt} ___${suffix}`,note:'needs BC thresholds before the type can be stated'};
  const acAt=[a500,a1k,a2k,a4k], gaps=bc.map((b,i)=>b==null||isNaN(b)?null:acAt[i]-b);
  const big=gaps.map((g,i)=>g!=null&&g>=15?i:-1).filter(i=>i>=0);
  if(big.length&&!masked)return {line:`${txt} ___${suffix}`,note:`needs BC masking at ${big.map(i=>fk(BF[i])).join(', ')} before the type can be stated`};
  let type='SNHL';
  if(big.length>=2){const bcv=bc.filter(v=>v!=null);const carhart=bc[2]!=null&&bc[2]>25&&bc[2]<=40&&bc.every((v,i)=>i===2||v==null||v<=25);type=(bcv.every(v=>v<=25)||carhart)?'CHL':'MHL'}
  return {line:`${txt} ${type}${suffix}`,note:''};
}
function ptaLine(ag){
  const r=earLine(ag.rAC,ag.rBC,ag.rM), l=earLine(ag.lAC,ag.lBC,ag.lM);
  if(!r.line||!l.line)return {line:'',notes:[r.line?'':'Rt: '+r.note,l.line?'':'Lt: '+l.note].filter(Boolean)};
  const line=r.line===l.line?`Bil ${r.line}`:`Rt ${r.line}; Lt ${l.line}`;
  return {line,notes:[r.note&&'Rt: '+r.note,l.note&&'Lt: '+l.note].filter(Boolean)};
}
/* PTA_LINE_END */

const $=s=>document.querySelector(s);
const ub64=s=>new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0)));
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* ---------- styles ---------- */
const css=`
body:not(.staff) .forstaff,body:not(.staff) .grid2,body:not(.staff) #vband{display:none!important}
.rfq-open{display:flex;justify-content:center;margin:6px 0}
.rfq-lnk{background:none;border:0;color:var(--mute,#56656C);text-decoration:underline;font:inherit;font-size:14px;min-height:44px;cursor:pointer}
.rfq-file{display:flex;flex-direction:column;gap:12px;max-width:460px;margin:0 auto;padding:8px 4px}
.rfq-file h2{margin:0;font-size:26px;text-align:center}.rfq-file p{margin:0;color:var(--mute,#56656C);text-align:center}
.rfq-file label{display:flex;flex-direction:column;gap:6px;font-weight:600}
.rfq-num{font:inherit;font-size:28px;letter-spacing:4px;text-align:center;direction:ltr;border:2px solid var(--line,#DCE4E5);border-radius:14px;padding:12px;background:#fff;width:100%}
.rfq-msg{min-height:1.6em;font-weight:600;margin:0;text-align:center}.rfq-bad{color:#94493F}.rfq-good{color:#476554}
.rfq-hand{display:flex;flex-direction:column;align-items:center;gap:8px;margin-top:12px;background:#fff;border-radius:20px;padding:16px;border:3px solid var(--pri,#2D5F74);color:#1D2B33;text-align:center}
.rfq-hand svg{width:min(220px,62vw);height:auto}
.rfq-big{font-size:clamp(38px,11vw,58px);font-weight:700;letter-spacing:6px;direction:ltr;line-height:1.1}
.rfq-hand code{direction:ltr;font-size:13px;color:#56656C}
#rfq{position:fixed;inset:0;z-index:60;background:#F2F5F4;overflow:auto;color:#1D2B33;font:15px/1.55 -apple-system,BlinkMacSystemFont,"Segoe UI",Arial,sans-serif}
#rfq[hidden]{display:none}
#rfq .in{max-width:980px;margin:0 auto;padding:16px max(4vw,14px) 80px;display:grid;gap:14px}
#rfq .bar{display:flex;align-items:center;gap:10px;flex-wrap:wrap}#rfq .bar b{font-size:20px;flex:1}
#rfq .card{background:#FCFDFD;border-radius:20px;box-shadow:0 1px 2px rgba(29,43,51,.06),0 10px 28px -14px rgba(29,43,51,.22);padding:18px;display:flex;flex-direction:column;gap:12px}
#rfq h2{margin:0;font-size:20px;display:flex;gap:8px;align-items:baseline;flex-wrap:wrap}
#rfq .sub{color:#56656C;margin:0;font-size:14px}
#rfq label{display:flex;flex-direction:column;gap:5px;font-weight:600}
#rfq .inp{font:inherit;border:1.5px solid #DCE4E5;border-radius:12px;padding:10px 12px;background:#fff;font-size:16px;width:100%;box-sizing:border-box}
#rfq textarea.inp{min-height:84px;resize:vertical}
#rfq .b{min-height:48px;border:0;border-radius:14px;background:#2D5F74;color:#fff;font:inherit;font-weight:700;font-size:16px;padding:8px 18px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center}
#rfq .b.g{background:#fff;color:#2D5F74;border:1.5px solid #DCE4E5}#rfq .b:disabled{opacity:.45}
#rfq .row{display:flex;gap:10px;flex-wrap:wrap}#rfq .row>.b{flex:1 1 150px}
#rfq .msg{font-weight:600;margin:0;min-height:1.4em}#rfq .bad{color:#94493F}#rfq .good{color:#476554}
#rfq .flag{background:#F5E6E2;color:#94493F;border-radius:12px;padding:10px 12px;font-weight:600}
#rfq ul.hx{margin:0;padding-left:18px}#rfq ul.hx li{margin:2px 0}#rfq ul.hx li.f{color:#94493F;font-weight:600}
#rfq .scroll{overflow-x:auto}
#rfq table.ag{width:100%;border-collapse:collapse;font-size:14px}
#rfq .ag th,#rfq .ag td{border:1px solid #DCE4E5;padding:3px;text-align:center}#rfq .ag th{background:#F3F5F5}
#rfq .ag input{width:100%;min-width:44px;border:0;background:transparent;text-align:center;font:inherit;font-size:16px;padding:8px 2px}
#rfq .chk{flex-direction:row;align-items:center;gap:8px;font-weight:500}#rfq .chk input{width:22px;height:22px}
#rfq .pta{background:#F0F6F8;border-radius:12px;padding:10px 12px;font-weight:700}#rfq .pta small{display:block;font-weight:500;color:#94493F}
#rfq .two{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:12px}
#rfq .vl{display:flex;justify-content:space-between;gap:10px;border:1px solid #DCE4E5;border-radius:12px;padding:12px;background:#fff;font:inherit;cursor:pointer;text-align:left}
#rfq .sw{overflow:hidden;border:1px solid #DCE4E5;border-radius:10px;background:#fff}
.rsheet{width:794px;transform-origin:top left;background:#fff;color:#111;font:13px/1.45 Arial,Helvetica,sans-serif;padding:0 0 18px;direction:ltr;text-align:left}
.rsheet .t{display:flex;justify-content:space-between;background:#1E3A8A;color:#fff;padding:12px 24px;font-weight:700;font-size:17px}
.rsheet .i{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;padding:12px 24px;background:#EEF1F5;border-bottom:3px solid #1E3A8A}
.rsheet .i small{display:block;color:#555;font-size:11px}.rsheet .i b{font-size:15px}
.rsheet .bx{margin:12px 24px;border:1px solid #c9ced6;border-radius:4px;padding:8px 12px}
.rsheet .h{font-weight:700;border-bottom:1px solid #c9ced6;padding-bottom:4px;margin-bottom:6px}
.rsheet .l{margin:4px 0}.rsheet .n{color:#94493F;font-size:12px}
.rsheet .c{display:grid;grid-template-columns:1fr 1fr;gap:14px;padding:0 24px}
.rsheet .bd{background:#1E3A8A;color:#fff;font-weight:700;text-align:center;padding:4px;font-size:13px}
.rsheet .lg{display:flex;flex-wrap:wrap;gap:16px;justify-content:center;padding:8px 24px;font-weight:700;font-size:12px}
.rsheet .ft{text-align:center;color:#666;font-size:11px;padding-top:4px}`;
const st=document.createElement('style');st.textContent=css;document.head.append(st);

/* ---------- storage: this device only ---------- */
const mem={v:new Map(),m:new Map()};let db=null;
const dbReady=new Promise(r=>{try{const q=indexedDB.open('rafeeq-clinic',1);q.onupgradeneeded=()=>{const d=q.result;d.createObjectStore('visits',{keyPath:'id'});d.createObjectStore('meta')};q.onsuccess=()=>{db=q.result;r()};q.onerror=()=>r()}catch(e){r()}});
function tx(s,mode,fn){return new Promise((res,rej)=>{try{const t=db.transaction(s,mode),r=fn(t.objectStore(s));t.oncomplete=()=>res(r instanceof IDBRequest?r.result:undefined);t.onerror=()=>rej(t.error)}catch(e){rej(e)}})}
const getM=async k=>{await dbReady;return db?tx('meta','readonly',s=>s.get(k)):mem.m.get(k)};
const setM=async(k,v)=>{await dbReady;return db?tx('meta','readwrite',s=>s.put(v,k)):mem.m.set(k,v)};
const putV=async v=>{await dbReady;return db?tx('visits','readwrite',s=>s.put(v)):mem.v.set(v.id,v)};
const allV=async()=>{await dbReady;return (db?await tx('visits','readonly',s=>s.getAll()):[...mem.v.values()])||[]};
const getV=async id=>{await dbReady;return db?tx('visits','readonly',s=>s.get(id)):mem.v.get(id)};
const delV=async id=>{await dbReady;return db?tx('visits','readwrite',s=>s.delete(id)):mem.v.delete(id)};
const clearV=async()=>{await dbReady;return db?tx('visits','readwrite',s=>s.clear()):mem.v.clear()};
async function purge(){const d=(await getM('keepDays'))||30,c=Date.now()-d*864e5;for(const v of await allV())if(v.created<c)await delV(v.id)}

/* ---------- patient side: file number at start, file number + QR at the end ---------- */
let FILE='',AGE='';
function askFile(next){
  const pt=document.getElementById('pt'),stage=document.getElementById('stage');FILE='';AGE='';
  const stp=document.getElementById('stepTxt');if(stp)stp.textContent='رقم الملف';const pb=document.getElementById('pback');if(pb)pb.hidden=true;
  stage.className='stage nov';
  stage.innerHTML=`<div class="rfq-file"><h2>اكتب رقم ملفك</h2><p>تلقاه في ورقة الموعد أو رسالة المستشفى. أرقام بس.</p>
<label>رقم الملف<input id="rfqF1" class="rfq-num" inputmode="numeric" autocomplete="off" maxlength="12"></label>
<label>اكتبه مرة ثانية للتأكيد<input id="rfqF2" class="rfq-num" inputmode="numeric" autocomplete="off" maxlength="12"></label>
<label>عمرك<input id="rfqAge" class="rfq-num" inputmode="numeric" maxlength="3" style="font-size:22px"></label>
<p id="rfqFm" class="rfq-msg" aria-live="polite"></p>
<button class="btn" id="rfqGo" disabled>التالي</button></div>`;
  pt.classList.add('on');pt.scrollTop=0;
  const f1=$('#rfqF1'),f2=$('#rfqF2'),ag=$('#rfqAge'),go=$('#rfqGo'),fm=$('#rfqFm');
  const chk=()=>{[f1,f2,ag].forEach(e=>e.value=e.value.replace(/\D/g,''));const ok=/^\d{3,12}$/.test(f1.value)&&f1.value===f2.value;
    fm.className='rfq-msg '+(ok?'rfq-good':'rfq-bad');fm.textContent=f2.value?(ok?'الرقمين متطابقين ✓':'الرقمين مو متطابقين'):'';go.disabled=!(ok&&ag.value)};
  [f1,f2,ag].forEach(e=>e.addEventListener('input',chk));
  go.onclick=()=>{FILE=f1.value;AGE=ag.value;next(FILE,AGE)};
  setTimeout(()=>f1.focus(),50);
}
function handoff(url,code,qr){
  const u=url+(FILE?'&f='+encodeURIComponent(FILE)+'&a='+encodeURIComponent(AGE):'');
  return `<span class="rfq-hand"><span>${qr(u)}</span>${FILE?`<span class="rfq-big">${esc(FILE)}</span><span>رقم ملفك</span>`:''}<b>اعرض هذي الشاشة على الأخصائي</b><code>${esc(code)}</code></span>`;
}

/* ---------- clinician sign-in ---------- */
const PIN={salt:'rfq-7c1e9a',hash:'b4bd20da7468603c0ba21be923a09823d1c92fbd5b5c51df8ff8b334ecb9ff04'};
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
const hashPw=async p=>hex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(PIN.salt+':'+p)));
let authed=false,idle=null,PEND=null;
function bump(){if(!authed)return;clearTimeout(idle);idle=setTimeout(()=>{logout();go('login',{msg:'Signed out after 15 minutes of no activity.'})},15*60e3)}
['pointerdown','keydown'].forEach(e=>addEventListener(e,bump,true));
function logout(){authed=false;clearTimeout(idle);document.body.classList.remove('staff');stopCam()}

/* ---------- QR scanning ---------- */
let scanP=null;const loadScan=()=>scanP||(scanP=new Promise((r,j)=>{const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/html5-qrcode/2.3.8/html5-qrcode.min.js';s.onload=r;s.onerror=j;document.body.append(s)}));
async function decodeImg(f){try{if('BarcodeDetector'in window){const r=await new BarcodeDetector({formats:['qr_code']}).detect(await createImageBitmap(f));if(r[0])return r[0].rawValue}}catch(e){}
  try{await loadScan();let h=$('#rfqTmp');if(!h){h=document.createElement('div');h.id='rfqTmp';h.hidden=true;document.body.append(h)}const s=new Html5Qrcode('rfqTmp');const t=await s.scanFile(f,false);s.clear();return t}catch(e){return null}}
let cam=null;
async function startCam(){const box=$('#rfqReader');if(!box)return;box.style.display='block';
  try{await loadScan();cam=new Html5Qrcode('rfqReader');await cam.start({facingMode:'environment'},{fps:10,qrbox:{width:230,height:230}},t=>gotText(t),()=>{})}
  catch(e){box.style.display='none';cam=null;go('home',{msg:'Camera is not available. Use a photo of the QR, or type the code or file number.'})}}
function stopCam(){if(cam){const c=cam;cam=null;c.stop().then(()=>c.clear()).catch(()=>{})}}

/* ---------- visits ---------- */
async function visitFromCode(code,texts,f,a){
  const r=window.decodeSession(code,texts||[]);if(r.err)return {err:r.err};
  const lines=r.lines.filter(l=>!/^Recorded:/.test(l.s));
  const vt=/hearing aid/i.test(lines[0]?.s||'')?'ha':'pta';
  const id=(f||'nofile')+'-'+r.code;let v=await getV(id);
  if(!v){v={id,file:f||'',age:a||'',vt,code:r.code,created:Date.now(),lines,find:{},report:''};await putV(v)}
  return {v};
}
async function gotText(t){stopCam();t=String(t||'').trim();
  let P=null;const hi=t.indexOf('#c=');if(hi>=0)P=new URLSearchParams(t.slice(hi+1));
  if(P){const tx=(()=>{try{return P.get('t')?JSON.parse(ub64(P.get('t'))):[]}catch(e){return []}})();
    const r=await visitFromCode(P.get('c')||'',tx,P.get('f')||'',P.get('a')||'');return r.err?go('home',{msg:r.err}):go('visit',{v:r.v})}
  const n=t.replace(/[\s-]/g,'');if(/^\d{3,12}$/.test(n))return openFile(n);
  if(/[A-Za-z]/.test(n)){const r=await visitFromCode(n,[],'','');return r.err?go('home',{msg:r.err}):go('visit',{v:r.v})}
  go('home',{msg:"Couldn't read that QR. Try again, or type the code or file number."});
}
async function openFile(f){const vs=(await allV()).filter(v=>v.file===f).sort((a,b)=>b.created-a.created);
  if(!vs.length)return go('home',{msg:'No visit with this file number on this device yet. Scan the patient\u2019s QR first.',q:f});
  if(vs.length===1)return go('visit',{v:vs[0]});go('list',{file:f,vs})}

/* ---------- report pieces ---------- */
const fmt=t=>new Date(t).toLocaleString('en-GB',{year:'numeric',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'});
const hxLines=v=>v.lines.filter(l=>l.k!=='h'&&l.k!=='r'&&!/^(File number|Age):/.test(l.s)&&!/^\(session not finished/.test(l.s));
const flagsOf=v=>[...new Set(v.lines.filter(l=>l.k==='f'&&!/^Patient wrote/.test(l.s)&&!/^\(session/.test(l.s)).map(l=>l.s))];
const vtName=v=>v.vt==='ha'?'Hearing aid programming':'Hearing assessment (PTA)';
function report(v){const c=v.find||{},f=flagsOf(v),L=[];
  L.push(`Patient: File ${v.file||'—'}${v.age?`, Age ${v.age}`:''}`,`Visit: ${vtName(v)}, ${fmt(v.created)}`,'','Case history:');
  hxLines(v).forEach(l=>L.push('- '+l.s));
  L.push('',`Red flags: ${f.join('; ')||'None reported'}`,'',`Otoscopy: ${c.oto||'Not documented'}`,`Tympanometry: ${c.tymp||'Not documented'}`,`PTA: ${c.pta||'Not documented'}`);
  if(c.ptaNotes&&c.pta)L.push(c.ptaNotes);if(c.notes)L.push('',`Plan: ${c.notes}`);return L.join('\n')}
const FQ=[125,250,500,750,1000,1500,2000,3000,4000,6000,8000],MAJ=[125,250,500,1000,2000,4000,8000];
function chartSvg(side,ag){const W=360,H=356,x0=44,x1=348,y0=26,y1=318,col=side==='r'?'#C0392B':'#1F4FA8';
  const fx=f=>x0+(Math.log2(f/125)/6)*(x1-x0),fy=d=>y0+((d+10)/130)*(y1-y0);
  let g='';for(let d=-10;d<=120;d+=10)g+=`<line x1="${x0}" y1="${fy(d)}" x2="${x1}" y2="${fy(d)}" stroke="#d9dde3" stroke-width="${d===0?1.4:.8}"/><text x="${x0-6}" y="${fy(d)+4}" font-size="11" text-anchor="end" fill="#333">${d}</text>`;
  FQ.forEach(f=>{const mj=MAJ.includes(f),lb=f>=1000?f/1000+'k':f;g+=`<line x1="${fx(f)}" y1="${y0}" x2="${fx(f)}" y2="${y1}" stroke="#d9dde3" stroke-width=".8" ${mj?'':'stroke-dasharray="3 3"'}/>`+(mj?`<text x="${fx(f)}" y="${y0-8}" font-size="11" text-anchor="middle" fill="#333">${lb}</text>`:`<text x="${fx(f)}" y="${y1+14}" font-size="10" text-anchor="middle" fill="#666">${lb}</text>`)});
  const ac=(side==='r'?ag.rAC:ag.lAC)||[],bc=(side==='r'?ag.rBC:ag.lBC)||[],m=side==='r'?ag.rM:ag.lM,AQ=[250,500,1000,2000,4000,8000],BQ=[500,1000,2000,4000];
  const pts=AQ.map((f,i)=>ac[i]==null?null:[fx(f),fy(ac[i])]);let ln='',pv=null;pts.forEach(p=>{if(p&&pv)ln+=`<line x1="${pv[0]}" y1="${pv[1]}" x2="${p[0]}" y2="${p[1]}" stroke="${col}" stroke-width="1.6"/>`;if(p)pv=p});
  const sy=pts.map(p=>!p?'':side==='r'?`<circle cx="${p[0]}" cy="${p[1]}" r="5.5" fill="#fff" stroke="${col}" stroke-width="2"/>`:`<path d="M${p[0]-5} ${p[1]-5}l10 10M${p[0]+5} ${p[1]-5}l-10 10" stroke="${col}" stroke-width="2.2"/>`).join('');
  const bs=BQ.map((f,i)=>{if(bc[i]==null)return '';const x=fx(f)+(side==='r'?-12:12),y=fy(bc[i]);
    if(side==='r')return m?`<path d="M${x+4} ${y-7}h-6v14h6" fill="none" stroke="${col}" stroke-width="2"/>`:`<path d="M${x+4} ${y-6}l-8 6 8 6" fill="none" stroke="${col}" stroke-width="2"/>`;
    return m?`<path d="M${x-4} ${y-7}h6v14h-6" fill="none" stroke="${col}" stroke-width="2"/>`:`<path d="M${x-4} ${y-6}l8 6-8 6" fill="none" stroke="${col}" stroke-width="2"/>`}).join('');
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" xmlns="http://www.w3.org/2000/svg" font-family="Arial,sans-serif"><rect x="${x0}" y="${y0}" width="${x1-x0}" height="${y1-y0}" fill="#fff" stroke="${col}" stroke-width="1.6"/>${g}<text x="12" y="${(y0+y1)/2}" font-size="11" fill="#333" transform="rotate(-90 12 ${(y0+y1)/2})" text-anchor="middle">Hearing level (dB HL)</text>${ln}${sy}${bs}<text x="${(x0+x1)/2}" y="${H-4}" font-size="11" text-anchor="middle" fill="${col}">Frequency (Hz) ${side==='r'?'Right':'Left'}</text></svg>`}
function sheet(v){const c=v.find||{},ag=c.ag||{},d=new Date(v.created),ds=`${String(d.getDate()).padStart(2,'0')}/${String(d.getMonth()+1).padStart(2,'0')}/${d.getFullYear()}`;
  const hx=hxLines(v).map(l=>l.s).join('; '),fl=flagsOf(v).join('; ')||'None reported';
  return `<div class="rsheet" id="rfqSheet"><div class="t"><span>Audiology Report</span><span>Audiology Clinic</span></div>
<div class="i"><div><small>Medical record number</small><b>${esc(v.file||'—')}</b></div><div><small>Age</small><b>${esc(v.age||'—')}</b></div><div><small>Report date</small><b>${ds}</b></div><div><small>Tester</small><b>${esc(c.tester||'—')}</b></div></div>
<div class="bx"><div class="h">Report Comments</div>
<div class="l"><b>Assessment result:</b> <b>${esc(c.pta||'—')}</b></div>${c.ptaNotes&&c.pta?`<div class="l n">${esc(c.ptaNotes)}</div>`:''}
<div class="l"><b>Otoscopy:</b><br>Rt: ${esc(c.otoR||'—')}<br>Lt: ${esc(c.otoL||'—')}</div>
<div class="l"><b>Tympanometry:</b><br>Rt: ${esc(c.tymR||'—')}<br>Lt: ${esc(c.tymL||'—')}</div>
<div class="l"><b>Case history:</b> ${esc(hx||'—')}</div><div class="l"><b>Red flags:</b> ${esc(fl)}</div>${c.notes?`<div class="l"><b>Plan:</b> ${esc(c.notes)}</div>`:''}</div>
<div class="c"><div><div class="bd">RIGHT ${ds}</div>${chartSvg('r',ag)}</div><div><div class="bd">LEFT ${ds}</div>${chartSvg('l',ag)}</div></div>
<div class="lg"><span style="color:#C0392B">O Right AC</span><span style="color:#1F4FA8">X Left AC</span><span style="color:#C0392B">&lt; Right BC · [ masked</span><span style="color:#1F4FA8">&gt; Left BC · ] masked</span></div>
<div class="ft">${vtName(v)} · Rafeeq</div></div>`}
function fitSheet(){const w=$('#rfqSw'),s=$('#rfqSheet');if(!w||!s)return;const k=Math.min(1,w.clientWidth/794);s.style.transform=`scale(${k})`;w.style.height=(s.offsetHeight*k)+'px'}
addEventListener('resize',fitSheet);
const libs={};const lib=u=>libs[u]||(libs[u]=new Promise((r,j)=>{const s=document.createElement('script');s.src=u;s.onload=r;s.onerror=j;document.body.append(s)}));
async function savePdf(){const v=S.v;S.busy=1;S.pdf='';S.pdfBad=0;re();
  try{await lib('https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js');await lib('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js');
    const host=document.createElement('div');host.style.cssText='position:fixed;left:-10000px;top:0;width:794px';host.innerHTML=sheet(v);document.body.append(host);
    const cv=await html2canvas(host.firstElementChild,{scale:2,backgroundColor:'#ffffff'});host.remove();
    const pdf=new window.jspdf.jsPDF({unit:'pt',format:'a4'}),pw=pdf.internal.pageSize.getWidth(),ph=pdf.internal.pageSize.getHeight();
    let w=pw,h=cv.height*pw/cv.width;if(h>ph){h=ph;w=cv.width*ph/cv.height}
    pdf.addImage(cv.toDataURL('image/jpeg',0.92),'JPEG',(pw-w)/2,0,w,h);const blob=pdf.output('blob');
    const d=new Date(v.created),name=`Audiology_${v.file||'visit'}_${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}.pdf`;
    const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);S.pdf='Saved ✓ — '+name}
  catch(e){S.pdf='Visit saved, but the PDF could not be made. Try again.';S.pdfBad=1}
  S.busy=0;re()}

/* ---------- panel ---------- */
const root=document.createElement('div');root.id='rfq';root.hidden=true;root.dir='ltr';root.lang='en';document.body.append(root);
let S={sc:'login'};
function go(sc,x={}){S={sc,...x};root.hidden=false;render();root.scrollTop=0}
function re(){const y=root.scrollTop;render();root.scrollTop=y}
const AFl=['250','500','1k','2k','4k','8k'];
const V={
login:()=>`<div class="card" style="max-width:420px;margin:8vh auto 0;width:100%"><h2>Clinician sign-in</h2><label>Clinician code<input id="rfqPw" class="inp" type="password" inputmode="numeric" autocomplete="off"></label>
<p class="msg bad">${esc(S.msg||'')}</p><div class="row"><button class="b g" data-a="close">Back</button><button class="b" data-a="login">Sign in</button></div></div>`,
home:()=>`<div class="card"><h2>Open a visit</h2><p class="sub">Scan the QR on the patient's phone. You can also type the code under the QR, or a file number already opened on this device.</p>
<button class="b" data-a="cam">Scan QR with camera</button><div id="rfqReader" style="display:none;border-radius:14px;overflow:hidden"></div>
<label class="b g" style="flex-direction:row">Or choose a photo of the QR<input id="rfqScan" type="file" accept="image/*" hidden></label>
<label>Code or file number<input id="rfqQ" class="inp" dir="ltr" autocomplete="off" value="${esc(S.q||'')}"></label><p class="msg bad">${esc(S.msg||'')}</p><button class="b" data-a="open">Open</button></div>
<div class="card"><h2>Recent visits on this device</h2>${S.recent?.length?S.recent.map(v=>`<button class="vl" data-a="visit" data-k="${esc(v.id)}"><span>File ${esc(v.file||'—')} · ${v.vt==='ha'?'Hearing aid':'PTA'}</span><span>${esc(fmt(v.created))}</span></button>`).join(''):'<p class="sub">None yet.</p>'}</div>
<div class="card"><h2>Settings</h2><label>Keep visits for (days)<input id="rfqKeep" class="inp" type="number" min="1" max="365" value="${S.keep||30}"></label>
<div class="row"><button class="b g" data-a="keep">Save</button><button class="b g" data-a="clear" style="color:#94493F">${S.cc?'Sure? Tap again':'Clear all visits'}</button></div><p class="msg good">${esc(S.info||'')}</p></div>`,
list:()=>`<div class="card"><h2>Visits for file ${esc(S.file)}</h2>${S.vs.map(v=>`<button class="vl" data-a="visit" data-k="${esc(v.id)}"><span>${v.vt==='ha'?'Hearing aid programming':'Hearing assessment'}</span><span>${esc(fmt(v.created))}</span></button>`).join('')}<button class="b g" data-a="home">Back</button></div>`,
visit:()=>{const v=S.v,c=v.find||{},ag=c.ag||{},f=flagsOf(v),dis=c.dis||{};
  const cell=(id,vals,i)=>`<input inputmode="numeric" id="${id}${i}" value="${esc(vals?.[i]??'')}" aria-label="${id} ${i}">`;
  const row=(id,lab,n,vals)=>`<tr><th>${lab}</th>${Array.from({length:6},(_,i)=>(n===4&&(i===0||i===5))?'<td></td>':`<td>${cell(id,vals,n===4?i-1:i)}</td>`).join('')}</tr>`;
  return `<div class="card"><h2>File ${esc(v.file||'—')}${v.age?`<span class="sub">Age ${esc(v.age)}</span>`:''}</h2><p class="sub">${vtName(v)} · ${esc(fmt(v.created))}</p>
${f.length?`<div class="flag">Red flags: ${esc(f.join('; '))}</div>`:''}
<b>Case history (patient answers)</b><ul class="hx">${hxLines(v).map(l=>`<li class="${l.k==='f'?'f':''}">${esc(l.s)}</li>`).join('')||'<li>—</li>'}</ul></div>
<div class="card"><h2>Audiogram</h2><p class="sub">Type the thresholds in dB HL. You can photograph the audiogram to keep it beside the table while you type.</p>
<label class="b g" style="flex-direction:row">Photograph audiogram<input id="rfqImg" type="file" accept="image/*" capture="environment" hidden></label>
${S.img?`<img src="${S.img}" alt="Audiogram photo" style="width:100%;max-height:420px;object-fit:contain;border-radius:12px;border:1px solid #DCE4E5;background:#fff">`:''}
<div class="scroll"><table class="ag"><thead><tr><th></th>${AFl.map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>
${row('rA','Rt AC',6,ag.rAC)}${row('rB','Rt BC',4,ag.rBC)}${row('lA','Lt AC',6,ag.lAC)}${row('lB','Lt BC',4,ag.lBC)}</tbody></table></div>
<div class="row"><label class="chk"><input type="checkbox" id="rfqRM" ${ag.rM?'checked':''}> Rt BC masked</label><label class="chk"><input type="checkbox" id="rfqLM" ${ag.lM?'checked':''}> Lt BC masked</label></div>
${S.img?`<label class="chk" style="font-weight:700"><input type="checkbox" id="rfqOk" ${c.agOk?'checked':''}> Double check: I compared every value with the photo</label>`:''}
<button class="b" data-a="pta">Write PTA line</button>
${c.pta||c.ptaNotes?`<div class="pta">${esc(c.pta||'')}${c.ptaNotes?`<small>${esc(c.ptaNotes).replace(/\n/g,'<br>')}</small>`:''}</div>`:''}</div>
<div class="card"><h2>Findings &amp; report</h2>
<div class="two"><label>Otoscopy — Rt<input id="rfqOR" class="inp" value="${esc(c.otoR)}" placeholder="e.g. wax semi occluded"></label><label>Otoscopy — Lt<input id="rfqOL" class="inp" value="${esc(c.otoL)}" placeholder="e.g. clear"></label>
<label>Tympanometry — Rt<input id="rfqTR" class="inp" value="${esc(c.tymR)}" placeholder="e.g. Type A"></label><label>Tympanometry — Lt<input id="rfqTL" class="inp" value="${esc(c.tymL)}"></label></div>
<label>Tester<input id="rfqTester" class="inp" value="${esc(c.tester??S.tester??'')}" placeholder="Clinician name"></label>
<label>PTA<input id="rfqPta" class="inp" value="${esc(c.pta)}"></label>
<label>Additions / plan<textarea id="rfqNotes" class="inp" placeholder="e.g. Recommend HA fitting, review in 3 months">${esc(c.notes)}</textarea></label>
<button class="b" data-a="gen">Write report</button>
<label>Report<textarea id="rfqRep" class="inp" style="min-height:260px">${esc(v.report||'')}</textarea></label>
<p class="msg good" aria-live="polite">${esc(S.info||'')}</p></div>
<div class="card"><h2>Report preview</h2><p class="sub">This is the PDF. Save stores the visit on this device and downloads the PDF.</p>
<div class="sw" id="rfqSw">${sheet(v)}</div><p class="msg ${S.pdfBad?'bad':'good'}" aria-live="polite">${esc(S.pdf||'')}</p>
<div class="row"><button class="b" data-a="save" ${S.busy?'disabled':''}>${S.busy?'Making PDF…':'Save &amp; download PDF'}</button><button class="b g" data-a="copy">Copy for EMR</button></div>
<button class="b g" data-a="home">Back to visits</button></div>`},
};
function render(){const top=`<div class="bar"><b>Rafeeq · Clinician</b>${authed?`<button class="b g" data-a="close">Rafeeq tools</button><button class="b g" data-a="logout">Sign out</button>`:''}</div>`;
  root.innerHTML=`<div class="in">${top}${(V[S.sc]||V.login)()}</div>`;fitSheet();if(S.sc==='login')setTimeout(()=>$('#rfqPw')?.focus(),30)}
const num=id=>{const x=$('#'+id)?.value.trim();return x===''||x==null||isNaN(Number(x))?null:Number(x)};
function readV(){const v=S.v;if(!v||!$('#rfqOR'))return;const c=v.find=v.find||{};const g=id=>$('#'+id).value.trim(),lr=(r,l)=>r||l?`Rt: ${r||'—'}; Lt: ${l||'—'}`:'';
  c.ag={rAC:[0,1,2,3,4,5].map(i=>num('rA'+i)),lAC:[0,1,2,3,4,5].map(i=>num('lA'+i)),rBC:[0,1,2,3].map(i=>num('rB'+i)),lBC:[0,1,2,3].map(i=>num('lB'+i)),rM:$('#rfqRM').checked,lM:$('#rfqLM').checked};
  Object.assign(c,{otoR:g('rfqOR'),otoL:g('rfqOL'),tymR:g('rfqTR'),tymL:g('rfqTL'),tester:g('rfqTester'),pta:g('rfqPta'),notes:$('#rfqNotes').value.trim()});
  c.oto=lr(c.otoR,c.otoL);c.tymp=lr(c.tymR,c.tymL);if($('#rfqOk'))c.agOk=$('#rfqOk').checked;v.report=$('#rfqRep').value;if(c.tester){S.tester=c.tester;setM('tester',c.tester)}}
async function home(x={}){go('home',{keep:(await getM('keepDays'))||30,recent:(await allV()).sort((a,b)=>b.created-a.created).slice(0,8),...x})}
root.addEventListener('keydown',e=>{if(e.key!=='Enter')return;if(e.target.id==='rfqPw'){e.preventDefault();act('login')}if(e.target.id==='rfqQ'){e.preventDefault();act('open')}});
root.addEventListener('change',async e=>{const t=e.target,f=t.files?.[0];if(!f)return;
  if(t.id==='rfqScan'){const txt=await decodeImg(f);return gotText(txt||'')}
  if(t.id==='rfqImg'){readV();if(S.img)URL.revokeObjectURL(S.img);S.img=URL.createObjectURL(f);if(S.v.find)S.v.find.agOk=false;re()}});
root.addEventListener('click',e=>{const b=e.target.closest('button[data-a]');if(b)act(b.dataset.a,b.dataset.k)});
async function act(a,k){
  if(a==='close'){stopCam();root.hidden=true;return}
  if(a==='login'){const lk=(await getM('lock'))||{f:0,u:0};if(Date.now()<lk.u)return go('login',{msg:`Too many tries. Try again in ${Math.ceil((lk.u-Date.now())/60e3)} min.`});
    if(await hashPw($('#rfqPw').value)===PIN.hash){await setM('lock',{f:0,u:0});authed=true;document.body.classList.add('staff');bump();S.tester=(await getM('tester'))||'';await purge();
      if(PEND){const p=PEND;PEND=null;const r=await visitFromCode(p.c,p.t,p.f,p.a);return r.err?home({msg:r.err}):go('visit',{v:r.v,tester:S.tester})}return home()}
    const f=lk.f+1;await setM('lock',f>=5?{f:0,u:Date.now()+5*60e3}:{f,u:0});return go('login',{msg:f>=5?'5 wrong tries. Locked for 5 minutes.':`Wrong code. ${5-f} tries left.`})}
  if(!authed)return go('login',{msg:'Please sign in.'});
  const t=S.tester;
  switch(a){
  case 'logout':logout();return go('login',{});
  case 'home':stopCam();if(S.img)URL.revokeObjectURL(S.img);return home({tester:t});
  case 'cam':return startCam();
  case 'open':return gotText($('#rfqQ').value);
  case 'visit':return go('visit',{v:await getV(k),tester:t});
  case 'keep':{const n=Math.min(365,Math.max(1,parseInt($('#rfqKeep').value)||30));await setM('keepDays',n);await purge();return home({info:`Visits are kept for ${n} days.`})}
  case 'clear':if(!S.cc){S.cc=1;S.info='';return re()}await clearV();return home({info:'All visits cleared from this device.'});
  case 'pta':{readV();const c=S.v.find;if(S.img&&!c.agOk){c.pta='';c.ptaNotes='Tick the double check first: compare every value with the photo.';return re()}
    const r=ptaLine(c.ag);c.pta=r.line||'';c.ptaNotes=r.notes.join('\n')||(r.line?'':'Fill AC thresholds for both ears.');return re()}
  case 'gen':readV();S.v.report=report(S.v);await putV(S.v);S.info='Report written. Edit it if needed.';return re();
  case 'save':readV();await putV(S.v);return savePdf();
  case 'copy':readV();try{await navigator.clipboard.writeText(S.v.report||report(S.v));S.info='Copied ✓'}catch(e){S.info="Couldn't copy. Select the report text and copy it."}return re();
  }
}

/* ---------- entry points ---------- */
function addEntry(){const fb=document.getElementById('fbOpen');if(!fb||document.getElementById('rfqEntry'))return;
  const w=document.createElement('div');w.className='rfq-open';w.innerHTML='<button class="rfq-lnk" id="rfqEntry">دخول الأخصائي</button>';fb.before(w);
  w.firstChild.onclick=()=>authed?home():go('login',{});
  const fs=document.querySelector('.forstaff');if(fs){const b=document.createElement('button');b.className='rfq-lnk';b.textContent='لوحة الأخصائي (Clinician panel)';b.onclick=()=>home();fs.after(b);b.classList.add('forstaff')}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',addEntry);else addEntry();
// a scanned patient QR opened in the camera app: ask for the code first, then open the visit
function fromHash(c,t,f,a){PEND={c,t,f,a};if(authed){const p=PEND;PEND=null;visitFromCode(p.c,p.t,p.f,p.a).then(r=>r.err?home({msg:r.err}):go('visit',{v:r.v}));return}go('login',{msg:'Sign in to open this visit.'})}
window.RFQ={askFile,handoff,fromHash};
})();
