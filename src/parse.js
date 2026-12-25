import {today,addD,addM,dow,iso,D,norm,MONTHS} from './util.js';
import {S,list} from './store.js';
const WD={dushanba:1,seshanba:2,chorshanba:3,payshanba:4,juma:5,shanba:6,yakshanba:7,mon:1,monday:1,tue:2,tuesday:2,wed:3,wednesday:3,thu:4,thursday:4,fri:5,friday:5,sat:6,saturday:6,sun:7,sunday:7};
const WDR="dushanba|seshanba|chorshanba|payshanba|yakshanba|shanba|juma|monday|tuesday|wednesday|thursday|friday|saturday|sunday|mon|tue|wed|thu|fri|sat|sun";
const MR='yanvar|fevral|mart|aprel|may|iyun|iyul|avgust|sentabr|sentyabr|oktabr|oktyabr|noyabr|dekabr|yan|fev|apr|avg|sen|okt|noy|dek';
const mi=m=>{m=m.slice(0,3)==='iyu'?m.slice(0,4):m.slice(0,3);return{yan:1,fev:2,mar:3,apr:4,may:5,iyun:6,iyul:7,avg:8,sen:9,okt:10,noy:11,dek:12}[m]};
const B='(?<![\\p{L}\\p{N}\'])',E='(?![\\p{L}\\p{N}\'])';
const rx=s=>new RegExp(B+'(?:'+s+')'+E,'giu');
const nextDow=(w,from,skip)=>{let n=(w-dow(from)+7)%7;if(skip&&n<1)n+=7;return addD(from,n)};
export function firstDue(r,from=today()){
  if(r.f==='w'&&r.days&&r.days.length){for(let i=0;i<8;i++){const d=addD(from,i);if(r.days.includes(dow(d)))return d}}
  if(r.f==='m'&&r.day){let d=from.slice(0,8)+'01',l=new Date(D(d).getFullYear(),D(d).getMonth()+1,0).getDate();let c=d.slice(0,8)+String(Math.min(r.day,l)).padStart(2,'0');return c>=from?c:nextRec(r,c)}
  if(r.f==='mw')return nthDow(from,r)>=from?nthDow(from,r):nthDow(addM(from.slice(0,8)+'01',1),r);
  return from;
}
function nthDow(s,r){const a=s.slice(0,8)+'01';const f=addD(a,(r.dow-dow(a)+7)%7);return addD(f,7*(r.nth-1))}
export function nextRec(r,due){
  const n=r.n||1;
  if(r.f==='d')return addD(due,n);
  if(r.f==='w'){if(r.days&&r.days.length){for(let i=1;i<=7;i++){const d=addD(due,i);if(r.days.includes(dow(d))){if(n>1&&dow(d)<=dow(due))return addD(d,7*(n-1));return d}}}return addD(due,7*n)}
  if(r.f==='m'){const d=addM(due,n);if(r.day){const x=D(d),l=new Date(x.getFullYear(),x.getMonth()+1,0).getDate();return d.slice(0,8)+String(Math.min(r.day,l)).padStart(2,'0')}return d}
  if(r.f==='mw')return nthDow(addM(due.slice(0,8)+'01',n),r);
  if(r.f==='y')return addM(due,12*n);
  return addD(due,1);
}
export function advance(r,due){let d=nextRec(r,due);const t=today();for(let i=0;i<5000&&d<=t;i++)d=nextRec(r,d);return d}
const DN=['','dushanba','seshanba','chorshanba','payshanba','juma','shanba','yakshanba'];
export function recText(r){
  if(!r)return'';const n=r.n||1;
  if(r.f==='d')return n===1?'har kuni':`har ${n} kunda`;
  if(r.f==='w'){const k=(r.days||[]).join();if(k==='1,2,3,4,5')return'ish kunlari';const p=n===1?'har':`har ${n} haftada`;return r.days&&r.days.length?`${p} ${r.days.map(d=>DN[d]).join(', ')}`:n===1?'har hafta':`har ${n} haftada`}
  if(r.f==='m')return r.day?`har oyning ${r.day}-kuni`:n===1?'har oy':`har ${n} oyda`;
  if(r.f==='mw')return`oyning ${r.nth}-${DN[r.dow]}si`;
  return n===1?'har yil':`har ${n} yilda`;
}
export function parseTask(text,ignore=[]){
  const s=norm(text),tk=[],used=[];
  const free=(a,b)=>!used.some(u=>a<u[1]&&b>u[0]);
  const take=(type,a,b,value)=>{const raw=text.slice(a,b);if(ignore.includes(type+':'+norm(raw)))return false;if(!free(a,b))return false;used.push([a,b]);tk.push({type,a,b,value,raw});return true};
  const has=t=>tk.some(k=>k.type===t);
  const out={title:'',labels:[],pri:4};
  // loyiha
  let h=-1;while((h=s.indexOf('#',h+1))>-1){
    if(h>0&&!/\s/.test(s[h-1]))continue;
    const rest=s.slice(h+1);let best=null;
    for(const p of list('projects')){const n=norm(p.name);if(rest.startsWith(n)&&(!rest[n.length]||/[\s,.]/.test(rest[n.length]))&&(!best||n.length>best.n))best={p,n:n.length}}
    if(best){if(take('project',h,h+1+best.n,best.p.id)){out.projectId=best.p.id;
        const q=s.slice(h+1+best.n).match(/^\s+\/(\S[^#@]*)/);if(q)for(const sc of best.p.sections||[]){const n=norm(sc.name);const at=h+1+best.n+q[0].indexOf('/');if(s.slice(at+1).startsWith(n)){take('section',at,at+1+n.length,sc.id);out.sectionId=sc.id}}}}
    else{const m=rest.match(/^[^\s#@,]+/);if(m&&take('project',h,h+1+m[0].length,null))out.newProject=text.slice(h+1,h+1+m[0].length)}
  }
  for(const m of s.matchAll(/(?<=^|\s)@([^\s@#,]+)/g)){const nm=text.slice(m.index+1,m.index+m[0].length);const ex=list('labels').find(l=>norm(l.name)===m[1]);if(take('label',m.index,m.index+m[0].length,ex?ex.name:nm))out.labels.push(ex?ex.name:nm)}
  for(const m of s.matchAll(rx('p([1-4])')))if(!has('pri')&&take('pri',m.index,m.index+m[0].length,+m[1]))out.pri=+m[1];
  for(const m of s.matchAll(rx('(\\d+)\\s*(?:pomodoro|pomidor|pom)|~\\s?(\\d+)')))if(!has('est')&&take('est',m.index,m.index+m[0].length,+(m[1]||m[2])))out.est=+(m[1]||m[2]);
  for(const m of s.matchAll(/(?<=^|\s)!(\d{1,3})(?!\d|:)/g))if(!has('rem')&&take('rem',m.index,m.index+m[0].length,+m[1]))out.rem=+m[1];
  // takror
  const R=(re,f)=>{if(out.rec)return;for(const m of s.matchAll(rx(re))){const v=f(m);if(v&&take('rec',m.index,m.index+m[0].length,v)){out.rec=v;return}}};
  R('har\\s+oyning\\s+(\\d{1,2})[- ]?(?:chi|inchi)?\\s*(?:kuni|sanasi(?:da)?|sida)?',m=>+m[1]<32&&{f:'m',n:1,day:+m[1]});
  R('ish\\s+kunlari(?:da)?|every\\s+weekday',()=>({f:'w',n:1,days:[1,2,3,4,5]}));
  R(`(?:har|every)\\s+((?:${WDR})(?:(?:\\s*,\\s*|\\s+va\\s+|\\s+)(?:${WDR}))*)(?:\\s+kun(?:i|lari))?`,m=>({f:'w',n:1,days:[...new Set(m[1].match(new RegExp(WDR,'g')).map(w=>WD[w]))].sort()}));
  R(`((?:${WDR})(?:(?:\\s*,\\s*|\\s+va\\s+)(?:${WDR}))*)\\s+kunlari`,m=>({f:'w',n:1,days:[...new Set(m[1].match(new RegExp(WDR,'g')).map(w=>WD[w]))].sort()}));
  R('har\\s+(\\d{1,3})\\s+(kun|hafta|oy|yil)(?:da)?',m=>({f:{kun:'d',hafta:'w',oy:'m',yil:'y'}[m[2]],n:+m[1]}));
  R('har\\s+(?:kun(?:i|da)?)|kunda|every\\s*day',()=>({f:'d',n:1}));
  R('har\\s+hafta(?:da)?|every\\s+week',()=>({f:'w',n:1}));
  R('har\\s+oy(?:da)?|every\\s+month',()=>({f:'m',n:1}));
  R('har\\s+yil(?:i|da)?|every\\s+year',()=>({f:'y',n:1}));
  // sana
  const T=today(),SF="(?:ga|da|dan|gacha|ning|gi)?";
  const X=(re,f)=>{if(out.due)return;for(const m of s.matchAll(rx(re))){const v=f(m);if(v&&take('date',m.index,m.index+m[0].length,v)){out.due=v;return}}};
  X('bugun'+SF+'|today|сегодня',()=>T);X('ertaga(?:ga)?|ertan(?:gi)?|erta(?!\\s*bilan)|tomorrow|завтра',()=>addD(T,1));X('indin'+SF+'|indinga|послезавтра',()=>addD(T,2));
  X('(\\d{1,3})\\s+kun(?:dan)?\\s+keyin',m=>addD(T,+m[1]));X('(\\d{1,2})\\s+hafta(?:dan)?\\s+keyin',m=>addD(T,7*m[1]));X('(\\d{1,2})\\s+oy(?:dan)?\\s+keyin',m=>addM(T,+m[1]));
  X(`keyingi\\s+(${WDR})${SF}(?:\\s+kuni?${SF})?`,m=>addD(nextDow(WD[m[1]],addD(T,8-dow(T))),0));
  X('keyingi\\s+hafta'+SF,()=>addD(T,8-dow(T)));X('keyingi\\s+oy'+SF,()=>addM(T,1).slice(0,8)+'01');
  X('(?:hafta\\s+oxiri|dam\\s+olish\\s+kuni)'+SF,()=>nextDow(6,T));X('oy\\s+oxiri'+SF,()=>{const d=D(T);return iso(new Date(d.getFullYear(),d.getMonth()+1,0))});
  X(`(\\d{1,2})\\s*[-–]?\\s*(?:chi|inchi)?\\s*(${MR})${SF}(?:\\s+(20\\d\\d))?`,m=>{const mo=mi(m[2]),d=+m[1];if(!mo||d<1||d>31)return;let y=m[3]?+m[3]:+T.slice(0,4);let v=iso(new Date(y,mo-1,d));if(!m[3]&&v<T)v=iso(new Date(y+1,mo-1,d));return v});
  X('(\\d{1,2})\\.(\\d{1,2})(?:\\.(\\d{4}|\\d{2}))?',m=>{const d=+m[1],mo=+m[2];if(d<1||d>31||mo<1||mo>12)return;let y=m[3]?(m[3].length===2?2000+ +m[3]:+m[3]):+T.slice(0,4);let v=iso(new Date(y,mo-1,d));if(!m[3]&&v<T)v=iso(new Date(y+1,mo-1,d));return v});
  X(`(?:shu\\s+)?(${WDR})${SF}(?:\\s+kuni?${SF})?`,m=>nextDow(WD[m[1]],T));
  // vaqt
  const Q=(re,f)=>{if(out.time)return;for(const m of s.matchAll(rx(re))){const v=f(m);if(v&&take('time',m.index,m.index+m[0].length,v)){out.time=v;return}}};
  const tm=(h,mn=0)=>h<24&&mn<60?`${String(h).padStart(2,'0')}:${String(mn).padStart(2,'0')}`:null;
  Q("(ertalab|kunduzi|tushdan\\s+keyin|kechqurun|kechasi|oqshom)\\s*(?:soat\\s*)?(\\d{1,2})(?::(\\d{2}))?\\s*(?:da|ga|lar(?:da)?)?",m=>{let h=+m[2];if(m[1]!=='ertalab'&&h<12&&!(m[1]==='kechasi'&&h<5))h+=12;return tm(h,+(m[3]||0))});
  Q('(?:soat\\s*)?(\\d{1,2}):(\\d{2})\\s*(?:da|ga|gacha|dan)?',m=>tm(+m[1],+m[2]));
  Q('soat\\s*(\\d{1,2})(?:\\s*(?:da|ga|gacha|dan|larda))?',m=>tm(+m[1]));
  Q('ertalab',()=>'09:00');Q('tushda|tushlikda',()=>'13:00');Q('kechqurun|oqshom',()=>'19:00');
  if(out.rec&&!out.due)out.due=firstDue(out.rec);
  if(out.time&&!out.due){const n=new Date();out.due=out.time>`${String(n.getHours()).padStart(2,'0')}:${String(n.getMinutes()).padStart(2,'0')}`?T:addD(T,1)}
  tk.sort((a,b)=>a.a-b.a);let r='',p=0;for(const k of tk){r+=text.slice(p,k.a);p=k.b}r+=text.slice(p);
  out.title=r.replace(/\s+/g,' ').replace(/\s+([,.;:])/g,'$1').replace(/^[\s,;:-]+|[\s,;:-]+$/g,'');out.title=out.title?out.title[0].toUpperCase()+out.title.slice(1):'';out.tokens=tk;return out;
}
// ---------- pul ----------
const NW={bir:1,ikki:2,uch:3,"to'rt":4,tort:4,besh:5,olti:6,yetti:7,sakkiz:8,"to'qqiz":9,toqqiz:9,"o'n":10,on:10,yigirma:20,"o'ttiz":30,ottiz:30,qirq:40,ellik:50,oltmish:60,yetmish:70,sakson:80,"to'qson":90,toqson:90};
const MULT={yuz:100,ming:1e3,k:1e3,тыс:1e3,минг:1e3,mln:1e6,million:1e6,milyon:1e6,milion:1e6,млн:1e6,mlrd:1e9,milliard:1e9};
const CR={$:'USD',dollar:'USD',usd:'USD','so\'m':'UZS',som:'UZS','so\'mga':'UZS',сум:'UZS',uzs:'UZS',evro:'EUR',yevro:'EUR',euro:'EUR','€':'EUR',rubl:'RUB',rub:'RUB'};
export function amounts(text){
  const s=norm(text),re=/\$|€|\d[\d\u00a0 .,]*\d|\d|[\p{L}']+/gu,tok=[];
  for(const m of s.matchAll(re))tok.push({t:m[0],a:m.index,b:m.index+m[0].length});
  const out=[];let i=0;
  const strip=w=>{if(NW[w]!=null||MULT[w]||CR[w]||w==='yarim')return w;const m=w.match(/^(.*?)(?:ga|dan|lik|ni|ta|tadan|larga|likka)$/);return m&&(NW[m[1]]!=null||MULT[m[1]]||CR[m[1]])?m[1]:w};
  while(i<tok.length){
    let j=i,total=0,cur=0,seen=false,mul=false,cy=null,half=false,digit=false;const a=tok[i].a;let b=a;
    if(tok[j].t==='$'||tok[j].t==='€'){if(tok[j+1]&&/^\d/.test(tok[j+1].t)){cy=CR[tok[j].t];j++}else{i++;continue}}
    for(;j<tok.length;j++){
      let w=tok[j].t;if(j>i&&/[,;.\n]/.test(s.slice(b,tok[j].a))&&seen)break;
      if(/^\d/.test(w)){if(digit&&!mul)break;let v=w.replace(/[\u00a0 ]/g,'');const next=tok[j+1]&&strip(tok[j+1].t);
        if(/^\d{1,3}([.,]\d{3})+$/.test(v))v=v.replace(/[.,]/g,'');else if(/^\d+[.,]\d{1,2}$/.test(v))v=v.replace(',','.');else v=v.replace(/[.,]+$/,'').replace(/[.,]/g,'');
        const g=w.trim().split(/[\u00a0 ]+/);if(g.length>1&&!g.slice(1).every(x=>/^\d{3}$/.test(x))){v=g[0];tok.splice(j,1,{t:g[0],a:tok[j].a,b:tok[j].a+g[0].length},{t:g.slice(1).join(' '),a:tok[j].b-g.slice(1).join(' ').length,b:tok[j].b})}
        cur+=parseFloat(v);seen=true;digit=true;mul=false;b=tok[j].b;continue}
      const k=strip(w);
      if(NW[k]!=null&&!(digit&&!mul)){cur+=NW[k];seen=true;mul=false;b=tok[j].b;continue}
      if(k==='yarim'){const nx=tok[j+1]&&strip(tok[j+1].t);if(MULT[nx]>=1e3){cur+=.5;seen=true;b=tok[j].b;continue}if(seen&&mul){half=true;b=tok[j].b;continue}break}
      if(MULT[k]){if(k==='yuz'){{const nx=tok[j+1]&&strip(tok[j+1].t);if(!seen&&!(nx&&(MULT[nx]||NW[nx]!=null||CR[nx])))break}cur=(cur%100||1)*100+(cur>=100?cur-cur%100:0)}else{if(!seen&&k==='k')break;total+=(cur||1)*MULT[k];cur=0}seen=true;mul=true;b=tok[j].b;continue}
      if(CR[k]&&seen){cy=CR[k];b=tok[j].b;j++;break}
      break;
    }
    if(seen&&(total||cur)&&(digit||mul||cy)){
      let v=total+cur;if(half)v+=5e2;let guess=false;
      const before=s.slice(0,a),after=s.slice(b,b+14);
      if(/^\s*(?:(?:ta|kun|soat|daqiqa|daq|marta|kg|kilo|litr|dona|yosh|-?sinf|-?chi|-?dars|oy|hafta|yil)(?![\p{L}'])|[:-])/u.test(after)&&!cy&&!mul){i=Math.max(j,i+1);continue}
      if(/^\d{7,}$/.test(s.slice(a,b))&&/tel|raqam|reester/.test(s)){i=Math.max(j,i+1);continue}
      if(!cy&&v<1000&&!mul){v*=1000;guess=true}
      out.push({v,cur:cy||'UZS',a,b,guess,named:!!cy});i=Math.max(j,i+1)
    }else i++;
  }
  return out;
}
export function guessCat(text,kind){
  const s=' '+norm(text)+' ',learn=S.set.learn||{};
  for(const w of Object.keys(learn))if(s.includes(w)){const c=S.cats.get(learn[w]);if(c&&c.kind===kind)return c.id}
  let best=null;const weak=(c,w)=>c.id==='oila'||/^(bolni|kasalxona|do'kon|dokon|magazin|market)/.test(w); // odam va joy nomi: boshqa belgi boʻlsa, u ustun
  for(const c of list('cats'))if(c.kind===kind)for(const w of (c.words||'').split(' '))if(w.length>1){const i=s.indexOf(w);const q=weak(c,w)?w.length-50:w.length;if(i>0&&/[^\p{L}']/u.test(s[i-1])&&(!best||q>best.n))best={id:c.id,n:q}}
  if(kind==='in'&&!best)return'i_boshqa';return best?best.id:'boshqa';
}
const IN=/(kirim|tush(?:di|um|gan)|oylik|maosh|daromad|foyda|bonus|sotdim|sotildi|stipendiya|to'lov qildi|to'lab berdi|keldi|ishlab topdim|qaytarib berdi)/;
const OUT=/(berdim|to'ladim|toladim|sarfla|ketdi|xarid|sotib|chiqim|xarajat|tashla)/;
export function kindOf(text){const s=norm(text);
  if(/qarz(?!dorli)/.test(s)){if(/qarz(?:ga|ini|imni)?\s+(?:oldim|olib)|qarz\s+ko'tardim/.test(s))return'borrow';if(/qaytar|uzdi/.test(s))return/(?:berdim|qaytardim|uzdim)/.test(s)?'repayOut':'repayIn';return'lend'}
  if(/(o'tkazdim|ko'chirdim|yechdim|yechib oldim)/.test(s)&&/(karta|naqd|hisob)/.test(s))return'transfer';
  if(IN.test(s)&&!/(berdim|to'ladim|toladim|sarfladim|ketdi|xarajat)/.test(s))return'in';
  if(/(\+)\s*\d/.test(s))return'in';return'out'}
const ORD={birinchi:1,ikkinchi:2,uchinchi:3,"to'rtinchi":4,beshinchi:5,oltinchi:6,yettinchi:7,sakkizinchi:8,"to'qqizinchi":9,"o'ninchi":10,yigirmanchi:20,"o'ttizinchi":30},TEN={"o'n":10,yigirma:20,"o'ttiz":30};
const ordDate=t=>t.replace(/(?:(o'n|yigirma|o'ttiz)\s+)?([\p{L}']+inchi|yigirmanchi)\s+(?=(?:yanvar|fevral|mart|aprel|may|iyun|iyul|avgust|sentabr|oktabr|noyabr|dekabr))/gu,(m,a,b)=>ORD[b]?((a?TEN[a]:0)+ORD[b])+'-':m);
export function parseMoney(text){
  const am=amounts(text);if(!am.length)return[];
  let segs=[];
  if(am.length===1)segs=[[0,text.length,am[0]]];
  else{let p=0;am.forEach((x,i)=>{let e=text.length;if(i<am.length-1){const gap=text.slice(x.b,am[i+1].a),m=[...gap.matchAll(/[,;\n]|\.\s|\s+va\s+|\s+keyin\s+/g)];if(m.length)e=x.b+m[m.length-1].index+(/^[,;\n.]/.test(m[m.length-1][0])?1:0);else if(/(?:dim|dik|ketdi|bo'ldi|tushdi|di)\s*$/.test(norm(gap)))e=am[i+1].a;else if(norm(text.slice(p,x.a)).replace(/(?:^|\s)(?:bugun|kecha|men)(?=\s|$)/g,'').trim())e=x.b;else{const w=gap.match(/^\s*\S+/);e=x.b+(w?w[0].length:0)}}segs.push([p,e,x]);p=e})}
  let gd=null;const g=norm(text);const dt=t0=>{const T=today(),t=ordDate(t0);if(/kecha(?:gi)?(?![\p{L}'])/u.test(t)&&!/kechasi/.test(t))return addD(T,-1);if(/avvalgi kun|o'tgan kuni|ursi kun/.test(t))return addD(T,-2);const m=t.match(/(\d{1,2})\s*-?\s*(yanvar|fevral|mart|aprel|may|iyun|iyul|avgust|sentabr|oktabr|noyabr|dekabr)/);if(m){let v=iso(new Date(+T.slice(0,4),MONTHS.indexOf(m[2]),+m[1]));if(v>T)v=iso(new Date(+T.slice(0,4)-1,MONTHS.indexOf(m[2]),+m[1]));return v}return null};
  gd=dt(g);
  const labs=[...text.matchAll(/(?<=^|\s)@([^\s@#,]+)/g)].map(m=>{const e=list('labels').find(l=>norm(l.name)===norm(m[1]));return e?e.name:m[1]});
  return segs.map(([a,b,x])=>{
    const raw=text.slice(a,b),kind0=kindOf(raw),kind=kind0==='out'&&segs.length===1?kindOf(text):kind0;
    const k2=kind==='in'?'in':'out';
    let note=(text.slice(a,x.a)+' '+text.slice(x.b,b)).replace(/@\S+/g,' ').replace(/(?<![\p{L}'])(kecha|bugun|so'm|soʻm|va|men|ga|uchun|ketdi|berdim|to'ladim|toʻladim|sarfladim|xarajat qildim|chiqim|kirim)(?![\p{L}'])/giu,' ').replace(/^[\s,.;:+\-–]+|[\s,.;:+\-–]+$/g,'').replace(/\s+/g,' ').trim();
    let person='';if(/lend|borrow|repay/.test(kind)){const m=note.replace(/qarz\p{L}*|oldim|berdim|qaytardi\p{L}*|uzdi\p{L}*/giu,' ').trim().match(/^[\p{L}ʻʼ']+/u);person=m?m[0].replace(/(?:dan|ga|ka|ning)$/,''):'';person=person?person[0].toUpperCase()+person.slice(1):''}
    const ac=/naqd/.test(norm(raw))?'naqd':/kart/.test(norm(raw))?'karta':null;
    return{kind,amount:x.v,cur:x.cur,guess:x.guess,cat:k2==='in'?guessCat(raw,'in'):guessCat(raw,'out'),note:note?note[0].toUpperCase()+note.slice(1):'',date:dt(norm(raw))||gd||today(),person,account:ac,labels:labs,raw}
  });
}
