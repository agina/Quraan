/* يخدم ملفات التطبيق من الذاكرة ليعمل دون إنترنت. ملفات التلاوة محفوظة في ذاكرة مستقلة. */
const NAME='quran-app-807d6c2708';
self.addEventListener('install',e=>{self.skipWaiting()});
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 /* لا تُحذف النسخة السابقة إلا بعد اكتمال الجديدة، ولا تُمس التلاوات */
 await self.clients.claim()})()));
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);
 if(e.request.method!=='GET'||u.origin!==location.origin)return;
 e.respondWith((async()=>{
  const c=await caches.open(NAME),hit=await c.match(e.request,{ignoreSearch:true});
  if(hit)return hit;
  try{const r=await fetch(e.request,{cache:"no-cache"});if(r.ok)c.put(e.request,r.clone());return r}
  catch(err){const old=await caches.match(e.request,{ignoreSearch:true});if(old)return old;throw err}
 })());
});
