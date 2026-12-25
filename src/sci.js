// tadqiqotga tayangan funksiyalar hisobi: bosqich, garov, qaytish, odat kuchi, taxmin, toza varaq, jamgʻarma
import {S,list,put,patch,cached,setting} from './store.js';
import {today,addD,addM,diffD,dow,sum,uid,till,money,monthStart,weekStart} from './util.js';
import * as L from './logic.js';
// ---------- oraliq maqsadlar ----------
const WHOLE=['pom','tasks','days','manual'];
export function split(m,target,from,due,n){const o=[],mag=target>=1e4?10**(Math.floor(Math.log10(target))-1):target>=(WHOLE.includes(m)?1:20)?1:.5;let pv=0;
  for(let i=1;i<n;i++){const v=Math.round(target*i/n/mag)*mag;if(v<=pv||v>=target)continue;pv=v;o.push({id:uid()+i,v,due:due?addD(from,Math.max(1,Math.round(diffD(due,from)*i/n))):'',gift:''})}return o}
export function stepState(g){const v=L.goalValue(g),td=today(),a=[...(g.steps||[])].sort((x,y)=>x.v-y.v).map(s=>({...s,done:v>=s.v,late:v<s.v&&!!s.due&&s.due<td&&!s.miss}));const next=a.find(s=>!s.done)||null,i=next?a.indexOf(next):a.length,pv=i?a[i-1].v:0;
  return{a,next,i,v,pv,p:g.target?v/g.target:0,seg:next?Math.max(0,(v-pv)/(next.v-pv)):1,all:a.length}}
// yoʻl boshida bosqich, 70% dan keyin katta marra koʻrsatiladi
export const useStep=g=>{const s=stepState(g);return s.next&&s.p<.7?s:null};
export const hasStake=g=>+g.fine>0||!!(g.duty||'').trim();
export const stakeText=g=>[+g.fine>0&&`${money(+g.fine)} ehson`,low((g.duty||'').trim())].filter(Boolean).join(', ');
const low=s=>s.replace(/^\p{Lu}(?!\p{Lu})/u,c=>c.toLowerCase());
// muddati oʻtgan bosqich yoki maqsad: foydalanuvchi qaror qiladi
export function overs(){return cached('overs',()=>{const td=today(),o=[];for(const g of list('goals')){if(g.got)continue;const st=stepState(g);const s=st.a.find(x=>x.late);if(s){o.push({k:'step',g,s,v:st.v,to:s.v,due:s.due,moved:s.moved});continue}if(g.due&&g.due<td&&st.v<g.target&&g.miss!==g.due)o.push({k:'goal',g,v:st.v,to:g.target,due:g.due,moved:g.moved})}return o})}
export function settle(x){const g=x.g,td=today(),nm=x.k==='step'?`${g.name}: ${L.fmtGoal(g,x.to)} ${L.unit(g)}`.trim():g.name;let id=null,tk=null;
  if(+g.fine>0){id=uid();put('planned',{id,kind:'out',name:`Vaʼda: ${g.name}`,amount:+g.fine,cur:'UZS',cat:'ehson',due:td,rec:null})}
  if((g.duty||'').trim()){tk=put('tasks',{id:uid(),title:g.duty.trim(),note:`Vaʼda bajarilmadi: ${nm}`,subs:[],created:Date.now(),order:Date.now(),projectId:null,labels:[],pri:2,due:addD(td,1)})}
  if(x.k==='step')patch('goals',g.id,{steps:g.steps.map(s=>s.id===x.s.id?{...s,miss:td}:s)});else patch('goals',g.id,{miss:g.due});return{id,tk}}
