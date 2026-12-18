// صانع البطاقات: everything stays on this device (IndexedDB). No server, no accounts.
'use strict';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const e=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const today=()=>new Date().toLocaleDateString('en-CA');
const addYear=d=>{const t=new Date(d+'T00:00:00');t.setFullYear(t.getFullYear()+1);return t.toLocaleDateString('en-CA')};
const digits=s=>String(s??'').replace(/[٠-٩]/g,c=>c.charCodeAt(0)-1632).replace(/\D/g,'');
// Strip control and bidi-override characters: they could make printed text read as something else.
const clean=(s,max)=>String(s??'').normalize('NFC').replace(/[\u0000-\u001f\u007f​-‏‪-‮⁦-⁩]/g,' ').replace(/\s+/g,' ').trim().slice(0,max);
const isDate=s=>/^\d{4}-\d\d-\d\d$/.test(s)&&!isNaN(new Date(s+'T00:00:00'));
const newId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const SHOW=[['emp','الرقم الوظيفي'],['nid','رقم الهوية الوطنية'],['from','تاريخ الإصدار'],['place','مكان الإصدار']];

// Storage
const store=(()=>{let dbp;const open=()=>dbp??=new Promise((ok,no)=>{const r=indexedDB.open('badge-maker',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
 const run=(mode,f)=>open().then(db=>new Promise((ok,no)=>{const t=db.transaction('kv',mode),s=t.objectStore('kv'),r=f(s);t.oncomplete=()=>ok(r?.result);t.onerror=()=>no(t.error);t.onabort=()=>no(t.error)}));
 return {get:k=>run('readonly',s=>s.get(k)),set:(k,v)=>run('readwrite',s=>s.put(v,k)),clear:()=>run('readwrite',s=>s.clear())}})();
const DEFAULTS=()=>({name:'',title:'بطاقة موظف',color:'#2340c7',show:['emp','nid','from','place'],logo:'',stamp:'',ap:{name:'',title:'',sig:''}});
let S,CARDS;
async function load(){S={...DEFAULTS(),...(await store.get('settings')||{})};S.ap={...DEFAULTS().ap,...S.ap};CARDS=await store.get('cards')||[]}
const save=async()=>{try{await store.set('settings',S);await store.set('cards',CARDS);return true}catch{alert('تعذر الحفظ على الجهاز. قد تكون مساحة التخزين ممتلئة.');return false}};
const design=()=>({name:S.name,title:S.title,color:S.color,show:[...S.show],logo:S.logo,stamp:S.stamp});
const payload=c=>c.status==='issued'?{co:c.design,card:c,ap:c.ap}:{co:design(),card:c,ap:null};

// Images: resized on the phone; signatures and stamps lose the empty paper around them.
// Stamps and signatures: the plain background (white paper, or the black left behind when a
// "removed" background lost its transparency in WhatsApp or a JPG) becomes see-through, then the
// empty edges are cut off. The background colour is read from the picture's border.
function knockout(q){const g=q.getContext('2d'),im=g.getImageData(0,0,q.width,q.height),d=im.data,W=q.width,H=q.height,edge=[];
 for(let x=0;x<W;x++)edge.push(x,(H-1)*W+x);for(let y=0;y<H;y++)edge.push(y*W,y*W+W-1);
 const solid=edge.filter(i=>d[i*4+3]>200);if(solid.length<edge.length*.6)return q; // already see-through
 const med=c=>{const v=solid.map(i=>d[i*4+c]).sort((a,b)=>a-b);return v[v.length>>1]},bg=[med(0),med(1),med(2)];
 for(let o=0;o<d.length;o+=4){const dist=Math.hypot(d[o]-bg[0],d[o+1]-bg[1],d[o+2]-bg[2]),a=Math.max(0,Math.min(1,(dist-45)/70));if(a>0)for(let c=0;c<3;c++)d[o+c]=Math.max(0,Math.min(255,Math.round(bg[c]+(d[o+c]-bg[c])/Math.max(a,.35))));d[o+3]=Math.round(d[o+3]*a)}
 g.putImageData(im,0,0);return q}
const trim=q=>{const g=q.getContext('2d'),{data}=g.getImageData(0,0,q.width,q.height);let t=q.height,l=q.width,b=-1,r=-1;
 for(let y=0;y<q.height;y++)for(let x=0;x<q.width;x++){if(data[(y*q.width+x)*4+3]>40){if(y<t)t=y;if(y>b)b=y;if(x<l)l=x;if(x>r)r=x}}
 if(r<0)return q;const p=6,x0=Math.max(0,l-p),y0=Math.max(0,t-p),w=Math.min(q.width,r+p+1)-x0,h=Math.min(q.height,b+p+1)-y0,o=document.createElement('canvas');o.width=w;o.height=h;o.getContext('2d').drawImage(q,x0,y0,w,h,0,0,w,h);return o};
async function readImage(file,max,type,cut){const u=URL.createObjectURL(file);try{const img=new Image();img.src=u;await img.decode();const k=Math.min(1,max/Math.max(img.width,img.height)),q=document.createElement('canvas');
 q.width=Math.max(1,Math.round(img.width*k));q.height=Math.max(1,Math.round(img.height*k));const g=q.getContext('2d');if(type==='image/jpeg'){g.fillStyle='#fff';g.fillRect(0,0,q.width,q.height)}g.drawImage(img,0,0,q.width,q.height);return (cut?trim(knockout(q)):q).toDataURL(type,.88)}finally{URL.revokeObjectURL(u)}}
// Each <input type=file data-img="key" data-max data-type [data-trim]> fills form.dataset[key] and redraws.
function wireImages(form,onChange){for(const i of $$('[data-img]',form))i.addEventListener('change',async()=>{const f=i.files[0],out=$('.err',form);if(!f)return;out.textContent='';
 try{form.dataset[i.dataset.img]=await readImage(f,+i.dataset.max,i.dataset.type,!!i.dataset.trim);onChange()}catch{i.value='';out.textContent='تعذر فتح الصورة. استخدم صورة JPG أو PNG.'}})}

// Downloads. A blob link, not a data URL: some phone browsers refuse to download long data URLs.
function download(blob,name){const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),6e4)}
const fileName=c=>'بطاقة-'+(c.emp||c.name||'موظف').replace(/[\\/:*?"<>|\s]+/g,'-');

// Pages
const app=$('#app');
const page=(title,html)=>{document.title=title+' · صانع البطاقات';app.innerHTML=`<h1>${e(title)}</h1>`+html;app.focus({preventScroll:true});scrollTo(0,0)};
const preview=()=>'<div class="side"><canvas width="1080" height="1712" role="img" aria-label="معاينة البطاقة"></canvas></div>';
const field=(label,name,v,attrs='',hint='')=>`<label>${label}<input name="${name}" value="${e(v)}" ${attrs}>${hint&&`<small>${hint}</small>`}</label>`;

function cardsPage(){
 const q=sessionStorage.q||'',rows=CARDS.filter(c=>!q||c.name.includes(q)||c.emp.includes(digits(q)||q)).sort((a,b)=>b.updated-a.updated);
 page('البطاقات',`${!S.name?`<p class="note">ابدأ بإعداد جهتك: الاسم والشعار والختم واسم المعتمد وتوقيعه. <a href="#/settings">إعداد الجهة</a></p>`:''}
 <div class="row between toolbar"><input id="q" type="search" value="${e(q)}" placeholder="بحث بالاسم أو الرقم الوظيفي" aria-label="بحث"><a class="btn go" href="#/new">بطاقة جديدة</a></div>
 ${rows.length?`<ul class="list">${rows.map(c=>`<li><a href="#/card/${e(c.id)}">${c.photo?`<img src="${e(c.photo)}" alt="">`:'<img alt="">'}<span class="who"><b>${e(c.name)}</b><br><small>${e(c.job)}${c.emp?'، '+e(c.emp):''}</small></span><span class="chip ${c.status}">${c.status==='issued'?'صادرة':'مسودة'}</span></a></li>`).join('')}</ul>`
  :`<p class="empty">${q?'لا توجد بطاقات تطابق البحث.':'لا توجد بطاقات بعد. ابدأ بإضافة أول موظف.'}</p>`}
 <p><small>كل البيانات محفوظة على هذا الجهاز فقط. احفظ <a href="#/backup">نسخة احتياطية</a> بين حين وآخر.</small></p>`);
 const s=$('#q');s.addEventListener('input',()=>{sessionStorage.q=s.value;clearTimeout(s.t);s.t=setTimeout(()=>{cardsPage();const n=$('#q');n.focus();n.setSelectionRange(n.value.length,n.value.length)},250)});
}

function cardForm(id){
 const old=id&&CARDS.find(c=>c.id===id);if(id&&!old)return notFound();const t=today(),v=old||{name:'',job:'',emp:'',nid:'',place:'',from:t,to:addYear(t),photo:''};
 page(old?'تعديل البطاقة':'بطاقة جديدة',`${old?.status==='issued'?'<p class="note">هذه البطاقة صادرة. التعديل يُطبق عليها مباشرة وتبقى صادرة. حمّلها من جديد بعد الحفظ.</p>':''}
 <form class="split" novalidate><div class="grid">${field('الاسم الكامل','name',v.name,'required maxlength="50" autocomplete="off"')}${field('الوظيفة','job',v.job,'required maxlength="40"')}
 ${field('الرقم الوظيفي','emp',v.emp,'maxlength="12" inputmode="numeric"')}${field('رقم الهوية الوطنية','nid',v.nid||'','maxlength="10" inputmode="numeric"',v.nid4&&!v.nid?'البطاقة تعرض الآن آخر 4 أرقام فقط. اكتب الرقم كاملاً لإظهاره.':'اختياري. 10 أرقام، يُطبع كاملاً على البطاقة.')}
 ${field('تاريخ الإصدار','from',v.from,'type="date" required')}${field('تاريخ الانتهاء','to',v.to,'type="date" required')}${field('مكان الإصدار','place',v.place,'maxlength="30"')}
 <label>الصورة الشخصية<input type="file" accept="image/*" data-img="photo" data-max="900" data-type="image/jpeg"><small>${v.photo?'توجد صورة. اختر صورة جديدة لاستبدالها.':'من الكاميرا أو المعرض'}</small></label>
 <p class="w err" role="alert"></p><div class="w row"><button class="btn go">حفظ</button><a class="btn" href="${old?'#/card/'+e(old.id):'#/cards'}">إلغاء</a></div></div>${preview()}</form>`);
 const f=$('form'),c=$('canvas');f.dataset.photo=v.photo;
 // form.elements: on the form itself, .name and .title are the form's own attributes.
 const F=f.elements,read=()=>({name:clean(F.name.value,50),job:clean(F.job.value,40),emp:digits(F.emp.value).slice(0,12),nid:digits(F.nid.value).slice(0,10),nid4:digits(F.nid.value)?'':(old?.nid4||''),place:clean(F.place.value,30),from:F.from.value,to:F.to.value,photo:f.dataset.photo});
 const draw=()=>drawCard(c,{co:design(),card:read(),ap:null});draw();
 f.addEventListener('input',ev=>{if(['emp','nid'].includes(ev.target.name))ev.target.value=digits(ev.target.value);draw()});wireImages(f,draw);
 f.addEventListener('submit',async ev=>{ev.preventDefault();const d=read(),out=$('.err',f);
  const bad=!d.name?'اكتب الاسم الكامل.':!d.job?'اكتب الوظيفة.':d.nid&&!/^[12]\d{9}$/.test(d.nid)?'رقم الهوية 10 أرقام ويبدأ بـ 1 أو 2، أو اترك الحقل فارغاً.':!isDate(d.from)||!isDate(d.to)?'التاريخ غير صالح.':d.to<=d.from?'يجب أن يكون تاريخ الانتهاء بعد تاريخ الإصدار.':!d.photo?'أضف الصورة الشخصية.':d.emp&&CARDS.some(x=>x.emp===d.emp&&x.id!==old?.id)?'يوجد موظف آخر بالرقم الوظيفي نفسه.':'';
  if(bad){out.textContent=bad;return}
  const card={...(old||{id:newId(),created:Date.now()}),...d,...(old?.status==='issued'?{}:{status:'draft',ap:null,design:null}),updated:Date.now()};
  CARDS=old?CARDS.map(x=>x.id===old.id?card:x):[...CARDS,card];if(await save())location.hash='#/card/'+card.id});
}

function cardPage(id){
 const c=CARDS.find(x=>x.id===id);if(!c)return notFound();const issued=c.status==='issued';
 page(c.name,`<div class="split"><div>
 <p><span class="chip ${c.status}">${issued?'صادرة':'مسودة'}</span></p>
 <dl><dt>الوظيفة</dt><dd>${e(c.job)}</dd>${c.emp?`<dt>الرقم الوظيفي</dt><dd>${e(c.emp)}</dd>`:''}<dt>تنتهي في</dt><dd>${e(c.to)}</dd>${issued?`<dt>اعتمدها</dt><dd>${e(c.ap.name)}${c.ap.title?'، '+e(c.ap.title):''}، ${e(c.ap.date)}</dd>`:''}</dl>
 ${issued?`<section class="download"><h2>تحميل البطاقة</h2><div class="row"><button class="btn go" data-save="pdf">تحميل PDF</button><button class="btn go" data-save="png">تحميل صورة</button></div><small>PDF بمقاس البطاقة 85.6 × 54 مم للطباعة، أو صورة PNG عالية الدقة.</small><p class="err" role="status"></p></section>`
  :S.ap.name?`<p>راجع البيانات والصورة ثم أصدر البطاقة. يُطبع عليها اسمك ومسماك وتوقيعك وختم الجهة.</p><label class="ck"><input type="checkbox" id="ok">راجعت الصورة والبيانات</label><p><button class="btn go" id="issue" disabled>إصدار البطاقة</button></p>`
  :`<p class="note">أضف اسم المعتمد في <a href="#/settings">إعداد الجهة</a> قبل الإصدار.</p>`}
 <div class="row"><a class="btn" href="#/edit/${e(c.id)}">تعديل</a><button class="btn danger" id="del">حذف</button><a class="btn" href="#/cards">كل البطاقات</a></div></div>${preview()}</div>`);
 const cv=$('canvas'),done=drawCard(cv,payload(c));
 if(issued)for(const b of $$('[data-save]')){b.disabled=true;done.then(()=>b.disabled=false);b.onclick=()=>{const out=$('.err[role=status]');
  try{if(b.dataset.save==='png')cv.toBlob(bl=>{if(bl){download(bl,fileName(c)+'.png');out.textContent=''}else out.textContent='تعذر حفظ الصورة.'},'image/png');
   else{const f=new window.jspdf.jsPDF({unit:'mm',format:[53.98,85.6]});f.addImage(cv.toDataURL('image/png'),'PNG',0,0,53.98,85.6,undefined,'FAST');download(f.output('blob'),fileName(c)+'.pdf');out.textContent=''}}
  catch{out.textContent='تعذر حفظ الملف. حاول مجدداً.'}}}
 const ok=$('#ok');if(ok){ok.onchange=()=>$('#issue').disabled=!ok.checked;$('#issue').onclick=async()=>{
  // The card keeps the design, approver and signature it was issued with, even if settings change later.
  Object.assign(c,{status:'issued',design:design(),ap:{name:S.ap.name,title:S.ap.title,sig:S.ap.sig,date:today()},updated:Date.now()});if(await save())cardPage(id)}}
 $('#del').onclick=async()=>{if(!confirm(`حذف بطاقة ${c.name} نهائياً من هذا الجهاز؟`))return;CARDS=CARDS.filter(x=>x.id!==id);if(await save())location.hash='#/cards'};
}

function settingsPage(){
 const t=today();page('إعداد الجهة',`<form class="split" novalidate><div class="grid">
 ${field('اسم الجهة','name',S.name,'required maxlength="60"')}${field('عنوان البطاقة','title',S.title,'maxlength="40"','مثل: بطاقة موظف')}
 <label>الشعار<input type="file" accept="image/*" data-img="logo" data-max="500" data-type="image/png">${S.logo?`<img class="thumb" src="${e(S.logo)}" alt="الشعار الحالي">`:''}</label>
 <label>لون البطاقة<input type="color" name="color" value="${e(S.color)}"></label>
 <label class="w">الختم (اختياري)<input type="file" accept="image/*" data-img="stamp" data-max="600" data-type="image/png" data-trim="1"><small>صورة الختم على ورقة بيضاء، أو بخلفية شفافة. تُزال الخلفية السادة (بيضاء أو سوداء) ويُقص الفراغ تلقائياً.</small>${S.stamp?`<img class="thumb" src="${e(S.stamp)}" alt="الختم الحالي"> <button type="button" class="btn" data-clear="stamp">إزالة الختم</button>`:''}</label>
 <fieldset class="w"><legend>البيانات الظاهرة على البطاقة</legend>${SHOW.map(([k,n])=>`<label class="ck"><input type="checkbox" name="show" value="${k}" ${S.show.includes(k)?'checked':''}>${n}</label>`).join('')}<small>يظهر تاريخ الانتهاء دائماً.</small></fieldset>
 <h2 class="w">المعتمد</h2>${field('اسم المعتمد','apname',S.ap.name,'maxlength="60"','يُطبع على كل بطاقة تُصدر من الآن')}${field('المسمى الوظيفي','aptitle',S.ap.title,'maxlength="40"','مثل: مدير الموارد البشرية')}
 <label class="w">التوقيع (اختياري)<input type="file" accept="image/*" data-img="sig" data-max="700" data-type="image/png" data-trim="1"><small>وقّع بقلم أزرق أو أسود على ورقة بيضاء وصوّرها. بدون توقيع يبقى السطر فارغاً للتوقيع بالقلم.</small>${S.ap.sig?`<img class="thumb" src="${e(S.ap.sig)}" alt="التوقيع الحالي"> <button type="button" class="btn" data-clear="sig">إزالة التوقيع</button>`:''}</label>
 <p class="w"><small>البطاقات الصادرة تحتفظ بالتصميم والتوقيع اللذين صدرت بهما. التغييرات هنا تظهر على البطاقات الجديدة والمسودات.</small></p>
 <p class="w err" role="alert"></p><div class="w row"><button class="btn go">حفظ</button></div></div>${preview()}</form>`);
 const f=$('form'),c=$('canvas');for(const k of ['logo','stamp','sig'])f.dataset[k]=k==='sig'?S.ap.sig:S[k];
 const F=f.elements,read=()=>({name:clean(F.name.value,60),title:clean(F.title.value,40),color:/^#[0-9a-f]{6}$/i.test(F.color.value)?F.color.value:S.color,show:$$('[name=show]:checked',f).map(i=>i.value),logo:f.dataset.logo,stamp:f.dataset.stamp,ap:{name:clean(F.apname.value,60),title:clean(F.aptitle.value,40),sig:f.dataset.sig}});
 const sample={name:'اسم الموظف',job:'الوظيفة',emp:'10001',nid:'1000000000',place:'الرياض',from:t,to:addYear(t),photo:''};
 const draw=()=>{const v=read();drawCard(c,{co:v,card:sample,ap:v.ap.name?{...v.ap,date:t}:null})};draw();
 f.addEventListener('input',draw);wireImages(f,draw);
 for(const b of $$('[data-clear]',f))b.onclick=()=>{f.dataset[b.dataset.clear]='';b.previousElementSibling?.remove();b.remove();draw()};
 f.addEventListener('submit',async ev=>{ev.preventDefault();const v=read();if(!v.name){$('.err',f).textContent='اكتب اسم الجهة.';return}S=v;if(await save()){settingsPage();app.insertAdjacentHTML('afterbegin','<p class="note ok" role="status">حُفظت الإعدادات.</p>')}});
}

async function backupPage(){
 const est=await navigator.storage?.estimate?.().catch(()=>null),kept=await navigator.storage?.persisted?.().catch(()=>false);
 page('النسخ الاحتياطي',`<p class="note">البيانات محفوظة على هذا الجهاز وفي هذا المتصفح فقط. إن ضاع الجهاز أو حُذفت بيانات المتصفح ضاعت البطاقات. احفظ نسخة احتياطية في مكان آمن بين حين وآخر.</p>
 <dl><dt>البطاقات</dt><dd>${CARDS.length}</dd>${est?`<dt>المساحة المستخدمة</dt><dd>${(est.usage/1048576).toFixed(1)} ميغابايت</dd>`:''}<dt>حماية من الحذف التلقائي</dt><dd>${kept?'مفعّلة':'غير مفعّلة'}</dd></dl>
 <h2>حفظ نسخة</h2><p>ملف واحد فيه الإعدادات والبطاقات والصور. يحتوي بيانات شخصية، فلا ترسله لأحد.</p><p><button class="btn go" id="export">حفظ نسخة احتياطية</button></p>
 <h2>استرجاع نسخة</h2><p>يستبدل كل ما على هذا الجهاز بمحتوى الملف.</p><label>ملف النسخة<input type="file" id="import" accept=".json,application/json"></label><p class="err" role="alert"></p>
 <p><small>إصدار التطبيق: ${APP_VERSION}</small></p>
 <h2>حذف كل البيانات</h2><p><button class="btn danger" id="wipe">حذف كل البيانات من هذا الجهاز</button></p>`);
 $('#export').onclick=()=>download(new Blob([JSON.stringify({app:'badge-maker',version:1,saved:new Date().toISOString(),settings:S,cards:CARDS})],{type:'application/json'}),`نسخة-البطاقات-${today()}.json`);
 $('#import').onchange=async ev=>{const f=ev.target.files[0],out=$('.err');if(!f)return;try{const d=JSON.parse(await f.text());
  if(d.app!=='badge-maker'||!Array.isArray(d.cards)||typeof d.settings!=='object')throw 0;
  const okImg=s=>!s||/^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(s);
  const cards=d.cards.filter(c=>c&&typeof c.id==='string'&&typeof c.name==='string'&&okImg(c.photo)&&(!c.design||okImg(c.design.logo)&&okImg(c.design.stamp))&&(!c.ap||okImg(c.ap.sig)));
  if(!okImg(d.settings.logo)||!okImg(d.settings.stamp)||!okImg(d.settings.ap?.sig))throw 0;
  if(!confirm(`استبدال البيانات الحالية (${CARDS.length} بطاقة) بمحتوى النسخة (${cards.length} بطاقة)؟`)){ev.target.value='';return}
  S={...DEFAULTS(),...d.settings,ap:{...DEFAULTS().ap,...d.settings.ap}};CARDS=cards;if(await save()){location.hash='#/cards';}}catch{out.textContent='الملف غير صالح أو ليس نسخة من هذا التطبيق.'}};
 $('#wipe').onclick=async()=>{if(!confirm('حذف كل الإعدادات والبطاقات من هذا الجهاز نهائياً؟ لا يمكن التراجع إلا من نسخة احتياطية.'))return;await store.clear();await load();location.hash='#/cards'};
}
const notFound=()=>page('غير موجودة','<p>هذه البطاقة غير موجودة على هذا الجهاز.</p><p><a class="btn" href="#/cards">البطاقات</a></p>');

function route(){const [,a='cards',b]=location.hash.split('/');
 const tab=a==='settings'||a==='backup'?a:'cards';for(const n of $$('nav a')){if(n.dataset.tab===tab)n.setAttribute('aria-current','page');else n.removeAttribute('aria-current')}
 ({new:()=>cardForm(),edit:()=>cardForm(b),card:()=>cardPage(b),settings:settingsPage,backup:backupPage}[a]||cardsPage)()}
addEventListener('hashchange',route);
load().then(()=>{route();navigator.storage?.persist?.().catch(()=>{})}).catch(()=>{app.innerHTML='<p class="note bad">تعذر فتح التخزين على هذا الجهاز. جرّب متصفح Chrome، وتأكد أنك لست في وضع التصفح الخاص.</p>'});
const APP_VERSION=7;
// A new version takes over as soon as it is downloaded; reload once so the page uses it.
if('serviceWorker' in navigator&&location.protocol!=='file:'){const had=!!navigator.serviceWorker.controller;let done=false;
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had&&!done){done=true;location.reload()}});
 navigator.serviceWorker.register('sw.js').then(r=>r.update()).catch(()=>{})}
