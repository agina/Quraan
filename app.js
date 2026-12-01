/* © برمجة وتطوير: محمد عوض الله — جميع الحقوق محفوظة */
const $=id=>document.getElementById(id);
const AR=n=>String(n).replace(/\d/g,d=>'٠١٢٣٤٥٦٧٨٩'[d]);
const store={get(k,d){try{return localStorage.getItem(k)??d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};
const norm=t=>t.replace(/[ً-ٰٟ]/g,'').replace(/[أإآٱ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').trim();
const latin=t=>t.replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d));

/* ترقيم الآيات المتسلسل (١ - ٦٢٣٦) */
const START=[0];QURAN.forEach(s=>START.push(START[START.length-1]+s[2].length));
const ref=id=>{let s=1;while(START[s]<id)s++;return[s,id-START[s-1]]};
const gid=(s,a)=>START[s-1]+a;
const PAGE_OF=[],SURAH_PAGE=[],PAGE_IDS=[];
PAGES.forEach((p,i)=>{let first=0,last=0;p[1].forEach(l=>{if(l[0]==='h')SURAH_PAGE[l[2]]??=i+1;
 if(l[0]==='t')l[1].forEach(g=>{PAGE_OF[g[0]]??=i+1;first=first||g[0];last=g[0]})});PAGE_IDS.push([first,last])});
const lastIndex=(list,id)=>{let i=list.length-1;while(i>0&&list[i]>id)i--;return i};
const juzOf=id=>lastIndex(META.juz,id)+1;
const hizbOf=id=>Math.floor(lastIndex(META.quarter,id)/4)+1;
const quarterName=k=>['بداية الحزب ','ربع الحزب ','نصف الحزب ','ثلاثة أرباع الحزب '][k%4]+AR(Math.floor(k/4)+1);

/* ===== صفحات المصحف ===== */
let page=1,sel=null,token=0,state='stopped',req=0,busy=false;
const pager=$('pager');
function buildPage(n){
 const [font,lines]=PAGES[n-1],[first,last]=PAGE_IDS[n-1];
 const root=el('div','page'),frame=el('div','frame'),head=el('div','ph'),body=el('div','lines'),foot=el('div','pf');
 root.dataset.p=n;
 const names=[...new Set([ref(first)[0],ref(last)[0]])].map(s=>QURAN[s-1][0]);
 head.append(el('span','',(names.length>1?'':'سورة ')+names.join(' - ')),el('span','juz','الجزء '+AR(juzOf(first))));
 const starts=META.quarter.map((id,k)=>id>=first&&id<=last?k:-1).filter(k=>k>=0);
 foot.append(el('span','hizb','الحزب '+AR(hizbOf(first))),el('span','pn',AR(n)),el('span','rub',starts.map(quarterName).join('، ')));
 lines.forEach(l=>{
  const ln=el('div','ln');
  if(l[0]==='h'){ln.classList.add('hd');ln.appendChild(el('span','',l[1]))}
  else if(l[0]==='b'){const s=el('span','w',l[1]);s.style.fontFamily='P1';ln.classList.add('bs');ln.appendChild(s)}
  else{ln.style.fontFamily='P'+font;l[1].forEach(([id,...chars])=>chars.forEach(c=>{const s=el('span','w',c);s.dataset.v=id;
    if(sel===id)s.classList.add('on');ln.appendChild(s)}))}
  body.appendChild(ln)});
 frame.append(head,body,foot);root.appendChild(frame);return root;
}
/* يضبط حجم الخط ليملأ السطر عرض الصفحة كما في المصحف المطبوع */
function fit(root){
 const body=root.querySelector('.lines'),W=body.clientWidth-2,H=body.clientHeight;
 if(!W||!H)return;
 const count=body.children.length,lh=H/Math.max(count,15),fs=Math.min(W/16.45,lh/1.5);
 const width=fs*16.45;
 [...body.children].forEach(ln=>{
  ln.style.height=lh+'px';ln.style.width=width+'px';ln.style.alignSelf='center';
  if(ln.classList.contains('hd')){ln.style.width=W+'px';ln.style.height=(lh-3)+'px';const s=ln.firstChild;s.style.fontSize='40px';
   const r=s.offsetWidth;s.style.fontSize=Math.min(40*(W*.8)/r,lh*.7)+'px';return}
  ln.style.fontSize=fs+'px';ln.classList.remove('full');
  const natural=[...ln.children].reduce((t,c)=>t+c.getBoundingClientRect().width,0);
  if(natural>width)ln.style.fontSize=fs*width/natural*.998+'px';
  const p=+root.dataset.p;if(p>2&&natural>width*.86&&!ln.classList.contains('bs'))ln.classList.add('full');
 });
}
function loadFonts(n){const f=PAGES[n-1][0];
 return Promise.all(['P'+f,'P1','HD'].map(x=>document.fonts.load('20px '+x,''))).catch(()=>{})}
function render(){
 pager.textContent='';
 for(const [n,pos] of [[page+1,-1],[page,0],[page-1,1]]){
  if(n<1||n>604)continue;
  const p=buildPage(n);p.dataset.pos=pos;p.style.transform=`translateX(${pos*100}%)`;pager.appendChild(p);
  fit(p);loadFonts(n).then(()=>p.isConnected&&fit(p));
 }
 const s=ref(PAGE_IDS[page-1][0])[0];
 $('title').textContent=`سورة ${QURAN[s-1][0]} — صفحة ${AR(page)}`;
 store.set('page',page);
}
function openPage(n){page=Math.min(604,Math.max(1,n|0));$('reader').hidden=false;$('home').hidden=true;render()}
function slide(dir,dx=0){ /* dir: ‎+1 الصفحة التالية، ‎-1 السابقة، 0 رجوع */
 const target=page+dir;if(target<1||target>604)dir=0;
 busy=true;
 [...pager.children].forEach(p=>{p.style.transition='transform .22s ease-out';p.style.transform=`translateX(${(+p.dataset.pos+dir)*100}%)`});
 setTimeout(()=>{busy=false;if(dir){page+=dir;render()}else [...pager.children].forEach(p=>p.style.transition='')},230);
}
let down=null;
pager.addEventListener('pointerdown',e=>{if(busy||!e.isPrimary)return;down={x:e.clientX,y:e.clientY,t:Date.now(),moved:false,target:e.target};
 pager.setPointerCapture(e.pointerId)});
pager.addEventListener('pointermove',e=>{if(!down||!e.isPrimary)return;let dx=e.clientX-down.x;
 if(Math.abs(dx)>10||Math.abs(e.clientY-down.y)>10)down.moved=true;
 if(!down.moved)return;
 if((dx>0&&page===604)||(dx<0&&page===1))dx/=4;
 [...pager.children].forEach(p=>p.style.transform=`translateX(calc(${+p.dataset.pos*100}% + ${dx}px))`)});
pager.addEventListener('pointerup',e=>{if(!down||!e.isPrimary)return;const d=down;down=null;
 if(!d.moved){const w=d.target.closest('.w[data-v]');if(w)play(+w.dataset.v);else closeBar();return}
 const dx=e.clientX-d.x,fast=Math.abs(dx)>30&&Date.now()-d.t<300;
 /* كتاب عربي: السحب نحو اليمين يقلب إلى الصفحة التالية */
 slide(fast||Math.abs(dx)>pager.clientWidth*.25?(dx>0?1:-1):0)});
pager.addEventListener('pointercancel',()=>{if(down){down=null;slide(0)}});
addEventListener('resize',()=>{if(!$('reader').hidden)[...pager.children].forEach(fit)});

/* ===== توفير الباقة ===== */
let saver=store.get('saver','1')==='1';
const audioFolder=()=>{const f=$('reciter').value;return saver&&f==='Minshawy_Murattal_128kbps'?'Menshawi_16kbps':f};
function saverNote(){const f=$('reciter').value;
 $('saveNote').textContent=!saver?'':f.includes('Mujawwad')?'(لا يؤثر على المجود)':f.startsWith('Minshawy')?'(16kbps)':'(64kbps)';
 document.querySelectorAll('.saver').forEach(c=>c.checked=saver)}
document.querySelectorAll('.saver').forEach(c=>c.onchange=()=>{saver=c.checked;store.set('saver',saver?1:0);saverNote();
 if(sel&&$('reciter').value==='Minshawy_Murattal_128kbps')play(sel)});

/* ===== التلاوة والتفسير ===== */
function highlight(){pager.querySelectorAll('.w.on').forEach(e=>e.classList.remove('on'));
 if(sel)pager.querySelectorAll(`.w[data-v="${sel}"]`).forEach(e=>e.classList.add('on'))}
const label=()=>{const [s,a]=ref(sel);return `سورة ${QURAN[s-1][0]} — الآية ${AR(a)} • صفحة ${AR(PAGE_OF[sel])} • الجزء ${AR(juzOf(sel))} • الحزب ${AR(hizbOf(sel))}`};
function mark(id){
 sel=id;if(PAGE_OF[id]!==page){page=PAGE_OF[id];render()}
 highlight();const [s,a]=ref(id),bar=$('bar');bar.hidden=false;
 const b=$('brief');b.textContent=BRIEF[s-1][a-1];b.appendChild(el('small','','المختصر في التفسير'));b.scrollTop=0;
 /* يظهر الشريط في الجهة التي لا تغطي الآية المحددة */
 const spans=[...pager.querySelectorAll(`.page[data-p="${page}"] .w[data-v="${id}"]`)];
 if(spans.length){const box=pager.getBoundingClientRect();
  const ys=spans.map(x=>x.parentNode.offsetTop+x.parentNode.offsetHeight/2),mid=(Math.min(...ys)+Math.max(...ys))/2;
  bar.classList.toggle('top',mid>box.height/2)}
}
function setState(st,err){state=st;
 $('pp').textContent=st==='playing'?'إيقاف مؤقت':st==='loading'?'جارٍ التحميل…':'تشغيل';
 if(sel)$('info').textContent=st==='error'?'تعذّر تشغيل التلاوة، تأكد من الاتصال بالإنترنت ثم اضغط تشغيل'+(err?' ('+err+')':''):label()}
function play(id){mark(id);setState('loading');token++;
 if(window.Android){const [s,a]=ref(id);Android.play(audioFolder(),s,a,token)}}
function closeBar(){if(!sel&&$('bar').hidden)return;window.Android&&Android.stop();token++;sel=null;state='stopped';$('bar').hidden=true;highlight()}
function step(d){if(sel&&sel+d>=1&&sel+d<=6236)play(sel+d)}
function onAudio(st,t,err){
 if(t!==token&&st!=='stopped')return;
 if(st==='playing'&&$('cont').checked&&sel<6236&&window.Android){const [s,a]=ref(sel+1);Android.prefetch(audioFolder(),s,a)}
 if(st==='ended'){if($('cont').checked&&sel<6236)step(1);else setState('stopped');return}
 if(sel)setState(st,err)}
$('pp').onclick=()=>{if(state==='playing'||state==='paused')Android.toggle(token);else if(state!=='loading')play(sel)};
$('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1);$('close').onclick=closeBar;
$('reciter').onchange=()=>{store.set('reciter',$('reciter').value);saverNote();if(sel)play(sel)};
$('cont').onchange=()=>store.set('cont',$('cont').checked?1:0);

function openTafsir(){if(!sel)return;const [s,a]=ref(sel);
 if(state==='playing'){Android.toggle(token)}else if(state==='loading'){window.Android&&Android.stop();token++;setState('stopped')}
 $('tTitle').textContent='خواطر الشعراوي';const b=$('tBody');b.textContent='';
 const c=el('div','mut','جارٍ تحميل التفسير…');c.id='tText';
 b.append(el('div','quote',QURAN[s-1][2][a-1]+' ﴿'+AR(a)+'﴾'),el('div','mut',`سورة ${QURAN[s-1][0]} — الآية ${AR(a)}`),c);$('tafsir').hidden=false;b.scrollTop=0;
 window.Android&&Android.tafsir(s,a,++req)}
function clean(t){ /* تحويل HTML إلى نص آمن */
 t=t.replace(/<\s*br\s*\/?>/gi,'\n').replace(/<\/(p|div|h\d|li)>/gi,'$&\n');
 return new DOMParser().parseFromString(t,'text/html').body.textContent.replace(/\n{3,}/g,'\n\n').trim()}
function onTafsir(r,data){
 if(r!==req||$('tafsir').hidden)return;const c=$('tText');c.textContent='';
 if(data===null){c.textContent='تعذّر تحميل التفسير. تأكد من الاتصال بالإنترنت.';
  const b=el('button','solid','إعادة المحاولة');b.style.cssText='display:block;margin:12px auto';b.onclick=openTafsir;c.appendChild(b);return}
 const d=JSON.parse(data);
 if(!d.parts.length){c.textContent='لا يتوفر في المصدر تفسير للشيخ الشعراوي لهذه الآية.';return}
 c.className='';
 if(d.range){const v=d.range.split('-').map(x=>AR(x.split(':').pop()));c.appendChild(el('div','mut',v.length>1&&v[0]!==v[1]?`هذا المقطع يشمل الآيات من ${v[0]} إلى ${v[1]}`:`الآية ${v[0]}`))}
 d.parts.forEach(t=>c.appendChild(el('p','',clean(t))))}
$('taf').onclick=openTafsir;

/* ===== الأذكار ===== */
const today=()=>{const d=new Date();return `${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`};
function openAzkar(type){
 const key='azkar'+type;let saved;try{saved=JSON.parse(store.get(key,'null'))}catch(e){}
 if(!saved||saved.day!==today())saved={day:today(),done:{}}; /* يتجدد العداد كل يوم */
 $('zTitle').textContent=type===1?'أذكار الصباح':'أذكار المساء';const b=$('zBody');b.textContent='';
 const list=AZKAR.filter(z=>z[1]===0||z[1]===type),sum=el('div','mut');
 const refresh=()=>{const n=list.filter(z=>(saved.done[z[0]]||0)>=z[2]).length;sum.textContent=n===list.length?'أتممت الأذكار، تقبّل الله منك':`أتممت ${AR(n)} من ${AR(list.length)}`};
 b.appendChild(sum);
 list.forEach(([id,,count,text,fadl,source])=>{
  const card=el('div','zk'),btn=el('button','c');
  const upd=()=>{const left=count-(saved.done[id]||0);btn.textContent=left>0?`اضغط على المربع للعد — المتبقي ${AR(left)} من ${AR(count)}`:'تم ✓';card.classList.toggle('done',left<=0)};
  card.onclick=e=>{if(e.target.closest('details'))return;if((saved.done[id]||0)<count){saved.done[id]=(saved.done[id]||0)+1;store.set(key,JSON.stringify(saved));upd();refresh()}};
  card.appendChild(el('div','t',text));
  if(fadl||source){const d=el('details');d.append(el('summary','','الفضل والتخريج'),el('p','',[fadl,source].filter(Boolean).join('\n\n')));card.appendChild(d)}
  card.appendChild(btn);upd();b.appendChild(card)});
 const reset=el('button','solid','إعادة العد من البداية');reset.style.width='100%';reset.onclick=()=>{store.set(key,'null');openAzkar(type)};b.appendChild(reset);
 refresh();$('azkar').hidden=false;b.scrollTop=0;
}
document.querySelectorAll('[data-azkar]').forEach(b=>b.onclick=()=>openAzkar(+b.dataset.azkar));

/* ===== البحث بنص الآيات ===== */
const SKIP=/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/;
const MAP={'أ':'ا','إ':'ا','آ':'ا','ٱ':'ا','ى':'ي','ئ':'ي','ؤ':'و','ة':'ه'};
const plain=t=>{let o='';for(const c of t)if(!SKIP.test(c))o+=MAP[c]||c;return o.replace(/\s+/g,' ').trim()};
let INDEX=null,found=[],shown=0,fromSearch=false,findY=0,timer=0;
const index=()=>INDEX||(INDEX=SIMPLE.flat().map(plain));
/* مواضع المطابقة داخل النص المبسّط */
function hits(text,q,whole){const r=[];for(let i=text.indexOf(q);i>=0;i=text.indexOf(q,i+q.length)){
 if(!whole||((i===0||text[i-1]===' ')&&(i+q.length===text.length||text[i+q.length]===' ')))r.push([i,i+q.length])}return r}
function search(){
 const q=plain($('fq').value),whole=$('whole').checked,b=$('fBody');b.textContent='';found=[];shown=0;b.scrollTop=0;
 if(q.length<2){$('fcount').textContent=q?'اكتب حرفين على الأقل':'';return}
 let total=0;index().forEach((t,i)=>{const h=hits(t,q,whole);if(h.length){found.push([i+1,h]);total+=h.length}});
 $('fcount').textContent=found.length?`عدد الآيات: ${AR(found.length)} • مرات الورود: ${AR(total)}`:'لا توجد نتائج';
 more();
}
/* يظلل الكلمات المطابقة كاملة حتى لا ينقطع اتصال الحروف */
function marked(text,ranges){const box=el('div');let pos=0;
 text.split(' ').forEach(word=>{const n=plain(word).length,start=pos,end=pos+n;
  const hit=n&&ranges.some(([a,z])=>a<end&&z>start);if(n)pos=end+1;
  box.append(hit?el('mark','',word):document.createTextNode(word),' ')});return box}
function more(){found.slice(shown,shown+60).forEach(([id,h])=>{const [s,a]=ref(id),b=el('button','res');
  b.append(el('small','',`سورة ${QURAN[s-1][0]} — الآية ${AR(a)} • صفحة ${AR(PAGE_OF[id])}`),marked(SIMPLE[s-1][a-1],h));
  b.onclick=()=>openResult(id);$('fBody').appendChild(b)});shown=Math.min(found.length,shown+60)}
function openResult(id){findY=$('fBody').scrollTop;fromSearch=true;document.activeElement?.blur();$('find').hidden=true;
 openPage(PAGE_OF[id]);mark(id);setState('stopped')}
$('fBody').onscroll=()=>{const b=$('fBody');if(shown<found.length&&b.scrollTop+b.clientHeight>b.scrollHeight-600)more()};
$('fq').oninput=()=>{clearTimeout(timer);timer=setTimeout(search,250)};
$('fq').onkeydown=e=>{if(e.key==='Enter'){clearTimeout(timer);search();$('fq').blur()}};
$('whole').onchange=search;
$('findBtn').onclick=()=>{$('find').hidden=false};

/* ===== الرئيسية ===== */
function row(num,title,small,go){const b=el('button','row');b.append(el('span','num',AR(num)),el('b','',title),el('small','',small));b.onclick=go;return b}
QURAN.forEach((s,i)=>$('list').appendChild(row(i+1,'سورة '+s[0],`${s[1]?'مكية':'مدنية'} • آياتها ${AR(s[2].length)} • ص ${AR(SURAH_PAGE[i+1])}`,()=>openPage(SURAH_PAGE[i+1]))));
META.juz.forEach((id,i)=>{const [s,a]=ref(id);$('juzList').appendChild(row(i+1,'الجزء '+AR(i+1),`${QURAN[s-1][0]} ${AR(a)} • ص ${AR(PAGE_OF[id])}`,()=>openPage(PAGE_OF[id])))});
function tab(j){$('sPane').hidden=j;$('juzList').hidden=!j;$('tabJ').classList.toggle('sel',j);$('tabS').classList.toggle('sel',!j)}
$('tabS').onclick=()=>tab(false);$('tabJ').onclick=()=>tab(true);
$('q').oninput=()=>{const q=norm(latin($('q').value)).replace(/^سوره\s*/,'');
 [...$('list').children].forEach((b,i)=>b.hidden=!!q&&!(/^\d+$/.test(q)?String(i+1)===q:norm(QURAN[i][0]).includes(q)))};
$('goBtn').onclick=()=>{const n=+latin($('goPage').value);if(n>=1&&n<=604){$('goPage').blur();openPage(n)}else{$('goPage').value=''}};
$('goPage').onkeydown=e=>{if(e.key==='Enter')$('goBtn').onclick()};
function showResume(){const p=+store.get('page',0);$('resume').textContent=p?`متابعة القراءة — صفحة ${AR(p)}`:'فتح المصحف';$('resume').onclick=()=>openPage(p||1)}
function home(){closeBar();$('reader').hidden=true;$('home').hidden=false;showResume();if(fromSearch){fromSearch=false;$('find').hidden=false;$('fBody').scrollTop=findY}}
$('back').onclick=home;
function showCache(){const [n,bytes,waiting=0]=(window.Android?Android.audioInfo():'0:0:0').split(':').map(Number);
 $('cache').textContent=`التلاوات المحفوظة على الجهاز: ${AR(n)} آية (${AR((bytes/1048576).toFixed(1))} ميجابايت). كل آية تُحمّل مرة واحدة ثم تُشغّل من الجهاز.`+(waiting?` (لم تُضغط بعد: ${AR(waiting)})`:'');
 $('clear').hidden=!n;$('clear').textContent='حذف التلاوات المحفوظة';delete $('clear').dataset.sure}
$('clear').onclick=()=>{const b=$('clear');if(!b.dataset.sure){b.dataset.sure=1;b.textContent='اضغط مرة أخرى لتأكيد الحذف';return}window.Android&&Android.clearAudio();showCache()};
$('aboutBtn').onclick=()=>{showCache();$('about').hidden=false};
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>b.closest('.sheet').hidden=true);
function goBack(){for(const id of ['tafsir','about','azkar','find'])if(!$(id).hidden){$(id).hidden=true;return true}
 if(!$('bar').hidden){closeBar();return true}
 if(!$('reader').hidden){home();return true}return false}
let fs=+store.get('zfs',20);
function size(d){fs=Math.min(34,Math.max(16,fs+d));document.documentElement.style.setProperty('--fs',fs+'px');store.set('zfs',fs)}
$('plus').onclick=()=>size(2);$('minus').onclick=()=>size(-2);size(0);
$('reciter').value=store.get('reciter','Abdul_Basit_Murattal_64kbps').replace('Murattal_192','Murattal_64');if(!$('reciter').value)$('reciter').selectedIndex=0;saverNote();$('cont').checked=store.get('cont','0')==='1';
showResume();
