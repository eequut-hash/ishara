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
#rfq{position:fixed;inset:0;z-index:1000;background:#F2F5F4;overflow:auto;color:#1D2B33;font:15px/1.55 -apple-system,BlinkMacSystemFont,"Segoe UI",Arial,sans-serif}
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
#rfq .fx{display:flex;flex-direction:column;gap:10px;border:1px solid #DCE4E5;border-radius:14px;padding:12px}#rfq #rfqFx{display:grid;gap:12px}
#rfq .fxh{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap}#rfq .seg{display:inline-flex;border:1.5px solid #DCE4E5;border-radius:12px;overflow:hidden}
#rfq .seg button{border:0;background:#fff;font:inherit;font-weight:600;min-height:44px;min-width:56px;cursor:pointer}#rfq .seg button[aria-pressed=true]{background:#2D5F74;color:#fff}
#rfq .chips{display:flex;flex-wrap:wrap;gap:8px}#rfq .chips button{font:inherit;font-size:15px;min-height:44px;padding:6px 14px;border:1.5px solid #DCE4E5;border-radius:999px;background:#fff;cursor:pointer}#rfq .chips.wg{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}#rfq .chips.wg.w3{grid-template-columns:repeat(3,minmax(0,1fr))}#rfq .chips.wg button{border-radius:12px;padding:6px 8px;line-height:1.25;text-align:center}#rfq .chips.wg.dg button:last-child{grid-column:1/-1}#rfq .wl{margin:4px 0 -4px;font-size:13px;font-weight:600;color:#56676d}@media(min-width:700px){#rfq .chips.wg{grid-template-columns:repeat(4,auto)}#rfq .chips.wg.w3{grid-template-columns:repeat(3,minmax(0,1fr))}#rfq .chips.wg.dg{grid-template-columns:repeat(7,auto)}#rfq .chips.wg.cf{grid-template-columns:repeat(6,auto)}#rfq .chips.wg.dg button:last-child{grid-column:auto}}#rfq .chips button[aria-pressed=true]{background:#E3EEF2;border-color:#2D5F74;color:#1F4656;font-weight:700}
#rfq #rfqX{display:grid;gap:12px}#rfq .three{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}#rfq .duo{grid-template-columns:repeat(2,minmax(0,1fr))}#rfq #rfqX label{font-size:14px;justify-content:flex-end}#rfq select.inp{min-height:46px}
#rfq .xr{display:grid;grid-template-columns:30px 54px repeat(2,minmax(0,1fr));gap:8px;align-items:end}#rfq .xr.wrs{grid-template-columns:30px 54px repeat(3,minmax(0,1fr))}#rfq .xr>b{align-self:end;line-height:46px}#rfq .nr{font:inherit;font-weight:700;height:46px;border:1.5px solid #DCE4E5;border-radius:12px;background:#fff;cursor:pointer}#rfq .nr[aria-pressed=true]{background:#2D5F74;border-color:#2D5F74;color:#fff}#rfq .xr .inp:disabled{background:#EEF1F2}#rfq .ua{color:#1F4656;font-size:16px}#rfq .aidbox{border:2px solid #2D5F74;background:#F3F8FA}#rfq .aidbox>.fxh:first-child b{font-size:18px}#rfq .aidbox>.ua{border-top:1.5px solid #C9D8DD;padding-top:12px}#rfq .aidbox .fxo{background:#E3EEF2}
#rfq .pc{display:grid;gap:10px;border:1.5px solid #C9D8DD;border-radius:12px;padding:12px;background:#fff}#rfq .rm{border:0;background:none;color:#94493F;font:inherit;font-weight:600;min-height:44px;cursor:pointer}
#rfq .nm{display:flex;gap:8px}#rfq .nm .b{min-width:64px;padding:8px}
#rfq .fxo{margin:0;background:#F0F6F8;border-radius:10px;padding:8px 12px;font-weight:600;font-size:15px}
#rfq .vl{display:flex;justify-content:space-between;gap:10px;border:1px solid #DCE4E5;border-radius:12px;padding:12px;background:#fff;font:inherit;cursor:pointer;text-align:left}
#rfq .sw{overflow:hidden;border:1px solid #DCE4E5;border-radius:10px;background:#fff}
.cit{width:100%;border-collapse:collapse}.cit th{text-align:left;padding:4px 8px 4px 0;font-size:14px;white-space:nowrap}.cit td{padding:3px}.cit .inp{width:100%}
.rsheet{width:794px;transform-origin:top left;background:#fff;color:#111;font:13px/1.45 Arial,Helvetica,sans-serif;padding:0 0 18px;direction:ltr;text-align:left}
.rsheet .t{display:flex;justify-content:space-between;background:#1E3A8A;color:#fff;padding:12px 24px;font-weight:700;font-size:17px}
.rsheet .i{display:grid;grid-template-columns:repeat(2,1fr);gap:8px;padding:12px 24px;background:#EEF1F5;border-bottom:3px solid #1E3A8A}
.rsheet .i small{display:block;color:#555;font-size:11px}.rsheet .i b{font-size:15px}
.rsheet .bx{margin:12px 24px;border:1px solid #c9ced6;border-radius:4px;padding:8px 12px}
.rsheet .h{font-weight:700;border-bottom:1px solid #c9ced6;padding-bottom:4px;margin-bottom:6px}
.rsheet .tx{padding:24px 32px;font-size:15px;line-height:1.6}.rsheet .gap{height:12px}.rsheet .l{margin:2px 0}.rsheet .n{color:#94493F;font-size:12px}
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
<p id="rfqFm" class="rfq-msg" aria-live="polite"></p>
<button class="btn" id="rfqGo" disabled>التالي</button></div>`;
  pt.classList.add('on');pt.scrollTop=0;
  const f1=$('#rfqF1'),go=$('#rfqGo'),fm=$('#rfqFm');
  const chk=()=>{f1.value=f1.value.replace(/\D/g,'');const ok=/^\d{3,12}$/.test(f1.value);
    fm.className='rfq-msg '+(ok?'rfq-good':'rfq-bad');fm.textContent='';go.disabled=!ok};
  f1.addEventListener('input',chk);f1.addEventListener('keydown',e=>{if(e.key==='Enter'&&!go.disabled)go.click()});
  go.onclick=()=>{FILE=f1.value;AGE='';next(FILE,'')};
  setTimeout(()=>f1.focus(),50);
}
function handoff(url,code,qr){
  const u=url+(FILE?'&f='+encodeURIComponent(FILE):'');
  if(FILE){const P=new URLSearchParams(url.slice(url.indexOf('#')+1));saveRemote({f:FILE,c:P.get('c')||'',t:P.get('t')||''})}
  return `<span class="rfq-hand"><span>${qr(u)}</span>${FILE?`<span class="rfq-big">${esc(FILE)}</span><span>رقم ملفك</span>`:''}<b>اعرض هذي الشاشة على الأخصائي</b><code>${esc(code)}</code></span>`;
}

/* ---------- shared store: the patient's phone saves the visit, the clinician types the file number ---------- */
const API='https://script.google.com/macros/s/AKfycbx7Tw9DTZ5q6BLW5VST8WlhGzRcOrKdXUSbpN0a5zEzQJJr-9GYPA0HQl9g0cuffF2wSw/exec';
function saveRemote(pay){if(!API)return;const send=n=>fetch(API,{method:'POST',mode:'no-cors',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(pay),keepalive:true}).catch(()=>{if(n<3)setTimeout(()=>send(n+1),3000*(n+1))});send(0)}
let CODE='';
async function fetchRemote(f){if(!API||!CODE)return null;try{const r=await fetch(API+'?f='+encodeURIComponent(f)+'&k='+encodeURIComponent(CODE));const j=await r.json();return j&&j.ok?j.visits||[]:null}catch(e){return null}}

/* ---------- clinician sign-in ---------- */
const PIN={salt:'rfq-7c1e9a',hash:'b4bd20da7468603c0ba21be923a09823d1c92fbd5b5c51df8ff8b334ecb9ff04'};
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
const hashPw=async p=>hex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(PIN.salt+':'+p)));
let authed=false,idle=null,PEND=null;
function bump(){if(!authed)return;clearTimeout(idle);idle=setTimeout(()=>{logout();go('login',{msg:'Signed out after 15 minutes of no activity.'})},15*60e3)}
['pointerdown','keydown'].forEach(e=>addEventListener(e,bump,true));
function logout(){authed=false;CODE='';clearTimeout(idle);document.body.classList.remove('staff');stopCam()}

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
  const vt=/cochlear implant/i.test(lines[0]?.s||'')?'ci':/vestibular — bppv/i.test(lines[0]?.s||'')?'ves':/hearing aid/i.test(lines[0]?.s||'')?'ha':'pta';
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
async function openFile(f){go('home',{msg:'Loading visits for file '+f+'\u2026',q:f});
  const rv=await fetchRemote(f);
  if(rv&&rv.length){for(const d of rv){let tx=[];try{tx=d.t?JSON.parse(ub64(d.t)):[]}catch(e){}const r=await visitFromCode(d.c,tx,f,'');if(r.v&&d.at&&r.v.created!==d.at&&!r.v.report){r.v.created=d.at;await putV(r.v)}}}
  const vs=(await allV()).filter(v=>v.file===f).sort((a,b)=>b.created-a.created);
  if(!vs.length)return go('home',{msg:rv===null?'Couldn\u2019t load visits. Check the internet connection and try again.':'No visit found for this file number in the last 30 days.',q:f});
  if(vs.length===1)return go('visit',{v:vs[0]});go('list',{file:f,vs})}

/* ---------- report pieces ---------- */
const fmt=t=>new Date(t).toLocaleString('en-GB',{year:'numeric',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'});
const hxLines=v=>v.lines.filter(l=>l.k!=='h'&&l.k!=='r'&&!/^(File number|Age):/.test(l.s)&&!/^\(session not finished/.test(l.s));
const flagsOf=v=>[...new Set(v.lines.filter(l=>l.k==='f'&&!/^Patient wrote/.test(l.s)&&!/^\(session/.test(l.s)).map(l=>l.s))];
const vtName=v=>v.vt==='ves'?'Vestibular':v.vt==='ci'?'Cochlear implant':v.vt==='ha'?'Hearing aid programming':'Hearing assessment (PTA)';
// report text in the clinic's own style: one short history paragraph, then the tests that were done, then P. No file number, no "not documented" lines.
// how the patient hears speech, in words an outside reader understands
const SELF={mild:'difficulty understanding soft speech',moderate:'difficulty understanding speech (needs repetition)',severe:'understands shouted speech only',profound:'unable to understand speech'};
const selfIn=x=>SELF[x];
// plain words for each tinnitus type, for readers outside audiology
const TIN={Broadband:'hissing sound',Narrowband:'high-pitched ringing or whistling'};
function history(v,list){
  const EAR={Right:'Rt',Left:'Lt',Both:'Bil'},d={rest:[]},low=x=>x.charAt(0).toLowerCase()+x.slice(1),q=x=>`"${x}"`;let hl='w';
  const K={'Reason for visit':'why','Reason (patient wrote)':'whyT','Report — for':'rp','Report — for (patient wrote)':'rpT','Hearing loss — onset':'wOn','Hearing loss — which ear':'wEar','Hearing aid use':'wHa',
    'Sudden loss — onset':'sOn','Went to the ER for the sudden loss?':'sEr','Sudden loss — which ear':'sEar','Tinnitus type':'tTy','Tinnitus — patient description':'tTx','Tinnitus — side':'tEar','Tinnitus — pattern':'tPat',
    'Dizziness — since':'dSi','Dizziness — character':'dCh','Dizziness — duration':'dDu','Dizziness — positional (rolling in bed / looking up)':'dPo','Dizziness — nausea / vomiting':'dNa',
    'Ear pain — which ear':'pEar','Ear pain — severity':'pSe','Ear pain — duration':'pDu','Discharge — which ear':'cEar','Discharge — appearance':'cAp','Discharge — odour':'cOd','Discharge — duration':'cDu',
    'Fullness — which ear':'fEar','Fullness — pattern':'fPa','Sound sensitivity — effect':'hy','Referred by':'rf','Surgery — timing':'oTi','Surgery — type':'oTy','Surgery (patient wrote)':'oTx','Surgery — which ear':'oEar','ENT appointment booked?':'ent',
    'Hearing aid — side':'aEar','HA experience':'aEx','HA use — hours per day':'aUse','Reasons for low use':'aLow','Low use — patient wrote':'aLowT','Visit reason':'aWhy','Uncomfortable sounds':'aSnd','Feedback — when':'aFb','Fit problem':'aFit','Device problem':'aDev','Visit reason — patient wrote':'aWhyT','Difficult situations':'aDif','Benefit':'aBen','Satisfaction':'aSat'};
  hxLines(v).forEach(l=>{const i=l.s.indexOf(': '),k=i>0?l.s.slice(0,i):'',x=i>0?l.s.slice(i+2):l.s;
    if(/^(Understood|Explain)/.test(k))return;
    if(k==='Self-rated hearing loss'){d[hl+'Deg']=low(x.replace(/ \(.*/,''));return}
    if(k==='Patient wrote'){d.rest.push('Pt wrote: '+q(x));return}
    if(v.vt==='ci'&&/^CI /.test(k)||v.vt==='ves'&&/^(Vestibular —|Fasting|Neck pain now)/.test(k)){d[k]=x;return}
    if(!K[k]){d.rest.push(l.s);return}
    d[K[k]]=x;if(k.startsWith('Sudden'))hl='s';if(k.startsWith('Hearing loss'))hl='w'});
  const ear=x=>x&&x!=='Both'?(EAR[x]||x)+' ':'',bl=x=>x==='Both'?' Bil':'',since=x=>!x?'':/^\d/.test(x)?' for '+x:/exact number/.test(x)?' for '+low(x.split(' ')[0]):x==='Recent'?' of recent onset':/^Since/.test(x)?' since birth/childhood':/recurrent/.test(x)?' for months (or recurrent)':' for '+low(x);
  const why=(d.why||'').split(' + '),has=x=>why.includes(x),dv=devName(v.find),S=[],J=a=>a.filter(Boolean).join(', ');
  const pt=v.find?.x?.on?.pt?v.find.x.pt:{},nm=(pt.name||'').trim()||'Pt',ag=(pt.age||'').trim(),who=ag?`${nm}, ${/^[\d٠-٩.]+$/.test(ag)?numFix(ag)+' y/o':ag}, `:nm+' ';
  if(v.vt==='ves'){
    const g=k=>d['Vestibular — '+k]||'',li=(k,skip)=>g(k).split(' + ').filter(y=>y&&y!==skip).map(low),sp=/^Spinning/.test(d.dCh||''),at=g('pattern'),fq=g('frequency');
    const fx=xOf(v.find=v.find||{}),vb=fx.vb,pt=fx.pt,KD=vesKind(v),age=digits(pt.age),yr=/^[\d.]+$/.test(age),nm=(pt.name||'').trim()||'Pt',kc=KD!=='r'?'':(vb.kc||'').trim();
    const sex=vb.g||'',id=yr&&sex?`is ${/^(8|11|18)(\D|$)|^8\d/.test(age)?'an':'a'} ${age}-year-old ${sex}`:'',sess=g('rehab session');
    S.push(nm+(id?' '+id:yr?` (${age} y/o)`:'')+(kc?`, known case of ${kc},`:'')+(id?' who':'')+' came today'+(vb.ref&&KD==='r'?` referred by ${vb.ref}`:'')+' for '+(KD==='r'?'vestibular rehabilitation'+(sess==='First session'?', first session':sess?' follow-up':''):KD==='a'?'vestibular assessment':'BPPV assessment'));
    const chA=(d.dCh||'').split(' + '),chM=chA.length<2?'':chA.filter(y=>!/^Spinning/.test(y)).map(y=>/^Light/.test(y)?'light-headedness / pre-syncope':'imbalance when walking').join(' and ');
    if(d.dCh||d.dSi)S.push(J([`C/O ${at==='Constant'?'constant ':''}${sp?'vertigo':'dizziness'}${since(d.dSi)}${chM?' with '+chM:''}`,d.dCh&&!sp&&!chM&&low(d.dCh),d.dDu&&(fq==='Single episode'?'single episode lasting ':'attacks lasting ')+low(d.dDu),fq&&fq!=='Single episode'&&low(fq)]));
    if(g('last episode'))S.push(({'Today or yesterday':'Last attack was today or yesterday','This week':'Last attack was this week','This month':'Last attack was this month'})[g('last episode')]||'Last attack was more than a month ago');
    {const a=li('triggers','No trigger');if(a.length)S.push('Triggered by: '+a.join(', '));else if(g('triggers'))S.push('No clear trigger')}
    {const a=li('with dizziness','None');if(a.length)S.push('Associated with: '+a.join(', '));else if(g('with dizziness'))S.push('No associated symptoms')}
    {const a=li('neurological signs','None');if(a.length)S.push('Neurological signs reported: '+a.join(', '));else if(g('neurological signs'))S.push('No neurological signs reported')}
    if(g('falls'))S.push(/YES/.test(g('falls'))?'Hx of falls due to dizziness':'No falls');
    {const a=li('medical history','None');if(a.length)S.push('Medical Hx: '+a.join(', '))}
    const m=g('dizziness medication');if(m)S.push({'Taken in the last 48 hours':'Took dizziness medication in the last 48 hours','Not taken for 48 hours or more':'Dizziness medication stopped for 48 hours or more',None:'Not on dizziness medication','Not sure':'Not sure about dizziness medication'}[m]);
    {const a=li('neck / back','None');if(a.length)S.push('Has a '+a.join(' and a '));else if(g('neck / back'))S.push('No neck or back problems')}
    if(g('since last session'))if(!g('improvement'))S.push({'Much better':'Much better since the last session','Slightly better':'Slightly better since the last session',Same:'No change since the last session',Worse:'Worse since the last session'}[g('since last session')]);
    if(g('improvement'))S.push('Reported an overall improvement of '+g('improvement'));
    if(g('home exercises'))S.push({Daily:'Does home exercises daily',Sometimes:'Does home exercises sometimes','Not done':'Did not do home exercises'}[g('home exercises')]);
    {const a=li('current difficulties','None');if(a.length)S.push('C/O '+a.join(', '));else if(g('current difficulties'))S.push('No current difficulties')}
    if(g('falls in the last month'))S.push(/YES/.test(g('falls in the last month'))?'Hx of falls in the last month':'No falls in the last month');
    if(g('walking'))S.push(g('walking'));{const a=li('pain today','None');if(a.length)S.push('Pain today: '+a.join(', '))}
    if((vb.note||'').trim())S.push(vb.note.trim().replace(/\.$/,''))
  }else if(v.vt==='ci'){
    const g=k=>d['CI — '+k]||'',c=k=>d['CI candidate — '+k]||'',li=(x,skip)=>x.split(' + ').filter(y=>y&&!skip.includes(y)).map(y=>/^(TV|CT)/.test(y)?y:low(y)),sd=g('side'),T=d['CI visit type']||'',wr=g('patient wrote'),W=wr&&wr!=='Not written'?[q(wr)]:[],short=x=>x.replace(/([<>]) /,'$1');
    S.push(who+'came today for '+({'CI candidacy evaluation':'CI candidacy evaluation','CI initial activation':'CI initial activation','CI mapping / follow-up':'CI mapping/follow-up','CI device problem':'a CI device problem'}[T]||'CI visit'));
    if(c('hearing loss since'))S.push('Hearing loss '+({Birth:'since birth',Childhood:'since childhood',Years:'for years',Recently:'of recent onset'}[c('hearing loss since')])+(c('poorer ear')==='Both'?', both ears similar':c('poorer ear')?`, poorer in the ${EAR[c('poorer ear')]} ear`:''));
    if(c('hearing aid'))S.push(c('hearing aid'));if(c('imaging'))S.push(c('imaging'));
    if(c('communication'))S.push('Communicates by '+li(c('communication'),[]).join(', '));
    if(c('expectations')){const e=li(c('expectations'),['Needs counselling about CI']);if(e.length)S.push('Expects: '+e.join(', '));if(/Needs counselling/.test(c('expectations')))S.push('Needs counselling about CI')}
    if(sd)S.push(J([`${ear(sd)}CI${T==='CI initial activation'?'':' user'}${bl(sd)}${devPick(v.find)?` (${sd==='Both'?devPick(v.find).s:devPick(v.find).s.replace(/^(Rt|Lt) (?!.*, Lt )/,'')})`:''}${g('experience')?' for '+short(g('experience')):''}`,g('surgery')&&'surgery '+short(g('surgery')),g('hours per day')&&(g('hours per day')==='Not wearing it'?'not wearing it':'uses it '+short(g('hours per day')))]));
    if(g('other ear'))S.push(`${sd==='Right'?'Lt':'Rt'} ear: ${g('other ear')==='Hearing aid'?'HA':'no device'}`);
    if(g('surgical site')){const a=li(g('surgical site'),['No complaints']);S.push(a.length?'C/O '+a.join(', ')+' after surgery':'No complaints after surgery')}
    {const a=[...li(g('complaints'),['Routine mapping','Other']),...(g('complaints')?W:[])];if(a.length)S.push('C/O '+a.join(', '));else if(/Routine/.test(g('complaints')))S.push('No complaints, routine mapping')}
    {const a=[...li(g('device problem'),['Other']),...(g('device problem')?W:[])];if(a.length)S.push('Device problem: '+a.join(', ')+(g('problem since')?', for '+low(g('problem since')):''))}
    {const a=li(g('difficult situations'),['No difficulty']);if(a.length)S.push('Difficulty with CI in: '+a.join(', '));else if(g('difficult situations'))S.push('No difficult listening situations')}
  }else if(v.vt==='ha'){
    S.push(who+'came today for HA follow-up/programming');
    const ex={'New user (< 1 month)':'new user (<1 month)','> 1 year':'for >1 year'}[d.aEx]||(d.aEx?'for '+d.aEx:'');
    if(d.aEar||ex||d.aUse)S.push(J([`${ex.startsWith('new')?'New ':''}${ear(d.aEar)}${devUser(v.find)} user${bl(d.aEar)}${ex.startsWith('new')?' (<1 month)':ex?' '+ex:''}`,d.aUse==='Not wearing it'?'not wearing it':d.aUse?'uses it '+d.aUse.replace(/([<>]) /,'$1'):'']));
    if(d.aLow){const a=d.aLow.split(' + ').filter(x=>x!=='Other reason').map(low);if(d.aLowT&&d.aLowT!=='Not written')a.push(q(d.aLowT));if(a.length)S.push('Low use due to: '+a.join(', '))}
    if(d.aWhy){const sub={'Too loud / uncomfortable':d.aSnd,'Feedback / whistling':d.aFb,'Fit / comfort problem':d.aFit,'Device fault / battery':d.aDev},a=d.aWhy.split(' + ');
      const c=a.filter(x=>!/^(Routine|Wants|Other)/.test(x)).map(x=>low(x)+(sub[x]?` (${low(sub[x])})`:''));if(c.length)S.push('C/O '+c.join(', '));
      if(a.some(x=>/^Routine/.test(x)))S.push('Routine follow-up');if(a.some(x=>/^Wants/.test(x)))S.push('Wants a new device');if(d.aWhyT&&!/not written/.test(d.aWhyT))S.push('Pt wrote: '+q(d.aWhyT))}
    if(d.aDif)S.push(d.aDif==='No difficulty'?'No difficult listening situations':'Difficulty with HA in: '+d.aDif.split(' + ').filter(x=>x!=='No difficulty').map(x=>x==='TV'?x:low(x)).join(', '));
    if(d.aBen||d.aSat)S.push(J([d.aBen&&'Benefit from HA: '+low(d.aBen),d.aSat&&(d.aSat==='Somewhat'?'somewhat satisfied':low(d.aSat))]));
  }else{
    S.push(who+'came today for hearing assessment'+(d.oTi?` (${d.oTi.slice(0,d.oTi.indexOf(' ')).toLowerCase()})`:'')+(d.rf?`, referred by ${d.rf==='Other doctor'?'another doctor':d.rf==='Paediatrics'?'paediatrics':d.rf}`:has('Referred by a doctor')?', referred by a doctor':''));
    if(has('Hearing loss')||d.wOn)S.push(J([`C/O ${ear(d.wEar)}hearing loss${bl(d.wEar)}${since(d.wOn)}`,selfIn(d.wDeg)]));
    if(has('Sudden hearing loss')||d.sOn)S.push(J([`C/O sudden ${ear(d.sEar)}hearing loss${bl(d.sEar)}${d.sOn?` (${d.sOn.replace(/ — URGENT/,'').replace(/([<≥]) /,'$1')})`:''}`,selfIn(d.sDeg),d.sEr&&(/yes/.test(d.sEr)?'went to ER':'did not go to ER')]));
    if(has('Tinnitus')||d.tTy){const ty=/^Pulsatile/.test(d.tTy||'')?'pulsatile ':'';const head=d.tEar==='In the head';
      S.push(J([`C/O ${head?'':ear(d.tEar)}${d.tPat?low(d.tPat)+' ':''}${ty}tinnitus${head?' in the head':bl(d.tEar)}`,TIN[(d.tTy||'').split(' ')[0]],d.tTx&&!/could not/.test(d.tTx)&&'described by pt as '+q(d.tTx)]))}
    if(has('Dizziness / imbalance')||d.dCh)S.push(J([`C/O ${/^Spinning/.test(d.dCh||'')?'vertigo':'dizziness'}${since(d.dSi)}`,d.dCh&&!/^Spinning/.test(d.dCh)&&low(d.dCh),d.dDu&&'lasting '+low(d.dDu),d.dPo&&(/YES/.test(d.dPo)?'positional':'not positional'),d.dNa&&(/^With/.test(d.dNa)?'with nausea/vomiting':'no nausea/vomiting')]));
    if(has('Ear pain')||d.pEar)S.push(`C/O ${d.pSe?low(d.pSe)+' ':''}${ear(d.pEar)}ear pain${bl(d.pEar)}${since(d.pDu)}`);
    if(has('Ear discharge')||d.cEar)S.push(J([`C/O ${ear(d.cEar)}ear discharge${bl(d.cEar)}${since(d.cDu)}`,d.cAp&&low(d.cAp),d.cOd&&low(d.cOd)]));
    if(has('Blocked / full ear')||d.fEar)S.push(J([`C/O ${ear(d.fEar)}ear fullness${bl(d.fEar)}`,d.fPa&&low(d.fPa)]));
    if(has('Sound sensitivity (hyperacusis)')||d.hy)S.push(J(['C/O sound sensitivity',d.hy&&low(d.hy)]));
    if(d.oTy||d.oTx){const t=d.oTx&&!/unknown/.test(d.oTx)?q(d.oTx):d.oTx?'type unknown':low(d.oTy);S.push(`${/^Post/.test(d.oTi||'')?'Post-op':'Pre-op'}: ${t}${d.oEar?` (${EAR[d.oEar]||d.oEar})`:''}`)}
    if(has('Routine check'))S.push('Routine check');
    if(d.whyT&&!/not written/.test(d.whyT))S.push('Pt wrote: '+q(d.whyT));
    if(d.rpT&&!/not written/.test(d.rpT))S.push('Needs a report for '+q(d.rpT));else if(d.rp)S.push(/^No report/.test(d.rp)?'Needs audiogram only':'Needs a report for '+d.rp);else if(has('Report / audiogram'))S.push('Needs a report/audiogram');
    if(d.wHa)S.push({'Wears hearing aid(s)':'Wears '+dv,'Has hearing aid(s) — not using':`Has ${dv} but not using it`,'No hearing aid':dv==='HA'?'No HA':'Wears '+dv}[d.wHa]||d.wHa);
    else if(dv!=='HA')S.push('Wears '+dv);
  }
  const all=S.concat(d.rest).map(x=>x.replace(/\.$/,'')+'.');return list?all:all.join(' ')}
// DPOAEs "present except": frequencies in kHz
const DPF=['1','1.5','2','3','4','5','6'];
const dpText=(o,e)=>{if(o[e]!=='present except')return o[e];const f=DPF.filter(q=>(o[e+'x']||[]).includes(q));return `present except at ${f.length>1?f.slice(0,-1).join(', ')+' and '+f.at(-1):f[0]||'___'} kHz`};
// test name on its own line, the result under it
const under=b=>{const m=/^((?!Rt|Lt|Bil)[^:]+:) (.+)$/.exec(b[0]||'');return m?[m[1],m[2][0].toUpperCase()+m[2].slice(1),...b.slice(1)]:b};
function report(v){if(vesKind(v)){fxSync(v.find=v.find||{});const V=vesReport(v),H=['Patient information:',...history(v,1).map(t=>'- '+t)];return [H,...V.B,['Plan:',...(V.P.length?V.P.map(t=>'- '+t.replace(/\.$/,'')+'.'):[''])],V.seen&&['Seen by:',V.seen]].filter(b=>b&&b.length).map(b=>b.join('\n')).join('\n\n')}
  const CI=isCI(v)?ciReport(v):null,c=v.find||{},B=[CI?CI.hist:v.vt==='ves'?['Patient information:',...history(v,1).map(t=>'- '+t)]:[history(v)]];let L;fxSync(c);
  const dot=x=>x.replace(/\.$/,'')+'.',sec=(h,r,l)=>{if(!r&&!l)return;B.push(L=[]);if(r===l)L.push(...under([h+': '+dot(r.replace(/\.$/,'')+' Bil')]));else{L.push(h+':');if(r)L.push('Rt: '+dot(r));if(l)L.push('Lt: '+dot(l))}};
  const lo=x=>/^(Type|Clear|Partial|Impacted|Semi-occluded|Occluded|Retracted|Perforated|Fluid|Discharge)/.test(x||'')?x[0].toLowerCase()+x.slice(1):x;
  sec('Otoscopy',lo(c.otoR),lo(c.otoL));
  sec('Tymp',(c.tymR||'').replace(/^Type/,'type'),(c.tymL||'').replace(/^Type/,'type'));
  B.push(under(xLines(c,'oae')));const G=a=>a.map(k=>under(xLines(c,k))).filter(b=>b.length),un=G(UNAID),ai=CI?[]:G(AIDED);if(ai.length){if(un.length)un[0].unshift('Unaided:');ai[0].unshift('Aided:')}B.push(...un,...ai);if(CI){if(CI.aided.length)B.push(CI.aided);const t=B.slice(1).find(b=>b.length);if(t)t.unshift('Audiological assessment:');B.push(CI.prog);B.push(CI.plan.length>1?CI.plan:['Plan:',''],CI.seen);return B.filter(b=>b.length).map(b=>b.join('\n')).join('\n\n')}const x=xOf(c),VR=v.vt==='ves'?vesReport(v):null,p=[...(VR?VR.P:[]),...planLines(x)].map(t=>VR?'- '+t.replace(/\.$/,'')+'.':t);if(VR)B.push(...VR.B);B.push(['Plan:',...(p.length?p:[''])]);if(x.on.sig&&(x.sig.t||'').trim())B.push([x.sig.t.trim()]);if(VR?.seen)B.push(['Seen by:',VR.seen]);return B.filter(b=>b.length).map(b=>b.join('\n')).join('\n\n')}
// keep the text in step with the findings until the clinician edits it by hand
function autoReport(v){if(!v.report||v.report===v.auto)v.report=v.auto=report(v)}
const cleanReport=v=>v.report.replace(/\n(?:P|Plan):[ \t]*\n?\*?[ \t]*(?=\n\n|$)/,'').replace(/\n{3,}/g,'\n\n').trim();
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
// report text -> HTML; lines with tabs become a table
function bodyHtml(t){const out=[];let T=null;t.split('\n').forEach(x=>{if(x.includes('\t')){if(!T)out.push(T=[]);T.push(x.split('\t'));return}T=null;
  out.push(!x.trim()?'<div class="gap"></div>':`<div class="l">${esc(x.replace(/^\s*\*\s*/,'• ')).replace(/^((?!Rt|Lt|Bil)[A-Z][A-Za-z0-9()# ]{0,70}:)/,'<b>$1</b>')}</div>`)});
  return out.map(x=>Array.isArray(x)?`<table border="1" style="border-collapse:collapse;margin:4px 0">${x.map((r,i)=>`<tr>${r.map((c,j)=>{const g=i&&j?'td':'th';return `<${g} style="border:1px solid #777;padding:4px 10px;text-align:left">${esc(c)}</${g}>`}).join('')}</tr>`).join('')}</table>`:x).join('')}
function sheet(v){const d=new Date(v.created),ds=`${String(d.getDate()).padStart(2,'0')}/${String(d.getMonth()+1).padStart(2,'0')}/${d.getFullYear()}`;
  const body=bodyHtml(cleanReport(v));
  return `<div class="rsheet" id="rfqSheet"><div class="t"><span>Audiology Report</span><span>${ds}</span></div><div class="tx">${body}</div></div>`}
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
// quick findings: tap the ear (Bil / Rt / Lt), then the result. Type A needs nothing more; the other types ask for a number per ear.
const OTO=['Clear','Clear EAC, intact TM','Partial wax','Impacted wax','Semi-occluded wax','Occluded wax','Retracted TM','Perforated TM','Fluid behind TM','Discharge','Other'];
const TYM=['Type A','Type As','Type Ad','Type B','Type C'];
const MEAS={'Type As':['Compliance','ml'],'Type Ad':['Compliance','ml'],'Type B':['ECV','ml'],'Type C':['Peak pressure','daPa']};
const fxOf=c=>c.fx||(c.fx={o:{ear:'bil',r:c.otoR||'',l:c.otoL||'',nr:'',nl:''},t:{ear:'bil',r:c.tymR||'',l:c.tymL||'',nr:'',nl:''}});
const fxVal=(k,s,e)=>{const v=s[e],n=(s['n'+e]||'').trim();if(k==='o')return v==='Other'?n||'Other':v;const m=MEAS[v];return m&&n?`${v} (${m[0]} ${n} ${m[1]})`:v};
const fxLine=(r,l)=>!r&&!l?'':r===l?r+' Bil':`Rt ${r||'—'}; Lt ${l||'—'}`;
function fxSync(c){const f=fxOf(c);c.otoR=fxVal('o',f.o,'r');c.otoL=fxVal('o',f.o,'l');c.tymR=fxVal('t',f.t,'r');c.tymL=fxVal('t',f.t,'l');c.oto=fxLine(c.otoR,c.otoL);c.tymp=fxLine(c.tymR,c.tymL)}
function fxHTML(c){const f=fxOf(c);fxSync(c);
  const part=(k,name,opts)=>{const s=f[k],on=o=>s.ear==='bil'?s.r===o&&s.l===o:s[s.ear]===o;
    const need=['r','l'].map(e=>{const m=k==='o'?(s[e]==='Other'?['finding','']:null):MEAS[s[e]];if(!m)return '';const E=e==='r'?'Rt':'Lt';
      return `<label>${E} ${m[0]}${m[1]?` (${m[1]})`:''}<span class="nm"><input class="inp" data-fn="${k}${e}" type="text" ${k==='t'?'inputmode="decimal" dir="ltr" maxlength="7"':'maxlength="120"'} autocomplete="off" value="${esc(s['n'+e]||'')}">${m[1]==='daPa'?`<button type="button" class="b g" data-sg="${k}${e}" aria-label="${E} change sign">+/−</button>`:''}</span></label>`}).join('');
    return `<div class="fx" role="group" aria-label="${name}"><div class="fxh"><b>${name}</b><span class="seg">${[['bil','Bil'],['r','Rt'],['l','Lt']].map(([v,t])=>`<button type="button" data-fe="${k}${v}" aria-pressed="${s.ear===v}">${t}</button>`).join('')}</span></div>
<div class="chips">${opts.map((o,i)=>`<button type="button" data-fo="${k}${i}" aria-pressed="${on(o)}">${o}</button>`).join('')}</div>${need?`<div class="two">${need}</div>`:''}<p class="fxo" id="fxo_${k}" aria-live="polite">${esc((k==='o'?c.oto:c.tymp)||'—')}</p></div>`};
  return part('o','Otoscopy',OTO)+part('t','Tympanometry',TYM)}
// optional parts: tap to add, tap again to leave it out of the report
const XP=[['pt','Name / age'],['dev','HA type'],['oae','DPOAEs'],['pta','PTA'],['vra','VRA'],['poa','POA'],['srt','SRT'],['wrs','WRS'],['aid','Aided'],['sig','Signature']];
// the usual method, filled in when a test is added; the clinician changes it when it differs
const TDEF={pta:'headphones',aid:'speaker',vra:'speaker',poa:'headphones'};
const PTAS={pta:'PTA',aid:'PTA',vra:'VRA',poa:'POA'},UNAID=['pta','vra','poa','srt','wrs'],AIDED=['aid','srtA','wrsA'],CLIN=['AUD','ENT','ABR','Vestibular','Hearing programming'];
// hearing curve built by tapping words in order: mild | to | moderate | rising to | WNL
const LINKS=['to','sloping to','rising to','precipitously sloping to'],SHAPES=['flat','cookie-bite','notch at 4 kHz'];
const wList=p=>(p.w||'').split('|').filter(Boolean);
// the sentence: a direction with no degree after it loses its "to" ("mild sloping")
const wText=p=>wList(p).join(' ').replace(/ ?\bto$/,'');
// visits saved before this used separate boxes: turn them into words once
const wOld=p=>{if(p.w===undefined&&p.a){const b=p.b&&p.b!==p.a?p.b:'',dir=/sloping|rising/.test(p.c||'');p.w=[p.a,...(dir?[p.c+' to',b]:/^notch/.test(p.c||'')?[b&&'to',b,p.c]:[p.c,b&&'to',b])].filter(Boolean).join('|')}return p};
// add one word; two degrees in a row get "to" between them, a new direction replaces the last one
function wAdd(w,v){const l=w.split('|').filter(Boolean),z=l.at(-1),deg=x=>x==='borderline'||DEGS.includes(x);
  if(v==='<')l.pop();else if(v==='x')l.length=0;
  else if(deg(v)){if(z===v)return w;if(z&&!LINKS.includes(z)&&z!=='borderline')l.push('to');l.push(v)}
  else if(!z)return w;
  else{if(LINKS.includes(z)||SHAPES.includes(z))l.pop();l.push(v)}
  return l.join('|')}
const DEGS=['WNL','mild','moderate','moderately severe','severe','profound'],CFGS=['flat','sloping','precipitously sloping','rising','cookie-bite','notch at 4 kHz'],TYPS=['SNHL','CHL','MHL','HL (BC: CNT)'];
const xOf=c=>{const x=c.x||(c.x={}),p=()=>({ear:'bil',r:{},l:{}}),d={on:{},pt:{},sig:{},oae:{ear:'bil'},dev:{ear:'bil'},pta:p(),aid:{...p(),tr:'speaker'},vra:p(),poa:p(),srt:{},wrs:{},srtA:{},wrsA:{},ci:{},vb:{},plan:{list:[]}};for(const k in d)if(!x[k])x[k]=d[k];for(const k in PTAS){wOld(x[k].r);wOld(x[k].l)}return x};
const HAB=['Phonak','Signia','Oticon','ReSound','Widex','Starkey','Unitron'],CIB=['MED-EL SONNET','Cochlear Nucleus','AB Naída CI'],DEVS=[...HAB,...CIB,'Other'];
const hasHA=v=>!!v&&(v.vt==='ha'||v.vt==='ci'&&v.lines.some(l=>/^CI — side/.test(l.s))||(v.lines||[]).some(l=>/^Hearing aid use: (Wears|Has) /.test(l.s)));
// "HA (Phonak)", "CI (MED-EL SONNET)", "HA (Rt Phonak, Lt Oticon)"; plain "HA" until the clinician picks the type
const devPick=c=>{const x=c?.x;if(!x?.dev||!x.on?.dev)return null;const o=x.dev,t=(o.t||'').trim(),n=e=>o[e]==='Other'?t||'':o[e]||'',r=n('r'),l=n('l');if(!r&&!l)return null;
  const s=[r===l?r:[r&&'Rt '+r,l&&'Lt '+l].filter(Boolean).join(', '),(o.r==='Other'||o.l==='Other')?'':t].filter(Boolean).join(' ');return {k:[o.r,o.l].filter(Boolean).every(b=>CIB.includes(b))?'CI':'HA',s}};
const devName=c=>{const p=devPick(c);return p?`${p.k} (${p.s})`:'HA'};
const devUser=c=>{const p=devPick(c);return !p?'HA':/^(Rt|Lt) /.test(p.s)?devName(c):p.s+' '+p.k};
// implanted CI visits have their own report: short lines, aided thresholds table, SRT, SDS, plan, seen by
const isCI=v=>v?.vt==='ci'&&v.lines.some(l=>/^CI — side/.test(l.s));
const CIF=['250 Hz','500 Hz','1 kHz','2 kHz','4 kHz','8 kHz'],BOOTH=['1','2','3','4','11','12','13','14','16A','16B'].map(n=>'booth '+n);
const digits=t=>String(t||'').trim().replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).toUpperCase();
function ciHTML(x,inp,sel,rows){const c=x.ci;c.tr??=TDEF.aid;c.rel??='good';const ch=(k,l)=>`<div class="chips">${l.map(([v,t])=>`<button type="button" data-xc="${k}.${v}" aria-pressed="${c[k]===v}">${t||v}</button>`).join('')}</div>`;
  return `<div class="fx" role="group" aria-label="CI report"><div class="fxh"><b>CI report</b></div>
<div class="two">${inp('pt.name','Patient name')}${inp('pt.age','Age (years)',0,'e.g. 15')}</div>
${ch('g',[['female','Female'],['male','Male']])}${ch('sa',[['1','Saudi']])}
<b>Came with</b>${ch('w',[['mother'],['father'],['parents'],['alone']])}
<b>Complaint is from</b>${ch('cs',[['Rt','Rt processor'],['Lt','Lt processor'],['both','Both processors']])}
<label>Extra sentence (optional)<textarea class="inp" data-x="ci.note" maxlength="400" rows="3" placeholder="e.g. Mother reported that since the new device, she asks for repetition">${esc(c.note||'')}</textarea></label></div>
<div class="fx" role="group" aria-label="Aided thresholds"><div class="fxh"><b>Aided thresholds (dBHL)</b></div>
<div class="two">${sel('ci.tr','Done using',['warble tones in sound field','sound field','speaker'],c.tr)}${sel('ci.bo','Booth',BOOTH,c.bo)}${sel('ci.rel','Reliability',['good','fair','poor'],c.rel)}</div>
<table class="cit" dir="ltr"><tr><th></th><th>Rt</th><th>Lt</th></tr>${CIF.map((f,i)=>`<tr><th>${f}</th>${['r','l'].map(e=>`<td><input class="inp" data-x="ci.${e}${i}" inputmode="decimal" maxlength="5" autocomplete="off" aria-label="${e==='r'?'Rt':'Lt'} ${f}" value="${esc(c[e+i]||'')}"></td>`).join('')}</tr>`).join('')}</table>
<b>Aided SRT</b>${rows('srtA')}<b>Aided SDS</b>${rows('wrsA')}</div>
<div class="fx" role="group" aria-label="IFT and programming"><div class="fxh"><b>IFT &amp; programming</b></div>
<b>IFT</b>${ch('ift',[['ok','All channels OK'],['ex','OK except…']])}
${c.ift==='ex'?[['r','Rt'],['l','Lt']].map(([e,E])=>`<div class="two">${inp('ci.if'+e,E+' channel(s)',0,'e.g. 1')}${sel('ci.is'+e,E+' finding',['high','open','short'],c['is'+e])}</div><div class="chips"><button type="button" data-xc="id${e}.1" aria-pressed="${c['id'+e]==='1'}">${E} deactivated</button></div>`).join(''):''}
<b>Programming</b>${ch('pg',[['Bil'],['Rt'],['Lt']])}
<b>Stimulation levels</b>${ch('sl',[['increased','Increased'],['decreased','Decreased'],['unchanged','Unchanged']])}</div>
<div class="fx" role="group" aria-label="CI plan"><div class="fxh"><b>CI plan</b></div>
<div class="chips"><button type="button" data-xc="ex.1" aria-pressed="${c.ex==='1'}">Results explained</button><button type="button" data-xc="up.1" aria-pressed="${c.up==='1'}">Uploaded to Sectra</button><button type="button" data-xc="cp.1" aria-pressed="${c.cp==='1'}">Audiogram copy given</button></div>
<b>F/U with CI clinic</b>${ch('fu',[['1 month'],['3 months'],['4 months'],['6 months'],['1 year']])}
${inp('sig.t','Seen by',0,'e.g. Khalid, AUD Intern')}${inp('ci.sup','Supervised by (optional)')}</div>`}
function ciReport(v){const x=xOf(v.find=v.find||{}),c=x.ci,pt=x.pt,d={},B=[];
  hxLines(v).forEach(l=>{const i=l.s.indexOf(': ');if(i>0)d[l.s.slice(0,i)]=l.s.slice(i+2)});
  const g=k=>d['CI — '+k]||'',T=d['CI visit type']||'',low=t=>/^(TV|CT)/.test(t)?t:t[0].toLowerCase()+t.slice(1),li=(t,skip)=>t.split(' + ').filter(y=>y&&!skip.includes(y)).map(low),and=a=>a.length>1?a.slice(0,-1).join(', ')+' and '+a.at(-1):a[0]||'',sh=t=>t.replace(/([<>]) /,'$1');
  const nm=(pt.name||'').trim()||'Pt',age=digits(pt.age),n=parseFloat(age),yr=/^[\d.]+$/.test(age),F=c.g==='female',S_=c.g?(F?'She':'He'):'Pt',s_=c.g?S_.toLowerCase():'pt',his=c.g?(F?'her ':'his '):'',who=c.g?(yr&&n<18?(F?'girl':'boy'):(F?'lady':'man')):'';
  const sd=g('side'),bil=sd==='Both',E=sd==='Right'?'Rt':'Lt',O=sd==='Right'?'Lt':'Rt',dev=bil?'the devices':'the device',them=bil?'them':'it',L=[];
  const is=yr&&who?`${nm} is ${/^(8|11|18)(\D|$)|^8\d/.test(age)?'an':'a'} ${age}-year-old ${c.sa?'Saudi ':''}${who}, who came`:`${nm} ${yr?`(${age} y/o) `:''}came`;
  L.push(`${is} today ${c.w==='alone'?'alone ':c.w?`accompanied by ${his}${c.w} `:''}for ${({'CI initial activation':'CI initial activation','CI device problem':'a CI device problem'})[T]||'CI follow up'}`);
  const wr=g('patient wrote'),W=wr&&wr!=='Not written'?[`"${wr}"`]:[],cp=[...li(g('complaints'),['Routine mapping','Other']).map(t=>({'speech not clear':'unclear speech','too soft':'sound being too soft','too loud / uncomfortable':'sound being too loud / uncomfortable'})[t]||t),...(g('complaints')?W:[])],from=c.cs?c.cs==='both'?' from both processors':` from the ${c.cs} processor`:'';
  const ben={'A lot':'with benefit','A little':'with limited benefit',None:'without benefit'}[g('benefit')],sat={Satisfied:'is satisfied with ',Somewhat:'is somewhat satisfied with ','Not satisfied':'is not satisfied with '}[g('satisfaction')];
  const good=g('benefit')==='A lot'&&g('satisfaction')==='Satisfied',use=[ben&&`uses ${dev} ${ben}`,sat&&sat+(ben?them:dev)].filter(Boolean).join(' and ');
  if(use||cp.length)L.push(use?`${S_} ${use}${cp.length?`${good?', but still':','} complaining of ${and(cp)}${from}`:''}`:`C/O ${and(cp)}${from}`);
  {const a=[...li(g('device problem'),['Other']),...(g('device problem')?W:[])];if(a.length)L.push(`Device problem: ${a.join(', ')}${from}${g('problem since')?', for '+low(g('problem since')):''}`)}
  if(g('ear complaints')){const a=li(g('ear complaints'),['None']);L.push(a.length?`C/O ear ${and(a)}`:'No C/O ear infection, discharge or pain were reported')}
  if(g('surgical site')){const a=li(g('surgical site'),['No complaints']);L.push(a.length?`C/O ${and(a)} after surgery`:'No complaints after surgery')}
  {const h=g('hours per day'),reg=/^(> 8|4–8)/.test(h)?'regular ':'',p=devPick(v.find),b=p?` (${bil?p.s:p.s.replace(/^(Rt|Lt) (?!.*, Lt )/,'')})`:'';
   if(T==='CI initial activation')L.push(`${bil?'Bilateral':E} CI${b}${g('surgery')?', surgery '+sh(g('surgery')):''}`);
   else L.push(`${S_} is a ${reg}${bil?'bilateral':E} CI user${b}${g('experience')?' for '+sh(g('experience')):''}${/^(< 4|Not)/.test(h)?h==='Not wearing it'?', but not wearing it':`, uses it only ${sh(h)}`:''}`);
   if(g('other ear'))L.push(`${O} ear: ${g('other ear')==='Hearing aid'?'HA':'no device'}`)}
  if(g('satisfaction')==='Satisfied'&&!/Too loud|Pain/.test(g('complaints')))L.push(`${S_} reports satisfaction and comfort with overall sound quality`);
  {const m={'Much better':'significant improvement','Slightly better':'slight improvement',Same:'no change',Worse:'worse hearing'}[g('after last mapping')];if(m)L.push(`Following ${his||'the '}most recent programming (mapping) session, ${s_} noted ${m}`)}
  {const a=li(g('difficult situations'),['No difficulty']);if(a.length)L.push(`Difficulty hearing in: ${a.join(', ')}`)}
  if((c.note||'').trim())L.push(c.note.trim());
  B.push(L.map(t=>t.replace(/\.$/,'')+'.'));
  const A=[],db=t=>/^\d/.test(t)?t+' dBHL':t||'—',has=CIF.some((f,i)=>c['r'+i]||c['l'+i]),how=[c.tr&&(c.tr==='sound field'?'in sound field':'using '+c.tr),c.bo&&'in '+c.bo,c.rel&&`with ${c.rel} reliability`].filter(Boolean).join(' ');
  if(has)A.push(`Aided${how?` was done ${how}`:''}:`,['',...CIF].join('\t'),...[['r','Right Ear'],['l','Left Ear']].filter(([e])=>CIF.some((f,i)=>c[e+i])).map(([e,t])=>[t,...CIF.map((f,i)=>db(digits(c[e+i])))].join('\t')));
  for(const [k,t] of [['srtA','Aided SRT'],['wrsA','Aided SDS']]){const q=x[k],one=e=>q[e+'n']?'NR':!q[e]?'':(k==='srtA'?q[e]+' dBHL':q[e]+'%'+(q[e+'d']?` at ${q[e+'d']} dBHL`:''))+(q[e+'m']?` (masking ${q[e+'m']} dBHL)`:''),o=[['r','Rt'],['l','Lt'],['b','Bil']].filter(([e])=>one(e)).map(([e,l])=>`${l}: ${one(e)}`);if(o.length)A.push((A.length?'\n':'')+t+':',...o)}
  const R=[];
  if(c.ift){const ch=[['r','Rt'],['l','Lt']].map(([e,E])=>{const n=(c['if'+e]||'').trim();if(!n)return '';const q=[c['is'+e],c['id'+e]&&'deactivated'].filter(Boolean).join(', ');return `channel${/\d\D+\d/.test(n)?'s':''} ${digits(n).toLowerCase()} in the ${E} ear${q?` (${q})`:''}`}).filter(Boolean);
    R.push('IFT was measured. All channels are OK'+(c.ift==='ex'?' except '+(ch.join(' and ')||'___'):'')+'.')}
  if(c.pg||c.sl)R.push('Programming was performed'+(c.pg?c.pg==='Bil'?' bilaterally':` in the ${c.pg} ear`:'')+(c.sl?` with ${c.sl} stimulation levels`:'')+'.');
  const P=[];if(c.ex)P.push(`The results were explained to the patient${['mother','father','parents'].includes(c.w)?` and patient's ${c.w}`:''}`);if(c.up)P.push('The results were uploaded to Sectra');if(c.cp)P.push('A copy of the audiogram was given');if(c.fu)P.push(`F/U in ${c.fu} with CI clinic`);P.push(...planLines(x));
  return {hist:B[0],aided:A,prog:R,plan:['Plan:',...P.map(t=>`- ${t}${/\.$/.test(t)?'':'.'}`)],seen:[...((x.sig.t||'').trim()?['Seen by:',x.sig.t.trim()]:[]),...((c.sup||'').trim()?['Supervised by:',c.sup.trim()]:[])]}}
// vestibular visits: 'b' crystals (BPPV), 'r' balance rehab, 'a' first assessment
const vesKind=v=>v?.vt!=='ves'?'':(t=>/Balance rehab/.test(t)?'r':/Vestibular assessment/.test(t)?'a':'b')(v.lines.find(l=>/^Vestibular — visit type/.test(l.s))?.s||'');
const vbL=t=>(t||'').split('|').filter(Boolean);
// tests a vestibular visit can include; only the chosen ones show boxes and reach the report
const VTS=[['pos','Positional'],['vng','VNG'],['cv','cVEMP'],['vh','vHIT'],['cal','Caloric'],['sot','Posturography'],['dhi','DHI'],['bal','Balance tests']];
const vTs=(c,K)=>vbL(c.ts??=K==='r'?'dhi':'pos');
const VNG=[['sp','Spontaneous nystagmus'],['gz','Gaze',['corrective saccades']],['pu','Smooth pursuit',['corrective saccades']],['sc','Saccade',['corrective saccades','overshoot','undershoot']],['ok','Optokinetic'],['ch','Rotatory chair']];
const VHC=[['hl','Lateral'],['ha','Anterior'],['hp','Posterior']],CAN=['posterior','horizontal','anterior'],MVS=[['Epley','e'],['Semont','s'],['BBQ roll','b'],['Gufoni','g'],['Deep head hanging','d']];
// eye movement seen in a positive positional test: [report text, chip, hint (on screen only)]
const NYD=[['upbeating nystagmus','Upbeating','Usually posterior canal, same side as tested.'],['upbeating torsional nystagmus','Upbeating + torsional','Usually posterior canal, same side as tested. The most common pattern.'],['downbeating nystagmus','Downbeating','Possible anterior canal (rare) or a central cause. Check with the supervisor.'],['downbeating torsional nystagmus','Downbeating + torsional','Possible anterior canal (rare) or a central cause. Check with the supervisor.'],['horizontal nystagmus','Horizontal','Possible horizontal canal. Confirm with the supine roll test.'],['dizziness with no nystagmus','Dizzy, no nystagmus','']];
const NYR=[['geotropic nystagmus','Geotropic','Horizontal canal. The affected side is usually the stronger one.'],['apogeotropic nystagmus','Apogeotropic','Horizontal canal. The affected side is usually the weaker one.'],['dizziness with no nystagmus','Dizzy, no nystagmus','']];
function vesHTML(x,inp,sel,K){const c=x.vb,T=vTs(c,K),on=k=>T.includes(k),ch=(k,l,m)=>`<div class="chips">${l.map(v=>{const [a,t]=[].concat(v);return `<button type="button" data-xv="${m?'*':''}${k}.${a}" aria-pressed="${m?vbL(c[k]).includes(a):c[k]===a}">${t||a}</button>`}).join('')}</div>`,box=(t,h)=>`<div class="fx" role="group" aria-label="${t}"><div class="fxh"><b>${t}</b></div>${h}</div>`,E=[['r','Rt'],['l','Lt']],PN=['negative','positive','CNT'];
  const who=box('Patient',`<div class="two">${inp('pt.name','Patient name')}${inp('pt.age','Age (years)',0,'e.g. 39')}</div>${ch('g',['male','female'])}${K!=='r'?'':`<b>Referred by</b>${ch('ref',['ENT','Neurology','Internal medicine'])}${inp('vb.kc','Known case of (optional)',0,'e.g. recurrent BPPV')}`}<label>${K!=='r'?'Add to the history (optional)':'Extra sentence (optional)'}<textarea class="inp" data-x="vb.note" maxlength="400" rows="3" placeholder="${K!=='r'?'e.g. K/C of Ménière’s disease':'e.g. Vitamin D level was low'}">${esc(c.note||'')}</textarea></label>`);
  const PL=K==='r'?[['rehab','F/U for rehab'],['home','Home exercises'],['vft','F/U for VFT'],['dc','Discharge']]:[['ex','Results explained'],['vc','F/U vestibular clinic'],['re','Repeat assessment'],['ent','F/U ENT'],['neu','Refer to neurology'],['mri','MRI recommended'],['rehab','F/U for rehab'],['vft','F/U for VFT'],['dc','Discharge']];
  const fu=box('Plan & follow-up',ch('pl',PL,1)+(K!=='r'&&vbL(c.pl).includes('ex')?'<b>Also explained to (optional)</b>'+ch('ew',['daughter','son','family']):'')+inp('vb.po','Other plan (optional)')+'<b>F/U in</b>'+ch('fu',['1 week','2 weeks','1 month','3 months','as scheduled','as needed'])+inp('vb.seen','Seen by (optional)'));
  const tests=`<b>Tests done today</b>${ch('ts',K==='r'?VTS.filter(t=>['sot','dhi','bal'].includes(t[0])):VTS,1)}`;
  const nyq=(k,t,L)=>{const h=L.find(q=>q[0]===c[k]);return `<div style="background:#EEF4F5;border-radius:12px;padding:10px 12px;display:grid;gap:8px"><b>${t} nystagmus</b>${ch(k,L.map(q=>[q[0],q[1]]))}${h&&h[2]?`<p class="sub" style="margin:0">${h[2]}</p>`:''}</div>`};
  const pos=!on('pos')?'':box('Positional testing','<b>Done in</b>'+ch('wh',[['TRV chair','TRV chair'],['bedside','Bedside']])+(c.wh==='bedside'?inp('vb.wy','Why bedside? (optional)',0,'e.g. goggles did not fit'):'')+'<b>Spontaneous nystagmus</b>'+ch('sn',[['none','None'],['observed','Observed']])+(c.sn==='observed'?inp('vb.sd1','Direction (optional)',0,'e.g. beating to the left'):'')+
      '<b>Dix-Hallpike</b>'+E.map(([e,t])=>`<b>${t}</b>${ch('dh'+e,PN)}${c['dh'+e]==='positive'?nyq('dn'+e,t,NYD):''}`).join('')+
      '<b>Supine roll test</b>'+E.map(([e,t])=>`<b>${t}</b>${ch('rt'+e,PN)}${c['rt'+e]==='positive'?nyq('rn'+e,t,NYR):''}`).join(''));
  const vng=!on('vng')?'':box('VNG',`<p class="sub" style="margin:0">Gaze, pursuit, saccade and optokinetic check mainly the brain (central). The rotatory chair checks both ears together.</p><div class="chips"><button type="button" data-xv="!vng.1" aria-pressed="${VNG.every(([k])=>c['n'+k]==='WNL')}">All WNL</button></div>`+VNG.map(([k,t,D])=>`<b>${t}</b>${ch('n'+k,['WNL','abnormal','CNT'])}${D&&/WNL|abn/.test(c['n'+k]||'')?ch('x'+k,D.map(q=>[q,'+ '+q]),1):''}`).join(''));
  const cv=!on('cv')?'':box('cVEMP','<p class="sub" style="margin:0">Checks the saccule. A TM perforation or middle ear problem makes it unreliable.</p>'+E.map(([e,t])=>`<b>${t}</b>${ch('cv'+e,['WNL','reduced amplitude','absent','CNT'])}`).join('')+(c.cvr==='CNT'||c.cvl==='CNT'?inp('vb.cw','CNT due to (optional)',0,'e.g. Rt TM perforation'):'')+'<b>Higher amplitude in (optional)</b>'+ch('cm',['Rt','Lt']));
  const vh=!on('vh')?'':box('vHIT: VOR gain','<p class="sub" style="margin:0">Reduced gain means weakness on that side.</p>'+VHC.map(([k,t])=>`<b>${t} canals</b>${ch(k,[['WNL','WNL Bil'],['Rt','Reduced Rt'],['Lt','Reduced Lt'],['Bil','Reduced Bil'],'CNT'])}`).join(''));
  const cal=!on('cal')?'':box('Caloric test','<p class="sub" style="margin:0">Tests each ear alone.</p>'+ch('ca',[['WNL','WNL Bil'],['Rt','Rt weakness'],['Lt','Lt weakness'],['Bil','Bil hypofunction'],'CNT'])+(c.ca==='Rt'||c.ca==='Lt'?inp('vb.cu','Unilateral weakness (%) (optional)',1):''));
  const im=K==='r'?'':box('Impression',(on('pos')?ch('im',[['bppv','BPPV'],['no','No active BPPV']])+(c.im==='bppv'?E.map(([e,t])=>`<b>${t} ear</b>${ch('c'+(e==='r'?'R':'L'),CAN,1)}`).join(''):''):'')+(on('vng')?'<b>VNG</b>'+ch('vi',[['wnl','Within normal'],['central','Central involvement'],['peripheral','Peripheral involvement']]):'')+inp('vb.ix','Other impression (optional)'));
  const mg=!on('pos')?'':box('Maneuver','<p class="sub" style="margin:0">Posterior: Epley or Semont. Horizontal: BBQ roll or Gufoni. Anterior: deep head hanging.</p>'+ch('mv',MVS.map(m=>m[0]),1)+MVS.filter(m=>vbL(c.mv).includes(m[0])).map(([m,k])=>`<b>${m}: side</b>${ch('m'+k,['Rt','Lt','Bil'])}`).join('')+(c.mv?`<b>Times</b>${ch('mt',['1','2','3'])}<b>After the maneuver</b>${ch('mo',[['resolved','Symptoms resolved'],['improved','Symptoms improved'],['did not change','No change']])}`:'')+ch('in',[['1','Instructions given']]));
  if(K==='b'&&!on('sot')&&!on('dhi')&&!on('bal'))return who+tests+pos+vng+cv+vh+cal+im+mg+fu;
  const LOB=['mild posterior LOB','mild anterior LOB','mild lateral LOB','moderate LOB'],lob=k=>sel('vb.'+k,'Loss of balance (optional)',LOB,c[k]);
  const SUP=[['without support','No support'],['with some support','Some support'],['with on/off support','On/off support'],['with support','With support']];
  return who+tests+pos+vng+cv+vh+cal+(!on('sot')?'':box('Posturography (SOT)',`<p class="sub" style="margin:0">Falls in conditions 5 and 6 usually point to a vestibular problem.</p><div class="two">${inp('vb.sot','Composite score (%)',1)}</div>${ch('sr',[['within','Within normal'],['below','Below normal']])}<b>Normal trials in each condition</b><div class="two">${[1,2,3,4,5,6].map(n=>sel('vb.c'+n,'Condition '+n,['3/3','2/3','1/3','0/3'],c['c'+n])).join('')}</div><b>Falls in conditions</b>${ch('fa',['1','2','3','4','5','6'],1)}`))+
    (!on('dhi')?'':box('DHI',inp('vb.dhi','DHI score (/100)',1)))+
    (K==='r'?box('Rehab exercises',inp('vb.ses','Session number',1)+
      `<b>Balance exercise</b>${ch('bf',[['feet together','Feet together'],['tandem feet','Tandem stance'],['one foot','One foot']])}${ch('bs',[['on a firm surface','Firm'],['on foam','Foam']])}${ch('bp',SUP)}${lob('bl')}`+
      `<b>Substitution exercise</b>${ch('sb',[['f','Firm'],['m','Foam'],['1','Board 1'],['2','Board 2'],['3','Board 3']])}${ch('sl',[['in dim light','Dim light'],['in the dark','Dark']])}${ch('sp',SUP)}${lob('so')}`+
      `<b>Adaptation exercise</b>${ch('ad',['sitting','standing','walking'])}${ch('ap',SUP)}${ch('ac',[['1','Using contrast']])}${lob('al')}`+
      inp('vb.ox','Other exercise (optional)')+`<b>Tolerance</b>${ch('tl',[['well tolerated','Well tolerated'],['tolerated with mild dizziness','Mild dizziness'],['stopped early because of dizziness','Stopped early']])}`):'')+
    (!on('bal')?'':box('Balance tests',[['rb','Romberg'],['tg','Tandem gait']].map(([k,t])=>`<b>${t}</b>${ch(k,['normal','abnormal','CNT'])}`).join('')+`<b>Fukuda</b>${ch('fk',['normal','deviates to Rt','deviates to Lt','CNT'])}`))+im+mg+fu}
function vesCheck(v){const K=vesKind(v),c=xOf(v.find=v.find||{}).vb,W=[],on=k=>vTs(c,K).includes(k),any=(...k)=>k.some(q=>c[q]);if(!K)return W;
  if(K==='r'){if(!any('bf','bs','bp','sb','sl','sp','ad','ap'))W.push('No rehab exercises were chosen.');if(on('dhi')&&!(c.dhi||'').trim())W.push('DHI score is empty.')}
  else{const R=vbL(c.cR),L=vbL(c.cL),m=MVS.filter(q=>vbL(c.mv).includes(q[0])),can={e:'posterior',s:'posterior',b:'horizontal',g:'horizontal',d:'anterior'};
    if(on('pos')){if(!any('dhr','dhl','rtr','rtl'))W.push('Positional test results are empty.');else if(!c.im)W.push('BPPV impression is not chosen.');
      if(c.im==='bppv'&&!R.length&&!L.length)W.push('BPPV: choose the ear and the canal.');
      if(c.im==='no'&&['dhr','dhl','rtr','rtl'].some(k=>c[k]==='positive'))W.push('A positional test is positive, but the impression says no active BPPV.');
      if(c.im==='no'&&m.length)W.push('A maneuver is chosen, but the impression says no active BPPV.');
      for(const [n,k] of m){const d=c['m'+k];if(!d)W.push(`${n}: choose the side.`);else if(c.im==='bppv'&&(R.length||L.length)&&(d!=='Lt'&&!R.includes(can[k])||d!=='Rt'&&!L.includes(can[k])))W.push(`${n} (${d}) does not match the BPPV ear or canal in the impression.`)}}
    if(on('vng')){if(!VNG.some(([k])=>c['n'+k]))W.push('VNG results are empty.');else if(VNG.some(([k])=>c['n'+k]==='abnormal')&&!c.vi)W.push('VNG is abnormal, but no VNG impression is chosen.');else if(c.vi==='wnl'&&VNG.some(([k])=>c['n'+k]==='abnormal'))W.push('A VNG test is abnormal, but the impression says within normal.')}}
  if(!vbL(c.pl).length&&!c.fu&&!(c.po||'').trim())W.push('Plan is empty.');return W}
function vesReport(v){const x=xOf(v.find=v.find||{}),c=x.vb,K=vesKind(v),B=[],cap=t=>t[0].toUpperCase()+t.slice(1),P=[];
  const T=vTs(c,K),on=k=>T.includes(k),tx=t=>(t||'').trim().replace(/\.$/,''),sd=t=>t==='Bil'?' bilaterally':t?` for the ${t} side`:'';
  const pair=(h,f)=>{const R=f('r'),L=f('l');return !R&&!L?[]:[`- ${h}: `+(R===L?`${R} Bil.`:[R&&`Rt: ${R}.`,L&&`Lt: ${L}.`].filter(Boolean).join(' '))]};
  const IMP=[],MG=[];
  if(on('pos')&&K!=='r'){const pn=(a,nn)=>e=>c[a+e]?c[a+e]+(c[a+e]==='positive'&&c[nn+e]?', '+c[nn+e]:''):'';
    const l=[...(c.sn?[c.sn==='none'?'- No spontaneous nystagmus was observed.':`- Spontaneous nystagmus was observed${tx(c.sd1)?', '+tx(c.sd1):''}.`]:[]),...pair('Dix-Hallpike',pn('dh','dn')),...pair('Supine roll test',pn('rt','rn'))];
    if(l.length)B.push([`Positional testing${c.wh?` (${c.wh==='bedside'?'bedside'+(tx(c.wy)?', '+tx(c.wy):''):c.wh})`:''}:`,...l]);
    if(c.im==='no')IMP.push("No evidence of active BPPV on today's positional testing");
    if(c.im==='bppv'){const R=vbL(c.cR),L=vbL(c.cL),a=CAN.flatMap(k=>R.includes(k)&&L.includes(k)?[`bilateral ${k} canal BPPV`]:[R.includes(k)&&`Rt ${k} canal BPPV`,L.includes(k)&&`Lt ${k} canal BPPV`]).filter(Boolean);IMP.push('Positional testing is suggestive of '+(a.join(' and ')||'BPPV'))}
    for(const [m,k] of MVS)if(vbL(c.mv).includes(m))MG.push(`${m} maneuver was performed${sd(c['m'+k])}`);
    if(c.mv&&c.mt)MG.push(c.mt==='1'?'Performed once':`Performed ${c.mt} times`);if(c.mv&&c.mo)MG.push(`Symptoms ${c.mo} after the maneuver`);if(c.in)MG.push('Post-maneuver instructions were given')}
  if(on('vng')&&K!=='r'){const l=VNG.filter(([k])=>c['n'+k]).map(([k,t])=>{const q=c['n'+k]==='CNT'?[]:vbL(c['x'+k]);return `- ${t}: ${c['n'+k]}${q.length?', with '+q.join(' and '):''}.`});if(l.length)B.push(['VNG:',...l]);
    if(c.vi)IMP.push(c.vi==='wnl'?'VNG findings are within normal limits':`VNG findings are suggestive of ${c.vi} involvement`)}
  if(on('cv')&&K!=='r'){const l=pair('cVEMP',e=>c['cv'+e]||'').map(t=>t.slice(9));if(l.length){const w=tx(c.cw),cn=c.cvr==='CNT'||c.cvl==='CNT';B.push(['cVEMP:',(cn&&w&&l[0]==='CNT Bil.'?`CNT Bil due to ${w}.`:cap(l[0])+(cn&&w?` CNT due to ${w}.`:''))+(c.cm?` Higher amplitude in the ${c.cm} ear.`:'')])}}
  if(on('vh')&&K!=='r'){const l=VHC.filter(([k])=>c[k]).map(([k,t])=>`- ${t} canals: ${c[k]==='CNT'?'CNT':c[k]==='WNL'?'VOR gain WNL Bil':c[k]==='Bil'?'reduced VOR gain Bil':`reduced VOR gain on the ${c[k]} side`}.`);if(l.length)B.push(['vHIT:',...l])}
  if(on('cal')&&c.ca&&K!=='r'){const u=digits(c.cu||'');B.push(['Caloric test:',`- ${c.ca==='WNL'?'WNL Bil':c.ca==='CNT'?'CNT':c.ca==='Bil'?'Bilateral hypofunction':`${c.ca} unilateral weakness${u&&+u<=100?` (${u}%)`:''}`}.`])}
  if(tx(c.ix)&&K!=='r')IMP.push(tx(c.ix));
  {const O=[],and=a=>a.length>1?a.slice(0,-1).join(', ')+' and '+a.at(-1):a[0]||'',cs=a=>`condition${a.length>1?'s':''} ${and(a)}`,ok=t=>t&&+digits(t)<=100;
    const tr=['3/3','2/3','1/3','0/3'].map(t=>[t,[1,2,3,4,5,6].filter(n=>c['c'+n]===t)]).filter(([,a])=>a.length),fa=vbL(c.fa).sort();
    const sot=!on('sot')?[]:[(ok(c.sot)||c.sr)&&[ok(c.sot)&&`composite score of ${digits(c.sot)}%`,c.sr==='within'?'within the normal range':c.sr&&'below the normal range'].filter(Boolean).join(', '),tr.length&&(tr.length===1&&tr[0][1].length===6?`normal trials: ${tr[0][0]} in all conditions`:'normal trials: '+tr.map(([t,a])=>`${t} in ${cs(a)}`).join('; ')),fa.length&&`falls were noted in ${cs(fa)}`].filter(Boolean);
    if(sot.length)O.push('- Posturography SOT: '+sot.join('. ').replace(/\. ([a-z])/g,(m,a)=>'. '+a.toUpperCase())+'.');
    if(on('dhi')&&ok(c.dhi)){const n=+digits(c.dhi);O.push(`- DHI: ${n}/100, indicating ${n<16?'no handicap':n<=34?'a mild handicap':n<=52?'a moderate handicap':'a severe handicap'}.`)}
    for(const [k,h] of [['rb','Romberg'],['tg','Tandem gait'],['fk','Fukuda']])if(on('bal')&&c[k])O.push(`- ${h}: ${c[k]}.`);
    if(O.length)B.push(['Objective:',...O]);
    if(K==='r'){const lb=k=>c[k]&&`(${c[k]})`,stance={'tandem feet':'tandem stance','feet together':'standing with feet together','one foot':'standing on one foot'}[c.bf],sb={f:'standing on a firm surface',m:'standing on foam'}[c.sb]||(c.sb?`balance board (${c.sb})`:'');
      const e=[(c.bf||c.bs||c.bp||c.bl)&&['Balance exercise:',stance,c.bs,c.bp,lb('bl')],(c.sb||c.sp||c.sl||c.so)&&['Substitution exercise:',sb,c.sp,c.sl,lb('so')],(c.ad||c.ac||c.ap||c.al)&&['Adaptation exercise:',c.ad&&(c.ad==='walking'?'while ':'in ')+c.ad,c.ap,c.ac&&'using contrast',lb('al')],(c.ox||'').trim()&&[c.ox.trim().replace(/\.$/,'')]].filter(Boolean).map(a=>'- '+a.filter(Boolean).join(' ')+'.');
      if(c.tl)e.push(`- The session was ${c.tl}.`);if(e.length)B.push([`Vestibular rehabilitation${c.ses?' #'+digits(c.ses):''}:`,...e])}
    if(IMP.length)B.push(['Impression:',...IMP.map(t=>`- ${cap(t)}.`)]);if(MG.length)B.push(['Management:',...MG.map(t=>`- ${t}.`)]);
    const pl=vbL(c.pl),by=c.fu?(/^as/.test(c.fu)?' '+c.fu:' in '+c.fu):'';if(K!=='r'){if(pl.includes('ex'))P.push('Results were explained to the patient'+(c.ew?c.ew==='family'?' and family':` and the patient's ${c.ew}`:''));if(pl.includes('vc'))P.push('F/U with Vestibular Clinic'+(by||' as scheduled'));if(pl.includes('re'))P.push('Repeat the assessment at the first available appointment');if(pl.includes('ent'))P.push('Continue F/U with ENT');if(pl.includes('neu'))P.push('Referral to neurology');if(pl.includes('mri'))P.push('MRI is recommended to rule out central/retrocochlear pathology')}
    if(pl.includes('home'))P.push('Continue home-based exercises as instructed');if(pl.includes('rehab'))P.push('F/U for vestibular rehabilitation'+(K==='r'?by||' as scheduled':''));if(pl.includes('vft'))P.push('F/U for vestibular function test (VFT)');if(pl.includes('dc'))P.push(K==='r'?'Discharge from vestibular rehabilitation':'Discharge from Vestibular Clinic')}
  if((c.po||'').trim())P.push(c.po.trim());
  if(c.fu&&!vbL(c.pl).includes(K==='r'?'rehab':'vc'))P.push(/^as/.test(c.fu)?'F/U '+c.fu:`F/U in ${c.fu}`);
  return {B,P,seen:(c.seen||'').trim()}}
const planLines=x=>x.plan.list.map(p=>[p.a,p.c,(p.w||'').trim()].filter(Boolean).join(' '));
const xGet=(x,e,k)=>x.ear==='bil'?((x.r?.[k]||'')===(x.l?.[k]||'')?x.r?.[k]||'':''):x[x.ear]?.[k]||'';
function xHTML(c){const x=xOf(c);if(x.on.dev===undefined&&hasHA(S.v))x.on.dev=true;
  const seg=k=>`<span class="seg">${[['bil','Bil'],['r','Rt'],['l','Lt']].map(([v,t])=>`<button type="button" data-xe="${k}.${v}" aria-pressed="${x[k].ear===v}">${t}</button>`).join('')}</span>`;
  const inp=(path,lab,num,ph)=>{const [k,f]=path.split('.');return `<label>${lab}<input class="inp" data-x="${path}" ${num?'data-num="1" inputmode="decimal" dir="ltr" maxlength="5"':'maxlength="80"'} placeholder="${ph||''}" autocomplete="off" value="${esc(x[k][f]||'')}"></label>`};
  const sel=(path,lab,opts,cur)=>`<label>${lab}<select class="inp" data-x="${path}"><option value="">—</option>${opts.map(o=>`<option ${o===cur?'selected':''}>${o}</option>`).join('')}</select></label>`;
  const rows=k=>[['r','Rt'],['l','Lt'],['b','Bil']].map(([e,E])=>{const nr=!!x[k][e+'n'],f=(n,l,off)=>`<label>${l}<input class="inp" data-x="${k}.${e+n}" data-num="1" inputmode="decimal" dir="ltr" maxlength="5" autocomplete="off" aria-label="${E} ${l}" ${off?'disabled':''} value="${off?'':esc(x[k][e+n]||'')}"></label>`;
    return `<div class="xr ${k.slice(0,3)}"><b>${E}</b><button type="button" class="nr" data-xn="${k}.${e}" aria-pressed="${nr}" aria-label="${E} no response">NR</button>${/^srt/.test(k)?f('','dBHL',nr):f('','%',nr)+f('d','at dBHL')}${f('m','Masking')}</div>`}).join('');
  // the Aided box holds its own PTA, SRT and WRS, apart from the unaided ones
  const out=k=>`<p class="fxo" id="xo_${k}" aria-live="polite">${esc(xLines(c,k).join(' ')||'—')}</p>`;
  const B={pt:()=>`<div class="two">${inp('pt.name','Patient name')}${inp('pt.age','Age',0,'e.g. 8')}</div>`,sig:()=>inp('sig.t','Signature',0,'e.g. Emad, AUD Intern'),
    dev:()=>{const o=x.dev,on=v=>o.ear==='bil'?o.r===v&&o.l===v:o[o.ear]===v;return `<div class="chips">${DEVS.map(v=>`<button type="button" data-xd="${v}" aria-pressed="${on(v)}">${v}</button>`).join('')}</div>${inp('dev.t',o.r==='Other'||o.l==='Other'?'Write the type':'Model (optional)',0,'e.g. Audéo')}`},
    oae:()=>{const o=x.oae,on=v=>o.ear==='bil'?o.r===v&&o.l===v:o[o.ear]===v;return `<div class="chips">${['present','present except','absent','partially present','CNT'].map(v=>`<button type="button" data-xo="${v}" aria-pressed="${on(v)}">${v}</button>`).join('')}</div>${on('present except')?`<p class="sub">Except at (kHz), tap one or more</p><div class="chips">${DPF.map(f=>`<button type="button" data-xq="${f}" aria-pressed="${(o.ear==='bil'?['r','l']:[o.ear]).every(e=>(o[e+'x']||[]).includes(f))}">${f}</button>`).join('')}</div>`:''}`},
    srt:()=>rows('srt'),wrs:()=>rows('wrs')};
  for(const k in PTAS)B[k]=()=>{const w=xGet(x[k],0,'w'),c=(v,t,off)=>`<button type="button" data-xw="${k}.${v}" ${off?'disabled style="opacity:.4"':''}>${t}</button>`;return `<p class="fxo" style="direction:ltr" aria-live="polite">${esc(w.split('|').join(' ')||'Tap the words in order')}</p>
<p class="wl">Degree</p><div class="chips wg dg">${['WNL','borderline',...DEGS.slice(1)].map(v=>c(v,v)).join('')}</div>
<p class="wl">Configuration</p><div class="chips wg cf">${[...LINKS.filter(v=>v!=='to'),...SHAPES].map(v=>c(v,v,!w)).join('')}</div>
<div class="chips wg w3">${c('to','to',!w)}${c('<','⌫ Undo',!w)}${c('x','Clear',!w)}</div>
<div class="two">${sel(k+'.t','Type',TYPS,xGet(x[k],0,'t'))}</div><label>Note (optional)<input class="inp" data-x="${k}.n" maxlength="80" placeholder="e.g. NR at 1 &amp; 2 kHz" autocomplete="off" value="${esc(xGet(x[k],0,'n'))}"></label><div class="two">${sel(k+'.tr','Done using',['headphones','inserts',k==='pta'?'sound field':'speaker'],x[k].tr)}${sel(k+'.bo','Booth',['1','2','3','4','11','12','13','14','16A','16B'].map(n=>'booth '+n),x[k].bo)}${sel(k+'.rel','Reliability',['good','fair','poor'],x[k].rel)}</div>`};
  const apta=B.aid;B.aid=()=>`<div class="fxh"><b class="ua">PTA</b>${seg('aid')}</div>${apta()}${out('aid')}<b class="ua">SRT</b>${rows('srtA')}${out('srtA')}<b class="ua">WRS</b>${rows('wrsA')}${out('wrsA')}`;
  const nm=(k,n)=>x.on.aid&&UNAID.includes(k)?'Unaided '+n:n;
  const ch=(p,on,t)=>`<button type="button" data-xp="${p}" aria-pressed="${!!on}">${t}</button>`,pl=x.plan.list;
  const plan=`<div class="fx" role="group" aria-label="Plan"><div class="fxh"><b>Plan</b></div><p class="sub">Tap again to add another one</p><div class="chips">${ch('add.Follow up',0,'+ Follow up')}${ch('add.Referral',0,'+ Referral')}${ch('dc',pl.some(p=>p.a==='Discharge'),'Discharge')}</div>${pl.map((p,i)=>p.a==='Discharge'?'':`<div class="pc" role="group" aria-label="${p.a} ${i+1}"><div class="fxh"><b>${p.a}</b><button type="button" class="rm" data-xp="rm.${i}" aria-label="Remove this ${p.a}">✕ Remove</button></div><div class="chips">${CLIN.map((n,j)=>ch(`c.${i}.${j}`,p.c===n,n)).join('')}</div><input class="inp" data-x="plan.${i}" maxlength="60" autocomplete="off" aria-label="${p.a} when (optional)" placeholder="When? e.g. after 3 months" value="${esc(p.w||'')}"></div>`).join('')}<p class="fxo" id="xo_plan" style="white-space:pre-line" aria-live="polite">${esc(planLines(x).join('\n')||'—')}</p></div>`;
  const VK=vesKind(S.v),CI=isCI(S.v),XL=VK?XP.filter(([k])=>!['pt','sig'].includes(k)):CI?XP.filter(([k])=>!['pt','sig','aid'].includes(k)).map(([k,n])=>[k,k==='dev'?'CI type':n]):XP;
  if(VK)return vesHTML(x,inp,sel,VK);
  return (CI?ciHTML(x,inp,sel,rows):'')+`<b>Optional: tap to add, tap again to remove</b><div class="chips">${XL.map(([k,n])=>`<button type="button" data-xt="${k}" aria-pressed="${!!x.on[k]}">${x.on[k]?'✓':'+'} ${n}</button>`).join('')}</div>`+
    XL.filter(([k])=>x.on[k]).map(([k,n])=>`<div class="fx${k==='aid'?' aidbox':''}" role="group" aria-label="${nm(k,n)}"><div class="fxh"><b>${nm(k,n)}</b>${k==='oae'||k==='dev'||k!=='aid'&&PTAS[k]?seg(k):''}</div>${B[k]()}${['pt','sig','aid'].includes(k)?'':out(k)}</div>`).join('')+plan}
// report lines of one optional test, written like the clinic's reports
function xLines(c,k){const x=xOf(c);if(k==='dev'){const p=devPick(c);return p?[`${p.k}: ${p.s}`]:[]}const ad=/A$/.test(k),bk=ad?k.slice(0,-1):k;if(!x.on[ad?'aid':k])return [];const v=x[k];
  const lv=n=>v[n]+' dBHL';
  if(k==='oae'){if(!v.r&&!v.l)return [];const R=dpText(v,'r'),L=dpText(v,'l');return R===L?[`DPOAEs: ${R} Bil.`]:['DPOAEs:',...(R?[`Rt: ${R}.`]:[]),...(L?[`Lt: ${L}.`]:[])]}
  if(bk==='srt'||bk==='wrs'){const one=e=>!v[e+'n']&&!v[e]?'':(v[e+'n']?'NR':bk==='srt'?lv(e):v[e]+'%')+(bk==='wrs'&&v[e+'d']?' at '+lv(e+'d'):'')+(v[e+'m']?` (masking ${lv(e+'m')})`:'');
    const o=[['r','Rt'],['l','Lt'],['b','Bil']].filter(([e])=>one(e)).map(([e,E])=>e==='b'?one(e)+' Bil':`${E}: ${one(e)}`),H=bk.toUpperCase()+':';return o.length?(o.length===1&&one('b')?[H+' '+o[0]]:[H,...o]):[]}
  const one=(e,bil)=>{const p=v[e];const z=wText(p);if(!z&&!p.n)return '';const t=!z?'':z==='WNL'?'WNL':[z,(p.t||'').replace(/ \(.+/,'')||'HL'].join(' ');return (t?[t+(bil?' Bil':''),p.n]:[p.n+(bil?' Bil':'')]).filter(Boolean).join(', ')};
  const R=one('r'),L=one('l');if(!R&&!L)return [];
  const how=[v.tr&&(v.tr==='sound field'?'in sound field':'using '+v.tr),v.bo&&'in '+v.bo,v.rel&&`with ${v.rel} reliability`].filter(Boolean).join(' '),h=PTAS[k]+(how?' was done '+how:'');
  const out=R===L?[`${h}: ${wText(v.r)==='WNL'?'hearing ':''}${one('r',1)}.`]:[h+':',...(R?[`Rt: ${R}.`]:[]),...(L?[`Lt: ${L}.`]:[])];
  if(['r','l'].some(e=>/CNT/.test(v[e].t||'')))out.push('BC: CNT.');return out}
async function xTap(b){const c=S.v.find=S.v.find||{},x=xOf(c),d=b.dataset;
  if(d.xt){const k=d.xt;x.on[k]=!x.on[k];if(x.on[k]&&TDEF[k]){x[k].tr??=TDEF[k];x[k].rel??='good'}if(k==='pt'&&!x.on.pt)x.pt={};if(k==='sig'&&x.on.sig&&!x.sig.t)x.sig.t=(await getM('sig'))||''}
  else if(d.xn){const [k,e]=d.xn.split('.');x[k][e+'n']=!x[k][e+'n'];if(x[k][e+'n'])x[k][e]=''}
  else if(d.xp){const [k,i,j]=d.xp.split('.'),l=x.plan.list;if(k==='add'){const n=l.findIndex(p=>p.a==='Discharge');l.splice(n<0?l.length:n,0,{a:i,c:'',w:''})}else if(k==='rm')l.splice(+i,1);else if(k==='c')l[+i].c=l[+i].c===CLIN[+j]?'':CLIN[+j];else{const n=l.findIndex(p=>p.a==='Discharge');n<0?l.push({a:'Discharge'}):l.splice(n,1)}}
  else if(d.xd){const o=x.dev,es=o.ear==='bil'?['r','l']:[o.ear],off=es.every(e=>o[e]===d.xd);es.forEach(e=>o[e]=off?'':d.xd)}
  else if(d.xv==='!vng.1'){const c=x.vb,all=VNG.every(([k])=>c['n'+k]==='WNL');for(const [k] of VNG)c['n'+k]=all?'':'WNL'}
  else if(d.xv){const m=d.xv[0]==='*',q=m?d.xv.slice(1):d.xv,i=q.indexOf('.'),k=q.slice(0,i),w=q.slice(i+1),c=x.vb;if(m){const l=vbL(c[k]);c[k]=(l.includes(w)?l.filter(y=>y!==w):[...l,w]).join('|')}else c[k]=c[k]===w?'':w}
  else if(d.xc){const i=d.xc.indexOf('.'),k=d.xc.slice(0,i),w=d.xc.slice(i+1);x.ci[k]=x.ci[k]===w?'':w}
  else if(d.xq){const o=x.oae,es=o.ear==='bil'?['r','l']:[o.ear],off=es.every(e=>(o[e+'x']||[]).includes(d.xq));es.forEach(e=>{const l=(o[e+'x']||[]).filter(f=>f!==d.xq);o[e+'x']=off?l:[...l,d.xq]})}
  else if(d.xw){const [k,v]=d.xw.split('.'),p=x[k],w=wAdd(xGet(p,0,'w'),v);(p.ear==='bil'?['r','l']:[p.ear]).forEach(e=>p[e].w=w)}
  else if(d.xe){const [k,e]=d.xe.split('.');x[k].ear=e}
  else{const o=x.oae,es=o.ear==='bil'?['r','l']:[o.ear],off=es.every(e=>o[e]===d.xo);es.forEach(e=>o[e]=off?'':d.xo)}
  const a=['xv','xc','xq','xw','xt','xe','xo','xn','xp','xd'].find(n=>d[n]);$('#rfqX').innerHTML=xHTML(c);$(`#rfqX [data-${a}="${d[a]}"]`)?.focus({preventScroll:true})}
function xInput(t){const c=S.v.find=S.v.find||{},x=xOf(c),[k,f]=t.dataset.x.split('.');if(k==='plan'){x.plan.list[+f].w=t.value;$('#xo_plan').textContent=planLines(x).join('\n')||'—';return}if(t.dataset.num){const n=numFix(t.value).replace('-','');if(n!==t.value)t.value=n}
if(PTAS[k]&&f.length===1){const p=x[k];if(p.ear==='bil'){const m={};for(const n of 'wtn')m[n]=xGet(p,0,n);p.r={...m};p.l={...m};p.r[f]=p.l[f]=t.value}else p[p.ear][f]=t.value;}else x[k][f]=t.value;
  if(k==='sig')setM('sig',t.value);const o=$('#xo_'+k);if(o)o.textContent=xLines(c,k).join(' ')||'—'}
// phones type the decimal point as . or , or ٫ and may use Arabic digits: accept them all
function numFix(x){x=x.replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[,٫،]/g,'.').replace(/[−–]/g,'-');
  const neg=x.trim().startsWith('-');x=x.replace(/[^\d.]/g,'');const i=x.indexOf('.');if(i>=0)x=x.slice(0,i+1)+x.slice(i+1).replace(/\./g,'');return (neg?'-':'')+x}
function fxTap(b){const c=S.v.find=S.v.find||{},f=fxOf(c);
  if(b.dataset.fe)f[b.dataset.fe[0]].ear=b.dataset.fe.slice(1);
  else{const k=b.dataset.fo[0],s=f[k],o=(k==='o'?OTO:TYM)[+b.dataset.fo.slice(1)],es=s.ear==='bil'?['r','l']:[s.ear],off=es.every(e=>s[e]===o);
    es.forEach(e=>{const nv=off?'':o;if(s[e]!==nv){s[e]=nv;s['n'+e]=''}})}
  const q=b.dataset.fe?`[data-fe="${b.dataset.fe}"]`:`[data-fo="${b.dataset.fo}"]`;$('#rfqFx').innerHTML=fxHTML(c);$('#rfqFx '+q)?.focus({preventScroll:true})}
const root=document.createElement('div');root.id='rfq';root.hidden=true;root.dir='ltr';root.lang='en';document.body.append(root);
let S={sc:'login'};
function go(sc,x={}){S={sc,...x};root.hidden=false;render();root.scrollTop=0}
function re(){const y=root.scrollTop;render();root.scrollTop=y}
const AFl=['250','500','1k','2k','4k','8k'];
const V={
login:()=>`<div class="card" style="max-width:420px;margin:8vh auto 0;width:100%"><h2>Clinician sign-in</h2><label>Clinician code<input id="rfqPw" class="inp" type="password" inputmode="numeric" autocomplete="off"></label>
<p class="msg bad">${esc(S.msg||'')}</p><div class="row"><button class="b g" data-a="close">Back</button><button class="b" data-a="login">Sign in</button></div></div>`,
home:()=>`<div class="card"><h2>Open a visit</h2><p class="sub">Scan the QR on the patient's phone. Or just type the patient\u2019s file number.</p>
<button class="b" data-a="cam">Scan QR with camera</button><div id="rfqReader" style="display:none;border-radius:14px;overflow:hidden"></div>
<label class="b g" style="flex-direction:row">Or choose a photo of the QR<input id="rfqScan" type="file" accept="image/*" hidden></label>
<label>Code or file number<input id="rfqQ" class="inp" dir="ltr" autocomplete="off" value="${esc(S.q||'')}"></label><p class="msg bad">${esc(S.msg||'')}</p><button class="b" data-a="open">Open</button></div>
<div class="card"><h2>Recent visits on this device</h2>${S.recent?.length?S.recent.map(v=>`<button class="vl" data-a="visit" data-k="${esc(v.id)}"><span>File ${esc(v.file||'—')} · ${v.vt==='ves'?'Vestibular':v.vt==='ci'?'Cochlear implant':v.vt==='ha'?'Hearing aid':'PTA'}</span><span>${esc(fmt(v.created))}</span></button>`).join(''):'<p class="sub">None yet.</p>'}</div>
<div class="card"><h2>Settings</h2><label>Keep visits for (days)<input id="rfqKeep" class="inp" type="number" min="1" max="365" value="${S.keep||30}"></label>
<div class="row"><button class="b g" data-a="keep">Save</button><button class="b g" data-a="clear" style="color:#94493F">${S.cc?'Sure? Tap again':'Clear all visits'}</button></div><p class="msg good">${esc(S.info||'')}</p></div>`,
list:()=>`<div class="card"><h2>Visits for file ${esc(S.file)}</h2>${S.vs.map(v=>`<button class="vl" data-a="visit" data-k="${esc(v.id)}"><span>${v.vt==='ves'?'Vestibular':v.vt==='ci'?'Cochlear implant':v.vt==='ha'?'Hearing aid programming':'Hearing assessment'}</span><span>${esc(fmt(v.created))}</span></button>`).join('')}<button class="b g" data-a="home">Back</button></div>`,
visit:()=>{const v=S.v,c=v.find||{},ag=c.ag||{},f=flagsOf(v),dis=c.dis||{};
  const cell=(id,vals,i)=>`<input inputmode="numeric" id="${id}${i}" value="${esc(vals?.[i]??'')}" aria-label="${id} ${i}">`;
  const row=(id,lab,n,vals)=>`<tr><th>${lab}</th>${Array.from({length:6},(_,i)=>(n===4&&(i===0||i===5))?'<td></td>':`<td>${cell(id,vals,n===4?i-1:i)}</td>`).join('')}</tr>`;
  return `<div class="card"><h2>File ${esc(v.file||'—')}${v.age?`<span class="sub">Age ${esc(v.age)}</span>`:''}</h2><p class="sub">${vtName(v)} · ${esc(fmt(v.created))}</p>
${f.length?`<div class="flag">Red flags: ${esc(f.join('; '))}</div>`:''}
<b>Case history (patient answers)</b><ul class="hx">${hxLines(v).map(l=>`<li class="${l.k==='f'?'f':''}">${esc(l.s)}</li>`).join('')||'<li>—</li>'}</ul></div>
<div class="card"><h2>Findings &amp; report</h2>
<div id="rfqFx">${vesKind(v)?'':fxHTML(c)}</div>
<div id="rfqX">${xHTML(c)}</div>
<button class="b" data-a="gen">Write report</button>
${(w=>w.length?`<div class="flag" id="rfqChk"><b>Check before sending</b><ul style="margin:4px 0 0;padding-inline-start:18px">${w.map(t=>`<li>${esc(t)}</li>`).join('')}</ul></div>`:'')(v.report?vesCheck(v):[])}
<label>Report<textarea id="rfqRep" class="inp" style="min-height:260px">${esc(v.report||'')}</textarea></label>
${isCI(v)&&v.report?`<b>Preview</b><div id="rfqSw" style="overflow:hidden;border:1px solid #c9ced6;border-radius:8px">${sheet(v)}</div>`:''}
<p class="msg good" aria-live="polite">${esc(S.info||'')}</p></div>
<div class="card"><p class="msg ${S.pdfBad?'bad':'good'}" aria-live="polite">${esc(S.pdf||'')}</p>
<div class="row"><button class="b" data-a="save" ${S.busy?'disabled':''}>${S.busy?'Making PDF…':'Download PDF'}</button><button class="b g" data-a="copy">Copy for EMR</button></div>
<button class="b g" data-a="home">Back to visits</button></div>`},
};
function render(){const top=`<div class="bar"><b>Rafeeq · Clinician</b>${authed?`<button class="b g" data-a="close">Rafeeq tools</button><button class="b g" data-a="logout">Sign out</button>`:''}</div>`;
  root.innerHTML=`<div class="in">${top}${(V[S.sc]||V.login)()}</div>`;fitSheet();if(S.sc==='login')setTimeout(()=>$('#rfqPw')?.focus(),30)}
const num=id=>{const x=$('#'+id)?.value.trim();return x===''||x==null||isNaN(Number(x))?null:Number(x)};
function readV(){const v=S.v;if(!v||!$('#rfqFx'))return;fxSync(v.find=v.find||{});v.report=$('#rfqRep').value}
async function home(x={}){go('home',{keep:(await getM('keepDays'))||30,recent:(await allV()).sort((a,b)=>b.created-a.created).slice(0,8),...x})}
root.addEventListener('keydown',e=>{if(e.key!=='Enter')return;if(e.target.id==='rfqPw'){e.preventDefault();act('login')}if(e.target.id==='rfqQ'){e.preventDefault();act('open')}});
root.addEventListener('change',async e=>{const t=e.target,f=t.files?.[0];if(!f)return;
  if(t.id==='rfqScan'){const txt=await decodeImg(f);return gotText(txt||'')}
  if(t.id==='rfqImg'){readV();if(S.img)URL.revokeObjectURL(S.img);S.img=URL.createObjectURL(f);if(S.v.find)S.v.find.agOk=false;re()}});
root.addEventListener('input',e=>{if(e.target.id==='rfqRep'&&$('#rfqSw')){S.v.report=e.target.value;$('#rfqSw').innerHTML=sheet(S.v);fitSheet();return}if(e.target.dataset?.x&&S.v){xInput(e.target);return}const d=e.target.dataset?.fn;if(!d||!S.v)return;const c=S.v.find;if(d[0]==='t'){const t=e.target,n=numFix(t.value);if(n!==t.value)t.value=n}fxOf(c)[d[0]]['n'+d[1]]=e.target.value;fxSync(c);$('#fxo_'+d[0]).textContent=(d[0]==='o'?c.oto:c.tymp)||'—'});
root.addEventListener('click',e=>{const g=e.target.closest('button[data-sg]');if(g){e.preventDefault();const i=$(`[data-fn="${g.dataset.sg}"]`);i.value=i.value.startsWith('-')?i.value.slice(1):'-'+i.value;i.dispatchEvent(new Event('input',{bubbles:true}));i.focus();return}
  const y=e.target.closest('button[data-xt],button[data-xe],button[data-xo],button[data-xn],button[data-xp],button[data-xd],button[data-xw],button[data-xq],button[data-xc],button[data-xv]');if(y&&authed&&S.v){xTap(y);return}
  const x=e.target.closest('button[data-fe],button[data-fo]');if(x&&authed&&S.v){fxTap(x);return}const b=e.target.closest('button[data-a]');if(b)act(b.dataset.a,b.dataset.k)});
async function act(a,k){
  if(a==='close'){stopCam();root.hidden=true;return}
  if(a==='login'){const lk=(await getM('lock'))||{f:0,u:0};if(Date.now()<lk.u)return go('login',{msg:`Too many tries. Try again in ${Math.ceil((lk.u-Date.now())/60e3)} min.`});
    if(await hashPw($('#rfqPw').value)===PIN.hash){CODE=$('#rfqPw').value;await setM('lock',{f:0,u:0});authed=true;document.body.classList.add('staff');bump();S.tester=(await getM('tester'))||'';await purge();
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
  case 'gen':readV();if(isCI(S.v)){const x=xOf(S.v.find);if(!x.sig.t)x.sig.t=(await getM('sig'))||''}S.v.report=S.v.auto=report(S.v);await putV(S.v);S.info='Report written. Edit it if needed.';return re();
  case 'save':readV();autoReport(S.v);await putV(S.v);return savePdf();
  case 'copy':readV();autoReport(S.v);await putV(S.v);try{const t=cleanReport(S.v);try{if(!t.includes('\t'))throw 0;await navigator.clipboard.write([new ClipboardItem({'text/plain':new Blob([t],{type:'text/plain'}),'text/html':new Blob([bodyHtml(t)],{type:'text/html'})})])}catch(_){await navigator.clipboard.writeText(t)}S.info='Copied ✓'}catch(e){S.info="Couldn't copy. Select the report text and copy it."}return re();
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
function welExtras(){const pk=document.getElementById('welPick');if(pk&&!document.getElementById('rfqWelEntry')){const d=document.createElement('div');d.className='rfq-open';d.innerHTML='<button class="rfq-lnk" id="rfqWelEntry">دخول الأخصائي</button>';pk.append(d);d.firstChild.onclick=()=>authed?home():go('login',{})}
  const ok=document.getElementById('welOk');if(ok&&!ok.dataset.rfq){ok.dataset.rfq='1';ok.addEventListener('click',()=>setTimeout(()=>{const b=document.querySelector('#start [data-s]'),pt=document.getElementById('pt');if(b&&pt&&!pt.classList.contains('on'))b.click()},80))}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',welExtras);else welExtras();
window.RFQ={askFile,handoff,fromHash};
})();
