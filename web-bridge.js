/* © برمجة وتطوير: محمد عوض الله — بديل المتصفح لواجهة Android: الصوت والتخزين والتفسير */
(()=>{
const AUDIO='https://everyayah.com/data/',API='https://api.quranpedia.net/v1/';
const CACHE='quran-audio-v1',SAVER='Menshawi_16kbps',FULL='Minshawy_Murattal_128kbps';
/* مقطع صامت قصير: تشغيله داخل لمسة المستخدم يسمح لـ iOS بتشغيل الصوت بعد اكتمال التحميل */
const silent=(()=>{const n=800,b=new Uint8Array(44+n),v=new DataView(b.buffer),s=(o,t)=>[...t].forEach((c,i)=>b[o+i]=c.charCodeAt(0));
 s(0,'RIFF');v.setUint32(4,36+n,true);s(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);
 v.setUint32(24,8000,true);v.setUint32(28,8000,true);v.setUint16(32,1,true);v.setUint16(34,8,true);s(36,'data');v.setUint32(40,n,true);b.fill(128,44);
 return URL.createObjectURL(new Blob([b],{type:'audio/wav'}))})();
const audio=new Audio();audio.preload='auto';
let current=-1,loaded=-1,unlocked=false,blobUrl=null,count=0,bytes=0;
const pending=new Map();
const url=(f,s,a)=>AUDIO+f+'/'+String(s).padStart(3,'0')+String(a).padStart(3,'0')+'.mp3';
const open=()=>caches.open(CACHE);
async function measure(){try{const c=await open(),keys=await c.keys();let n=0,t=0;
 for(const k of keys){if(!k.url.startsWith(AUDIO))continue;const r=await c.match(k);n++;t+=+r.headers.get('x-size')||0}count=n;bytes=t}catch(e){}}
async function cached(u){try{const r=await (await open()).match(u);return r?await r.blob():null}catch(e){return null}}
/* يعيد ملف الآية من الذاكرة أو يحمّله ويحفظه */
function download(folder,s,a){
 const u=url(folder,s,a);if(pending.has(u))return pending.get(u);
 const job=(async()=>{
  let b=await cached(u);if(b)return b;
  if(folder===SAVER){b=await cached(url(FULL,s,a));if(b)return b}
  const r=await fetch(u);
  if(r.status===404&&folder===SAVER)return download(FULL,s,a);
  if(!r.ok)throw new Error('HTTP '+r.status);
  b=await r.blob();if(!b.size)throw new Error('empty');
  try{await (await open()).put(u,new Response(b,{headers:{'Content-Type':'audio/mpeg','x-size':String(b.size)}}));count++;bytes+=b.size}catch(e){}
  return b})();
 pending.set(u,job);job.finally(()=>pending.delete(u)).catch(()=>{});return job;
}
function start(){const t=loaded;
 audio.play().catch(e=>{if(t!==current)return;
  if(e.name==='NotAllowedError')onAudio('paused',t);else if(e.name!=='AbortError')onAudio('error',t,e.name)})}
audio.addEventListener('playing',()=>{if(loaded===current)onAudio('playing',current)});
audio.addEventListener('pause',()=>{if(loaded===current&&!audio.ended)onAudio('paused',current)});
audio.addEventListener('ended',()=>{if(loaded===current)onAudio('ended',current)});
audio.addEventListener('error',()=>{if(loaded===current&&current>=0)onAudio('error',current)});
function halt(){loaded=-1;audio.pause()}

async function findTafsir(s,a){
 const key=API+'cache/tafsir/'+s+'_'+a;
 try{const r=await (await open()).match(key);if(r)return await r.text()}catch(e){}
 const ids=[];
 try{const books=await (await fetch(API+'surah/tafsirs/'+s)).json();books.forEach(b=>{if(JSON.stringify(b).includes('الشعراوي'))ids.push(b.id)})}catch(e){}
 [18,27803].forEach(i=>ids.includes(i)||ids.push(i));
 let failure=null;
 for(const id of ids){try{
  const r=await fetch(API+'ayah/'+s+'/'+a+'/book/'+id);
  if(r.status===404||r.status===400)continue;if(!r.ok)throw new Error('HTTP '+r.status);
  const j=await r.json();if(!JSON.stringify(j.book||{}).includes('الشعراوي'))continue;
  const items=(j.content||[]).filter(x=>x.text&&x.text.trim());if(!items.length)continue;
  const data=JSON.stringify({parts:items.map(x=>x.text.trim()),range:items[0].ayahs||''});
  try{await (await open()).put(key,new Response(data))}catch(e){}return data}catch(e){failure=e}}
 if(failure)throw failure;return JSON.stringify({parts:[]});
}
window.Android={
 play(folder,s,a,token){
  current=token;halt();
  if(!unlocked){unlocked=true;audio.src=silent;audio.play().catch(()=>{})}
  download(folder,s,a).then(b=>{if(token!==current)return;
    if(blobUrl)URL.revokeObjectURL(blobUrl);blobUrl=URL.createObjectURL(b);loaded=token;audio.src=blobUrl;start()})
  .catch(async()=>{if(token!==current)return; /* إن منع المتصفح الحفظ نشغّل مباشرة من الإنترنت */
    loaded=token;audio.src=url(folder,s,a);start()});
 },
 prefetch(folder,s,a){download(folder,s,a).catch(()=>{})},
 toggle(token){if(token!==current)return;if(loaded!==token){onAudio('error',token);return}audio.paused?start():audio.pause()},
 stop(){current=-1;halt()},
 audioInfo(){return count+':'+bytes+':0'},
 clearAudio(){count=0;bytes=0;caches.delete(CACHE)},
 tafsir(s,a,req){findTafsir(s,a).then(d=>onTafsir(req,d)).catch(()=>onTafsir(req,null))}
};
measure();

/* ===== العمل دون إنترنت: حفظ ملفات التطبيق وخطوط المصحف ===== */
async function prepare(){
 const note=document.getElementById('offline');
 if(!('serviceWorker'in navigator)||!window.caches){note.textContent='';return}
 try{
  await navigator.serviceWorker.register('sw.js');navigator.storage?.persist?.();
  const c=await caches.open(APP_CACHE);let done=0;
  for(const f of APP_FILES){
   if(!await c.match(f)){const r=await fetch(f,{cache:'reload'});if(!r.ok)throw new Error(f);await c.put(f,r)}
   note.textContent=`جارٍ تجهيز العمل دون إنترنت: ${AR(Math.round(++done/APP_FILES.length*100))}٪`}
  for(const k of await caches.keys())if(k.startsWith('quran-app-')&&k!==APP_CACHE)await caches.delete(k);
  note.textContent='✓ المصحف جاهز للعمل دون إنترنت';
 }catch(e){note.textContent='لم يكتمل التجهيز للعمل دون إنترنت. أعد فتح التطبيق مع الاتصال بالإنترنت.'}
}
addEventListener('load',()=>{prepare();
 if(!navigator.standalone&&/iPhone|iPad|iPod/.test(navigator.userAgent))document.getElementById('install').hidden=false});
})();
