// yengil kun, yaqinlar, "boʻldi, yoping" va hayot oʻlchovi hisobi
import {S,list,put,patch,cached,setting} from './store.js';
import {today,addD,diffD,sum,uid,short} from './util.js';
import * as L from './logic.js';
import * as C from './sci.js';
const off=k=>!!(S.set.off||{})[k];
const day=()=>S.days.get(today())||{id:today()};
const sday=p=>put('days',{...day(),...p});
// ---------- yengil kun ----------
export const isLight=()=>L.light(today());
export function setLight(on){sday({light:on?Date.now():null})}
export function lightRun(){let n=0,d=today();while(L.light(d)&&n<30){n++;d=addD(d,-1)}return n}
// soati bor ish yashirilmaydi: uchrashuv oʻtib ketmasin
export function waiting(){const m=day().main,a=L.dueOn(today()).filter(t=>t.id!==m);return{timed:a.filter(t=>t.time),soft:a.filter(t=>!t.time),move:a.filter(t=>!t.time&&!t.rec)}}
export function toTomorrow(){const a=waiting().move,o=a.map(t=>({...t})),d=addD(today(),1);a.forEach(t=>patch('tasks',t.id,{due:d,top:null}));return{n:a.length,undo:()=>o.forEach(t=>put('tasks',t))}}
export function lightSay(){const td=today(),n=lightRun(),m=day(),dn=L.doneOn(td).length;if(m.won)return'Shu yetadi. Endi bemalol dam oling.';if(dn)return`Bugun ${dn} ta ish bajarilgan. Shu ham yetadi, qolgani ixtiyoriy.`;if(L.active(td))return'Bugun fokus qildingiz. Shu ham yetadi, qolgani ixtiyoriy.';if(n>=3)return`Ketma-ket ${n}-yengil kun. Charchoq oʻtmayotgan boʻlsa, ishni kamaytiring yoki bir kun toʻliq dam oling.`;return'Bugun bitta ish yetarli. Qilolmasangiz ham seriyangiz uzilmaydi.'}
export function tired(){if(isLight()||off('light'))return null;const td=today(),h=new Date().getHours();if(L.doneOn(td).length||L.minOn(td)||!list('tasks').length)return null;const n=L.dueOn(td).length;
  if(C.gap()>=2&&L.xp()>0)return'Bir necha kun boʻlmadi. Bitta ish bilan qayting';
  if(h>=12&&C.load().over)return'Bugunga odatdagidan ancha koʻp ish yigʻilgan';
  if(h>=15&&n>=4)return`Kun oʻtyapti, ${n} ta ish turibdi. Bittasi ham yetadi`;return null}