export function move(x,d){const g=x.g;if(x.k==='step')patch('goals',g.id,{steps:g.steps.map(s=>s.id===x.s.id?{...s,due:d,moved:true}:s)});else patch('goals',g.id,{due:d,moved:true})}
// yangi yetilgan bosqich
export function newStep(){for(const g of list('goals')){if(g.got||!(g.steps||[]).length)continue;const v=L.goalValue(g),n=g.steps.filter(s=>!s.got&&v>=s.v);if(!n.length)continue;const td=today();patch('goals',g.id,{steps:g.steps.map(s=>n.includes(s)?{...s,got:td}:s)});if(v>=g.target)return null;n.forEach(s=>L.earn('step',50,`Oraliq maqsad: ${g.name}`,g.id+s.id));return{k:'step',id:g.id,s:n.sort((a,b)=>b.v-a.v)[0].id}}return null}
// ogʻir jazodan saqlash: oxirgi 30 kunlik kirimga nisbatan
export function heavy(n){if(!(n>0))return null;const i=L.moneyStats(addD(today(),-30),today()).in;if(i>0)return n>i*.05?`Bu oxirgi 30 kunlik kirimingizning ${Math.round(n/i*100)} foizi. Kamroq qoʻying: jazo eslatsa bas, qiynamasin.`:null;return n>5e5?'Bu ancha katta summa. Yoʻqotsangiz ham qiynalmaydigan miqdor yozing.':null}
export function vow(g){const u=L.unit(g),f=x=>`${L.fmtGoal(g,x)}${u?' '+u:''}`,n=stepState(g).next;return[`Men oʻzimga vaʼda berdim: “${g.name}”${g.due?`, ${till(g.due)}`:''}.`,n&&`Birinchi bosqich: ${f(n.v)}${n.due?`, ${till(n.due)}`:''}.`,hasStake(g)&&`Bajarmasam: ${stakeText(g)}.`,'Vaqti-vaqti bilan soʻrab turing, iltimos.'].filter(Boolean).join(' ').replace('Birinchi bosqich',stepState(g).i?'Navbatdagi bosqich':'Birinchi bosqich')}
// maqsad boshlanishidan oldin qilingan ish: halol “oldindan toʻldirilgan katak”
export function already(m,filter){if(!['focus','pom','tasks','days'].includes(m))return null;const td=today(),from=td.slice(8)<'11'?addM(monthStart(td),-1):monthStart(td),v=L.goalValue({metric:m,filter,from});return v>=1?{from,v}:null}
export function dayPace(m,filter){const td=today(),v=L.goalValue({metric:m,filter,from:addD(td,-27)});return v/28}
// ---------- qaytish ----------
export function gap(){return cached('gap',()=>{const td=today();let d=addD(td,-1),n=0;while(n<60&&!L.active(d)){n++;d=addD(d,-1)}return n<60?n:0})}
export const isBack=()=>gap()>0&&!L.active(today());
export function comeback(){const td=today();if(gap()>0&&L.active(td)&&!S.ledger.has('back|'+td)){L.earn('back',25,'Qaytganingiz uchun',td);return true}return false}
// ---------- odat kuchi ----------
const K=1-Math.pow(.05,1/66); // 66 marta ketma-ket bajarilsa 95%
export const isHabit=t=>!!t.rec&&!t.done&&!t.trash&&(t.rec.f==='d'||t.rec.f==='w');
export function habit(t){return cached('hb'+t.id,()=>{const td=today(),lg=[...new Set(t.log||[])].sort(),r=t.rec,on=d=>r.f==='d'?true:!r.days||!r.days.length||r.days.includes(dow(d));const s0=lg[0]||td;const occ=[];let d=s0;
  if(r.f==='d'){const n=r.n||1;for(;d<=td&&occ.length<2000;d=addD(d,n))occ.push(d)}else{const n=r.n||1,w0=weekStart(s0);for(;d<=td&&occ.length<2000;d=addD(d,1))if(on(d)&&(n===1||Math.floor(diffD(d,w0)/7)%n===0||d===s0))occ.push(d);if(!r.days||!r.days.length){occ.length=0;for(d=s0;d<=td;d=addD(d,7*n))occ.push(d)}if(occ[0]!==s0&&lg.length)occ.unshift(s0)}
  let s=0,ok=0,run=0;const days=[];occ.forEach((a,i)=>{const b=occ[i+1]||'9999',y=lg.some(x=>x>=a&&x<b);if(!y&&(b==='9999'))return;s+=((y?1:0)-s)*K;if(y){ok++;run++}else run=0;days.push({d:a,y})});
  return{s,ok,of:days.length,run,last:days.slice(-14)}})}
