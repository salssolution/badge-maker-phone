// Draws a badge on a 1080x1712 canvas (CR80 card ratio).
// p = {co:{name,title,color,show,logo,stamp}, card:{name,job,emp,nid4,place,from,to,photo}, ap:{name,title,date,sig}|null}
// No QR code: this version keeps everything on the phone, so there is no online page to check a card against.
{
const imgs=new Map(),load=s=>{if(!s)return Promise.resolve(null);let i=imgs.get(s);if(!i){i=new Image();i.ready=new Promise(r=>{i.onload=()=>r(i);i.onerror=()=>r(null)});i.src=s;imgs.set(s,i);if(imgs.size>60)imgs.delete(imgs.keys().next().value)}return i.ready};
const fonts=Promise.all([400,700].map(w=>document.fonts.load(w+' 40px Plex','بطاقة 123'))).catch(()=>{});
const light=h=>{const n=parseInt(h.slice(1),16);return .299*(n>>16)+.587*(n>>8&255)+.114*(n&255)>150};
window.drawCard=async(c,p)=>{
 const job=c.job=(c.job||0)+1,[logo,photo,stamp,sig]=await Promise.all([load(p.co.logo),load(p.card.photo),load(p.co.stamp),load(p.ap?.sig),fonts]);if(job!==c.job)return false;
 const x=c.getContext('2d'),d=p.card,co=p.co,lt=light(co.color),iso=s=>'⁦'+s+'⁩',dt=s=>s?iso(s.split('-').join('/')):'—';
 const text=(s,px,py,w,size,max,al='right')=>{x.textAlign=al;const f=()=>x.font=`${w} ${size}px Plex,Tahoma,sans-serif`;f();while(size>22&&x.measureText(s).width>max){size-=2;f()}x.fillText(s,px,py,max)};
 const rr=(a,b,w,h,r)=>{x.beginPath();x.roundRect(a,b,w,h,r)};
 x.save();x.direction='rtl';x.fillStyle='#fff';x.fillRect(0,0,1080,1712);x.fillStyle=co.color;x.fillRect(0,0,1080,400);
 x.fillStyle='#fff';rr(60,40,190,180,24);x.fill();
 if(logo){const k=Math.min(166/logo.width,156/logo.height),w=logo.width*k,h=logo.height*k;x.drawImage(logo,155-w/2,130-h/2,w,h)}else{x.fillStyle='#11163a';text('شعار',155,145,700,44,130,'center')}
 x.fillStyle=lt?'#11163a':'#fff';text(co.name||'اسم الجهة',1010,125,700,66,720);text(co.title||'',1010,200,400,44,720);
 x.save();rr(350,250,380,460,36);x.fillStyle='#dfe3f6';x.fill();x.clip();
 if(photo){const k=Math.max(380/photo.width,460/photo.height),w=photo.width*k,h=photo.height*k;x.drawImage(photo,540-w/2,250+(460-h)*.3,w,h)}else{x.fillStyle='#8d97cf';x.beginPath();x.arc(540,430,88,0,7);x.fill();x.beginPath();x.ellipse(540,720,170,170,0,0,7);x.fill()}
 x.restore();x.lineWidth=10;x.strokeStyle='#fff';rr(350,250,380,460,36);x.stroke();
 x.fillStyle='#11163a';text(d.name||'الاسم الكامل',540,805,700,68,960,'center');x.fillStyle=lt?'#11163a':co.color;text(d.job||'الوظيفة',540,872,700,46,960,'center');
 const rows=[['emp','الرقم الوظيفي',d.emp||'—'],['nid','الهوية الوطنية',d.nid?iso(d.nid):d.nid4?iso('••••••'+d.nid4):'—'],['from','تاريخ الإصدار',dt(d.from)],['to','تاريخ الانتهاء',dt(d.to)],['place','مكان الإصدار',d.place||'—']].filter(r=>r[0]==='to'||co.show.includes(r[0]));
 rows.forEach(([,a,b],i)=>{const y=965+i*82;x.fillStyle='#555b7d';text(a,1000,y,400,42,400);x.fillStyle='#11163a';text(b,80,y,700,46,500,'left');x.fillStyle='#d5d9ec';x.fillRect(80,y+24,920,2)});
 // Approval box on the right; on the left the stamp and the signature line sit side by side.
 x.lineWidth=3;x.strokeStyle='#d5d9ec';if(!p.ap)x.setLineDash([12,9]);rr(560,1355,440,265,20);x.stroke();x.setLineDash([]);
 if(p.ap){const y=p.ap.title?1440:1465;x.fillStyle='#11163a';text(p.ap.name||'—',975,y,700,44,390);
  if(p.ap.title){x.fillStyle='#555b7d';text(p.ap.title,975,y+57,400,34,390)}x.fillStyle='#555b7d';text(dt(p.card.from||p.ap.date),975,y+(p.ap.title?117:62),400,32,390)}
 else{x.fillStyle='#8d97cf';text('اسم المعتمد',780,1475,700,34,380,'center');text('ومسماه وتاريخ الاعتماد',780,1522,400,30,380,'center')}
 if(stamp){const k=Math.min(150/stamp.width,150/stamp.height),w=stamp.width*k,h=stamp.height*k;x.save();x.globalCompositeOperation='multiply';x.globalAlpha=.8;x.drawImage(stamp,160-w/2,1487-h/2,w,h);x.restore()}
 else if(!p.ap){x.setLineDash([12,9]);x.lineWidth=3;x.strokeStyle='#d5d9ec';x.beginPath();x.arc(160,1487,72,0,7);x.stroke();x.setLineDash([]);x.fillStyle='#8d97cf';text('الختم',160,1499,700,32,130,'center')}
 if(sig){const k=Math.min(260/sig.width,120/sig.height),w=sig.width*k,h=sig.height*k;x.save();x.globalCompositeOperation='multiply';x.drawImage(sig,400-w/2,1558-h,w,h);x.restore()}
 x.lineWidth=3;x.strokeStyle='#11163a';x.beginPath();x.moveTo(265,1565);x.lineTo(535,1565);x.stroke();x.fillStyle='#555b7d';text('التوقيع',400,1608,400,30,260,'center');
 x.fillStyle=co.color;x.fillRect(0,1642,1080,70);
 x.restore();return true;
};
}