// ---------- yaqinlar ----------
export const EVERY=[[1,'har kuni'],[3,'3 kunda bir'],[7,'har hafta'],[14,'2 haftada bir'],[30,'har oy'],[90,'3 oyda bir']];
export const every=n=>(EVERY.find(x=>x[0]===n)||[0,`${n} kunda bir`])[1];
const raw=()=>S.set.people||[];
function bday(s){if(!s)return null;const td=today(),y=+td.slice(0,4),md=s.slice(5);let d=`${y}-${md}`;let n=diffD(d,td);if(n<0)n=diffD(`${y+1}-${md}`,td);return n}
export const people=()=>cached('ppl',()=>raw().map(p=>{const lg=p.log||[],last=[lg[lg.length-1],p.since].filter(Boolean).sort().pop()||null,n=last?Math.max(0,diffD(today(),last)):null;return{...p,last,n,over:n==null?1.2:n/p.every,b:bday(p.bd)}}).sort((a,b)=>b.over-a.over||a.name.localeCompare(b.name)));
export const person=id=>people().find(p=>p.id===id);
export function savePerson(p){const id=p.id||uid(),a=raw(),{last,n,over,b,...x}=p;setting({people:p.id?a.map(o=>o.id===id?{...o,...x}:o):[...a,{log:[],...x,id,at:today()}]});return id}
export function delPerson(id){const a=raw();setting({people:a.filter(p=>p.id!==id)});return()=>setting({people:a})}
export function talked(id,on=true){const td=today(),a=raw();setting({people:a.map(p=>{if(p.id!==id)return p;const l=(p.log||[]).filter(d=>d!==td);return{...p,log:(on?[...l,td]:l).slice(-400)}})});return()=>talked(id,!on)}
export const talkedToday=()=>people().filter(p=>p.n===0);
// kuniga koʻpi bilan bitta odam eslatiladi
export function near(){if(off('yaqin')||day().nearSkip||talkedToday().length)return null;const a=people();return a.find(p=>p.b===0)||a.find(p=>p.over>=1)||null}
export const skipNear=()=>{sday({nearSkip:1});return()=>sday({nearSkip:null})};
export const ago=p=>p.n==null?'Ancha boʻldi gaplashmaganingizga':p.n===0?'Bugun gaplashdingiz':p.n===1?'Kecha gaplashgansiz':`${p.n} kundan beri gaplashmadingiz`;
export function talks(a,b){let n=0;const w=new Set();raw().forEach(p=>(p.log||[]).forEach(d=>{if(d>=a&&d<=b){n++;w.add(p.id)}}));return{n,who:w.size}}
// ---------- "boʻldi, yoping" ----------
export const byeOn=()=>!off('bye');
export const needBye=k=>byeOn()&&!(day().bye||{})[k];
export const markBye=k=>sday({bye:{...(day().bye||{}),[k]:Date.now()}});
export const useMin=d=>Math.round(((S.days.get(d)||{}).use||0)/60);
export const addUse=s=>sday({use:(day().use||0)+s});
export function useAvg(a,b){const r=list('days').filter(d=>d.id>=a&&d.id<=b&&d.use>0);return r.length>=3?sum(r,d=>d.use)/60/r.length:null}
// ---------- hayot oʻlchovi ----------
export const DOM=[['pul','Daromad','wallet'],['aloqa','Munosabat','heart'],['tana','Sogʻliq','pulse'],['tinch','Xotirjamlik','leaf']];
export const lives=()=>cached('lives',()=>list('days').filter(d=>d.life).map(d=>({d:d.id,...d.life})).sort((a,b)=>a.d<b.d?-1:1));
export const total=x=>sum(DOM,k=>x[k[0]]);
export const STEP=28;
export function lifeDue(){if(off('life'))return false;const a=lives(),td=today();if(a.length)return diffD(td,a[a.length-1].d)>=STEP;return(L.xp()>0||list('tasks').length>3)&&diffD(td,S.set.created||td)>=1}
export const nextLife=()=>{const a=lives();return a.length?addD(a[a.length-1].d,STEP):today()};
export const saveLife=v=>sday({life:v});
export function weakest(){const a=lives();if(!a.length)return null;const x=a[a.length-1],p=a[a.length-2];return[...DOM].sort((m,n)=>x[m[0]]-x[n[0]]||(p?(x[m[0]]-p[m[0]])-(x[n[0]]-p[n[0]]):0))[0][0]}
// ilova biladigan raqamlar: oxirgi 30 kun va undan oldingi 30 kun
export function facts(){return cached('facts',()=>{const td=today(),a=addD(td,-29),b0=addD(td,-59),b1=addD(td,-30),i=L.moneyStats(a,td).in,j=L.moneyStats(b0,b1).in,t=talks(a,td),ov=L.overdue().length,us=useAvg(a,td),late=L.sessBetween(a,td).filter(s=>{const h=new Date(s.start).getHours();return h>=23||h<4}).length,hd=S.set.hide,o={};
  if(i>0||j>0)o.pul=hd?'Kirim yashirilgan':`Oxirgi 30 kunda kirim ${short(i)}${j>0?`, undan oldingi 30 kunda ${short(j)}`:''}`;
  if(raw().length)o.aloqa=t.n?`Oxirgi 30 kunda ${t.who} yaqiningiz bilan ${t.n} marta gaplashdingiz`:'Oxirgi 30 kunda suhbat yozilmagan';
  if(late)o.tana=`Oxirgi 30 kunda ${late} marta soat 23 dan keyin ishladingiz`;
  o.tinch=[ov?`Hozir ${ov} ta ish kechikkan`:'Kechikkan ish yoʻq',us!=null&&`Barakat ochiq turgani: kuniga ${Math.max(1,Math.round(us))} daqiqa`].filter(Boolean).join('. ');return o})}
export function verdict(){const a=lives(),n=a.length;if(!n)return null;const f=a[0],l=a[n-1],d=total(l)-total(f);
  if(n===1)return{k:'first',t:'Bu boshlangʻich nuqta',p:'Bir oydan keyin yana baholaysiz, shunda oʻzgarish koʻrinadi.'};
  if(d>0)return{k:'up',t:`Boshlanganidan beri jami +${d}`,p:'Yoʻl toʻgʻri. Pastroq turgan tomonga bitta ish tanlang.'};
  if(n===2)return{k:'same',t:'Bu oy jami baho oshmadi',p:'Bitta oy hali kam. Quyidagi bitta qadamni sinab koʻring.'};
  return{k:'down',t:'Bir necha oydan beri baho oshmayapti',p:'Barakat hozirgi koʻrinishida yetarli yordam bermayotgan boʻlishi mumkin. Ishlatmaydigan narsalaringizni Sozlamalarda oʻchiring yoki natijani Claude’ga yuborib, ilovani oʻzgartirishni soʻrang.'}}
export function report(){const a=lives(),f=facts();return['Barakat, hayot oʻlchovi:',...a.map(x=>`${x.d}: ${DOM.map(([k,n])=>`${n} ${x[k]}`).join(', ')}${x.note?` (${x.note})`:''}`),'Barakat’da nimani oʻzgartirsam, baholarim oshadi?'].join('\n')}