export const habits=()=>cached('habs',()=>L.open().filter(isHabit).map(t=>({t,...habit(t)})).sort((a,b)=>b.s-a.s));
// ---------- vaqtni toʻgʻri taxmin ----------
export function estFix(){return cached('efix',()=>{const r=[];for(const t of list('tasks')){if(!t.done||t.trash||!t.est)continue;const p=L.taskPoms(t.id);if(p.min>4)r.push(p.min/S.set.focus/t.est)}if(r.length<4)return null;r.sort((a,b)=>a-b);const k=r[Math.floor(r.length/2)];return{k:Math.min(4,k),n:r.length}})}
export const better=e=>{const f=estFix();if(!f||!e)return null;const n=Math.max(1,Math.round(e*f.k));return n!==e&&(f.k>=1.25||f.k<=.75)?{n,k:f.k,c:f.n}:null};
export function load(){return cached('load',()=>{const td=today(),a=L.dueOn(td).concat(L.top3().filter(t=>!t.done&&t.due!==td)),es=a.filter(t=>t.est),plan=sum(es,t=>Math.max(0,t.est-L.taskPoms(t.id).n)*S.set.focus),ds=[];for(let i=1;i<=28&&ds.length<14;i++){const m=L.minOn(addD(td,-i));if(m>0)ds.push(m)}const usual=ds.length>=5?sum(ds,x=>x)/ds.length:0;return{plan,usual,n:a.length,est:es.length,over:usual>0&&plan>usual*1.4&&plan-usual>45}})}
// ---------- toza varaq ----------
export function fresh(){const td=today(),d=S.days.get(td)||{};if(d.fresh||!(L.xp()>0||list('tasks').length>3))return null;if(td.slice(5)==='01-01')return'yil';if(td.slice(8)==='01')return'oy';if(dow(td)===1)return'hafta';return null}
export const FT={yil:['Yangi yil','oʻtgan yil'],oy:['Yangi oy','oʻtgan oy'],hafta:['Yangi hafta','oʻtgan hafta']};
export function clearOld(){const a=L.overdue().filter(t=>!t.rec),o=a.map(t=>({...t}));a.forEach(t=>patch('tasks',t.id,{due:null,time:null}));return{n:a.length,undo:()=>o.forEach(t=>put('tasks',t))}}
// ---------- avval oʻzingizga ----------
export const saveAcc=()=>{const s=S.set.sf;return s&&s.pct>0&&S.accounts.get(s.acc)&&!S.accounts.get(s.acc).hidden?S.accounts.get(s.acc):null};
export function pctNow(){const s=S.set.sf;if(!s)return 0;if(!s.up||!s.at)return s.pct;const a=s.at.split('-'),b=today().split('-');return Math.min(50,s.pct+Math.max(0,(b[0]-a[0])*12+(b[1]-a[1])))}
export function onIncome(t){const a=saveAcc();if(!a||t.kind!=='in'||t.acc===a.id||t.cur!==a.cur)return;const c=S.cats.get(t.cat);if(c&&c.stat===false)return;const r=t.cur==='UZS'?1e3:1,n=Math.round(t.amount*pctNow()/100/r)*r;if(n<=0)return;put('planned',{id:'sf|'+t.id,kind:'transfer',name:'Avval oʻzingizga',amount:n,cur:t.cur,cat:null,acc:t.acc,toAcc:a.id,due:today(),rec:null,sf:1})}
export const saveDue=()=>L.plannedOpen().filter(p=>p.sf);
