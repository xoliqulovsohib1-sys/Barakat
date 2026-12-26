import {S,list,put,del,patch,setting,cached,putMany} from './store.js';
import {today,addD,addM,D,iso,dow,weekStart,monthStart,monthEnd,diffD,sum,group,uid,norm,fmtMin,num,money,short} from './util.js';
import {advance,parseTask} from './parse.js';
import {onIncome} from './sci.js';
// ---------- vazifalar ----------
export const open=()=>cached('open',()=>list('tasks').filter(t=>!t.done&&!t.trash));
const PR=t=>t.pri||4;
export const byPlan=(a,b)=>(a.time||'99')<(b.time||'99')?-1:(a.time||'99')>(b.time||'99')?1:PR(a)-PR(b)||(a.order||0)-(b.order||0);
export const overdue=()=>cached('over',()=>open().filter(t=>t.due&&t.due<today()).sort((a,b)=>a.due<b.due?-1:a.due>b.due?1:PR(a)-PR(b)));
export const dueOn=d=>cached('due'+d,()=>open().filter(t=>t.due===d).sort(byPlan));
export const inbox=()=>cached('inbox',()=>open().filter(t=>!t.projectId).sort((a,b)=>(a.order||0)-(b.order||0)));
export const doneOn=d=>cached('done'+d,()=>{const r=[];for(const t of list('tasks')){if(t.trash)continue;if(t.done===d)r.push(t);else if(t.log&&t.log.includes(d))r.push({...t,ghost:true})}return r});
export const project=id=>S.projects.get(id);
export const labelByName=n=>list('labels').find(l=>norm(l.name)===norm(n));
export const labelColor=n=>{const l=labelByName(n);return l?l.color:'grafit'};
export function ensureLabels(ns){ns.forEach(n=>{if(!labelByName(n))put('labels',{id:uid(),name:n,color:['gunafsha','firuza','olov','yashil','osmon','pushti','zar'][S.labels.size%7],order:S.labels.size+1})})}
export function addTask(text,extra={},ignore=[]){
  const p=parseTask(text,ignore);let pid=p.projectId||extra.projectId||null;
  if(p.newProject){const n=put('projects',{id:uid(),name:p.newProject,color:['gunafsha','firuza','olov','yashil','osmon','pushti'][S.projects.size%6],order:S.projects.size+1,sections:[]});pid=n.id}
  ensureLabels(p.labels);
  const x={...extra};delete x.projectId;
  const lab=[...new Set([...(extra.labels||[]),...p.labels])];
  return put('tasks',{id:uid(),title:p.title||text.trim(),note:'',subs:[],created:Date.now(),order:Date.now(),...x,projectId:pid,sectionId:p.sectionId||extra.sectionId||null,labels:lab,pri:p.pri!==4?p.pri:extra.pri||4,due:p.due||extra.due||null,time:p.time||extra.time||null,rec:p.rec||extra.rec||null,est:p.est||extra.est||null,rem:p.rem||extra.rem||null});
}
const TP={1:20,2:12,3:8,4:5};
export function complete(id){
  const t=S.tasks.get(id);if(!t)return null;const d=today(),prev={...t};let ref;
  if(t.rec){ref=`t:${id}:${d}:${(t.log||[]).length}`;put('tasks',{...t,due:advance(t.rec,t.due||d),log:[...(t.log||[]),d],top:null,resume:'',subs:(t.subs||[]).map(s=>({...s,done:false}))})}
  else{ref='t:'+id;put('tasks',{...t,done:d,doneAt:Date.now()})}
  earn('task',TP[PR(t)],t.title,ref);checkTop();
  const dy=S.days.get(d),mn=dy&&dy.main===id&&!dy.won;if(mn){put('days',{...dy,won:Date.now()});earn('main',30,'Bosh ish bajarildi',d)}
  return()=>{put('tasks',prev);del('ledger','task|'+ref);checkTop();if(mn)unwin(d)};
}
const unwin=d=>{const y=S.days.get(d);if(y)put('days',{...y,won:null});del('ledger','main|'+d)};
export function reopen(id){const t=S.tasks.get(id),y=S.days.get(today());if(y&&y.main===id&&y.won)unwin(today());put('tasks',{...t,done:null,doneAt:null});del('ledger','task|t:'+id);checkTop()}
export const top3=()=>cached('top3',()=>list('tasks').filter(t=>t.top===today()&&!t.trash));
function checkTop(){const a=top3(),k='top|'+today();if(a.length>=1&&a.every(t=>t.done)){if(!S.ledger.has(k))earn('top',10*a.length,'Kunning asosiy ishlari',today())}else if(S.ledger.has(k))del('ledger',k)}
export function trash(id){const t=S.tasks.get(id);put('tasks',{...t,trash:Date.now()});return()=>put('tasks',t)}
export function purge(){const lim=Date.now()-30*864e5;list('tasks').forEach(t=>{if(t.trash&&t.trash<lim)del('tasks',t.id)})}
export function recStreak(t){const L=[...new Set(t.log||[])].sort().reverse();if(!L.length||!t.rec)return 0;const gap=t.rec.f==='d'?t.rec.n||1:t.rec.f==='w'?(t.rec.days&&t.rec.days.length>1?4:7*(t.rec.n||1)):t.rec.f==='y'?367:32*(t.rec.n||1);let n=1;if(diffD(today(),L[0])>gap)return 0;for(let i=1;i<L.length;i++){if(diffD(L[i-1],L[i])<=gap)n++;else break}return n}
// ---------- fokus ----------
export const sessions=()=>cached('sess',()=>list('sessions').sort((a,b)=>b.start-a.start));
export const sessBetween=(a,b)=>sessions().filter(s=>s.day>=a&&s.day<=b);
export const minOn=d=>sum(sessBetween(d,d),s=>s.min);
export function saveSession(x){const s=put('sessions',{id:uid(),...x});if(s.min>=1){earn('focus',Math.round(s.min*(s.clean?1.2:1)),s.title||'Fokus seansi',s.id)}return s}
export function delSession(id){del('sessions',id);del('ledger','focus|'+id)}
export function taskPoms(id){return cached('tp'+id,()=>{const a=list('sessions').filter(s=>s.taskId===id);return{n:a.length,min:sum(a,s=>s.min)}})}
export function focusStats(a,b){
  const r=sessBetween(a,b),min=sum(r,s=>s.min),days=new Set(r.map(s=>s.day)).size,span=Math.max(1,diffD(b<today()?b:today(),a)+1);
  const g=(f)=>[...group(r,f)].map(([k,v])=>({k,n:v.length,min:sum(v,s=>s.min)})).sort((x,y)=>y.min-x.min);
  const hrs=Array(24).fill(0);r.forEach(s=>{let t=s.start,left=s.min;while(left>0){const d=new Date(t),m=Math.min(left,60-d.getMinutes());hrs[d.getHours()]+=m;left-=m;t+=m*6e4}});
  const byDay=group(r,s=>s.day);let best=null;byDay.forEach((v,k)=>{const m=sum(v,s=>s.min);if(!best||m>best.min)best={day:k,min:m,n:v.length}});
  return{list:r,n:r.length,min,days,avg:min/span,avgActive:days?min/days:0,clean:r.length?r.filter(s=>s.clean).length/r.length:0,leaves:sum(r,s=>s.leaves||0),tasks:g(s=>s.taskId||'§'+(s.title||'')),projects:g(s=>s.projectId||''),labels:[...r.reduce((m,s)=>{(s.labels||[]).forEach(l=>{const o=m.get(l)||{k:l,n:0,min:0};o.n++;o.min+=s.min;m.set(l,o)});return m},new Map()).values()].sort((x,y)=>y.min-x.min),hrs,best};
}
// ---------- pul ----------
export const rate=c=>c==='UZS'?1:c==='USD'?+S.set.usd||0:+(S.set.rates||{})[c]||0;
export const uzs=(n,c)=>n*rate(c||'UZS');
export const txs=()=>cached('txs',()=>list('txs').sort((a,b)=>b.date===a.date?(b.ts||0)-(a.ts||0):b.date<a.date?-1:1));
export const txBetween=(a,b)=>txs().filter(t=>t.date>=a&&t.date<=b);
const EFF={in:1,out:-1,lend:-1,borrow:1,repayIn:1,repayOut:-1,transfer:-1,fix:1};
export const balances=()=>cached('bal',()=>{const m=new Map(list('accounts').map(a=>[a.id,+a.start||0]));for(const t of list('txs')){if(m.has(t.acc))m.set(t.acc,m.get(t.acc)+EFF[t.kind]*t.amount);if(t.kind==='transfer'&&m.has(t.toAcc))m.set(t.toAcc,m.get(t.toAcc)+(t.toAmount||t.amount))}return m});
export const accounts=()=>cached('accs',()=>list('accounts').filter(a=>!a.hidden).sort((a,b)=>(a.order||0)-(b.order||0)));
export const totalUZS=()=>sum(accounts(),a=>uzs(balances().get(a.id)||0,a.cur));
export const needRate=()=>!rate('USD')&&(accounts().some(a=>a.cur==='USD')||list('txs').some(t=>t.cur==='USD'));
export function moneyStats(a,b,f){
  let r=txBetween(a,b);if(f)r=r.filter(f);const st=t=>{const c=S.cats.get(t.cat);return!c||c.stat!==false};
  const inn=r.filter(t=>t.kind==='in'&&st(t)),out=r.filter(t=>t.kind==='out'&&st(t));
  const g=x=>[...group(x,t=>t.cat||'boshqa')].map(([k,v])=>({k,n:v.length,sum:sum(v,t=>uzs(t.amount,t.cur))})).sort((p,q)=>q.sum-p.sum);
  const I=sum(inn,t=>uzs(t.amount,t.cur)),O=sum(out,t=>uzs(t.amount,t.cur));
  return{list:r,in:I,out:O,net:I-O,inCats:g(inn),outCats:g(out),inn,outl:out};
}
export function defAcc(cur){const a=accounts();const l=S.accounts.get(S.set.lastAcc);if(l&&!l.hidden&&l.cur===cur)return l.id;const m=a.find(x=>x.cur===cur);if(m)return m.id;const n=put('accounts',{id:uid(),name:cur==='USD'?'Dollar':cur,icon:'💵',cur,start:0,order:S.accounts.size+1});return n.id}
export function saveTx(x){
  let t={id:uid(),ts:Date.now(),labels:[],...x};delete t.raw;delete t.guess;delete t.account;delete t.person;delete t.due;
  const acc=x.acc&&S.accounts.get(x.acc);if(!acc)t.acc=(x.account&&S.accounts.has(x.account)&&S.accounts.get(x.account).cur===x.cur)?x.account:defAcc(x.cur);
  if(t.kind==='transfer'&&!t.toAcc){const o=accounts().find(a=>a.id!==t.acc&&a.cur===t.cur);t.toAcc=o?o.id:null}
  if(t.kind==='lend'||t.kind==='borrow'){const d=put('debts',{id:uid(),dir:t.kind,person:x.person||x.note||'Nomaʼlum',amount:t.amount,cur:t.cur,date:t.date,due:x.due||null,pays:[],note:''});t.debtId=d.id;t.note=d.person}
  if((t.kind==='repayIn'||t.kind==='repayOut')&&!t.debtId){const dir=t.kind==='repayIn'?'lend':'borrow';const d=list('debts').find(d=>d.dir===dir&&debtLeft(d)>0&&norm(d.person).startsWith(norm(x.person||'§').slice(0,5)));if(d){t.debtId=d.id;t.note=d.person}else t.kind=t.kind==='repayIn'?'in':'out'}
  ensureLabels(t.labels||[]);put('txs',t);if(t.acc!==S.set.lastAcc)setting({lastAcc:t.acc});
  const k='log|'+today();if(!S.ledger.has(k))earn('log',5,'Pul hisobi yuritildi',today());
  if(t.kind==='in'&&Math.abs(diffD(today(),t.date))<=3)onIncome(t);
  return t;
}
export function delTx(id){const t=S.txs.get(id);if(!t)return()=>{};const d=t.debtId&&S.debts.get(t.debtId);del('txs',id);const sf=S.planned.get('sf|'+id);if(sf&&!sf.done)del('planned',sf.id);if(d&&(t.kind==='lend'||t.kind==='borrow'))del('debts',d.id);return()=>{put('txs',t);if(sf&&!sf.done)put('planned',sf);if(d)put('debts',d)}}
export const debtPaid=d=>sum(list('txs').filter(t=>t.debtId===d.id&&(t.kind==='repayIn'||t.kind==='repayOut')),t=>t.amount);
export const debtLeft=d=>Math.max(0,d.amount-debtPaid(d));
export const debtsOpen=()=>cached('debts',()=>list('debts').map(d=>({...d,left:debtLeft(d)})).filter(d=>d.left>0&&!d.closed).sort((a,b)=>(a.due||'9')<(b.due||'9')?-1:1));
export function learn(note,cid){const w=norm(note).split(/\s+/).filter(x=>x.length>3)[0];if(w)setting({learn:{...(S.set.learn||{}),[w]:cid}})}
export function limitState(){const a=monthStart(today()),b=monthEnd(today()),st=moneyStats(a,b);return list('limits').map(l=>{const c=st.outCats.find(x=>x.k===l.id);const all=l.id==='all';const used=all?st.out:c?c.sum:0;return{...l,used,p:l.amount?used/l.amount:0}}).sort((x,y)=>y.p-x.p)}
export const plannedOpen=()=>cached('plan',()=>list('planned').filter(p=>!p.done).sort((a,b)=>a.due<b.due?-1:1));
export function payPlanned(p){const t=saveTx({kind:p.kind,amount:p.amount,cur:p.cur,cat:p.cat,note:p.name,date:today(),...(p.acc?{acc:p.acc}:{}),...(p.toAcc?{toAcc:p.toAcc}:{})});if(p.rec)put('planned',{...p,due:advance(p.rec,p.due)});else put('planned',{...p,done:today()});return()=>{del('txs',t.id);put('planned',p)}}
// ---------- davrlar ----------
export function period(k,off=0){const t=today();
  if(k==='day'){const d=addD(t,off);return[d,d]}
  if(k==='week'){const a=addD(weekStart(t),7*off);return[a,addD(a,6)]}
  if(k==='month'){const a=addM(monthStart(t),off);return[a,monthEnd(a)]}
  if(k==='quarter'){const m=+t.slice(5,7)-1,q=Math.floor(m/3)*3;const a=addM(`${t.slice(0,4)}-${String(q+1).padStart(2,'0')}-01`,3*off);return[a,monthEnd(addM(a,2))]}
  if(k==='year'){const y=+t.slice(0,4)+off;return[`${y}-01-01`,`${y}-12-31`]}
  const all=[...list('txs').map(x=>x.date),...list('sessions').map(x=>x.day)].sort();return[all[0]||t,t]}
// ---------- ball, daraja ----------
export function earn(kind,n,note,ref){const id=kind+'|'+(ref||uid());if(S.ledger.has(id))return;put('ledger',{id,kind,n,note,ts:Date.now(),day:today()})}
export const xp=()=>cached('xp',()=>sum(list('ledger').filter(l=>l.n>0),l=>l.n));
export const balance=()=>cached('ball',()=>sum(list('ledger'),l=>l.n));
export const LEVELS=[['Urugʻ',0],['Nihol',300],['Ildiz',800],['Novda',1600],['Daraxt',3000],['Gul',5000],['Meva',8000],['Bogʻ',12000],['Bogʻbon',18000],['Hosil',26000],['Saxovat',36000],['Barakat',50000]];
export function level(x=xp()){let i=0;while(i+1<LEVELS.length&&x>=LEVELS[i+1][1])i++;const nx=LEVELS[i+1];return{i:i+1,name:LEVELS[i][0],from:LEVELS[i][1],to:nx?nx[1]:null,next:nx?nx[0]:null,p:nx?(x-LEVELS[i][1])/(nx[1]-LEVELS[i][1]):1}}
export const light=d=>!!(S.days.get(d)||{}).light;
export const active=d=>cached('act'+d,()=>sessBetween(d,d).length>0||doneOn(d).length>=(light(d)?1:3));
export const kept=d=>active(d)||light(d); // yengil kun seriyani uzmaydi, lekin kun ham qoʻshmaydi
export function streak(){return cached('streak',()=>{let d=today(),n=0,used={},shield=[];if(!active(d))d=addD(d,-1);for(let i=0;i<3650;i++){if(active(d))n++;else if(light(d)){d=addD(d,-1);continue}else{const m=d.slice(0,7);if((used[m]||0)<2&&n>0&&(kept(addD(d,-1))||kept(addD(d,-2)))){used[m]=(used[m]||0)+1;shield.push(d)}else break}d=addD(d,-1)}const m=today().slice(0,7);return{n,shield,left:2-(used[m]||0)}})}
export function weekAvg(){return cached('wavg',()=>{const w=weekStart(today());let ws=[];for(let i=1;i<=4;i++){const a=addD(w,-7*i),b=addD(a,6);const f=sum(sessBetween(a,b),s=>s.min);let t=0;for(let j=0;j<7;j++)t+=doneOn(addD(a,j)).length;if(f||t)ws.push({f,t})}return ws.length?{f:sum(ws,x=>x.f)/ws.length,t:sum(ws,x=>x.t)/ws.length,n:ws.length}:null})}
export function missions(){const w=weekStart(today()),b=addD(w,6),av=weekAvg();const r5=x=>Math.max(1,Math.round(x/5)*5);
  const f=av?r5(Math.max(100,av.f*1.1)):Math.round(S.set.goalMin*5*.6/10)*10,tk=av?Math.max(5,Math.ceil(av.t*1.1)):15;
  let td=0,lg=0;for(let i=0;i<7;i++){const d=addD(w,i);td+=doneOn(d).length;if(S.ledger.has('log|'+d))lg++}
  const cl=sessBetween(w,b).filter(s=>s.clean).length;
  const a=[{id:'f',name:`${Math.round(f/6)/10} soat fokus`.replace('.',','),v:sum(sessBetween(w,b),s=>s.min),t:f,b:80},{id:'t',name:`${tk} ta vazifa`,v:td,t:tk,b:60},{id:'l',name:'5 kun pul hisobi',v:lg,t:5,b:40},{id:'c',name:'5 ta chalgʻimagan seans',v:cl,t:5,b:60}];
  return a.map(m=>({...m,done:m.v>=m.t,ref:w+m.id,claimed:S.ledger.has('mission|'+w+m.id)}))}
export function goalValue(g,b=today()){
  const a=g.from;if(b<a)return 0;const lf=x=>!g.filter||(g.filter[0]==='@'?(x.labels||[]).includes(g.filter.slice(1)):x.projectId===g.filter);
  if(g.metric==='focus')return sum(sessBetween(a,b).filter(lf),s=>s.min)/60;
  if(g.metric==='pom')return sessBetween(a,b).filter(lf).length;
  if(g.metric==='tasks'){let n=0;for(const t of list('tasks')){if(t.trash||!lf(t))continue;if(t.done&&t.done>=a&&t.done<=b)n++;n+=(t.log||[]).filter(d=>d>=a&&d<=b).length}return n}
  if(g.metric==='save'){const s=moneyStats(a,b);return Math.max(0,s.net)}
  if(g.metric==='income')return moneyStats(a,b,g.filter&&g.filter[0]==='@'?t=>(t.labels||[]).includes(g.filter.slice(1)):null).in;
  if(g.metric==='days'){let n=0,d=a;while(d<=b){if(active(d))n++;d=addD(d,1)}return n}
  const h=(g.hist||[]).filter(x=>x.d<=b);return h.length?h[h.length-1].v:b>=today()?+g.manual||0:0;
}
export const unit=g=>g.metric==='manual'?g.unit||'':METRIC[g.metric].u;
export const METRIC={focus:{n:'Fokus soati',u:'soat'},pom:{n:'Pomodoro soni',u:'pomodoro'},tasks:{n:'Bajarilgan vazifa',u:'vazifa'},save:{n:'Yigʻilgan pul (kirim − chiqim)',u:'soʻm'},income:{n:'Kirim',u:'soʻm'},days:{n:'Faol kunlar',u:'kun'},manual:{n:'Oʻzim yangilayman',u:''}};
export const fmtGoal=(g,v)=>g.metric==='save'||g.metric==='income'?short(v):(num(Math.floor(v*10)/10).replace(/0$/,m=>m)).replace(/,(\d)0$/,',$1');
export function pactState(p){const v=p.metric==='pom'?sessBetween(p.from,p.to).length:p.metric==='focus'?sum(sessBetween(p.from,p.to),s=>s.min)/60:(()=>{let n=0,d=p.from;while(d<=p.to){n+=doneOn(d).length;d=addD(d,1)}return n})();return{v,done:v>=p.target,over:today()>p.to}}
export function records(){return cached('rec',()=>{const bd=group(sessions(),s=>s.day),bw=group(sessions(),s=>weekStart(s.day));let d=null,w=null,l=null;bd.forEach((v,k)=>{const m=sum(v,s=>s.min);if(!d||m>d.v)d={v:m,k}});bw.forEach((v,k)=>{const m=sum(v,s=>s.min);if(!w||m>w.v)w={v:m,k}});sessions().forEach(s=>{if(!l||s.min>l.v)l={v:s.min,k:s.day}});const td=new Map();for(const t of list('tasks')){if(t.done)td.set(t.done,(td.get(t.done)||0)+1);(t.log||[]).forEach(x=>td.set(x,(td.get(x)||0)+1))}let tk=null;td.forEach((v,k)=>{if(!tk||v>tk.v)tk={v,k}});return{day:d,week:w,long:l,tasks:tk}})}
export function csv(rows){return'\ufeff'+rows.map(r=>r.map(c=>`"${String(c??'').replace(/"/g,'""').replace(/^([=+\-@])/,"'$1")}"`).join(',')).join('\n')}
export async function shareFile(name,data,type){const b=new Blob([data],{type});const f=new File([b],name,{type});if(navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f]});return true}catch(e){if(e.name==='AbortError')return false}}const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5e3);return true}

// balansning kunma-kun o'zgarishi: bugungi qoldiqdan orqaga hisoblanadi
export function balanceLine(a,b){const td=today(),e=b<td?b:td;if(e<a)return[];const day=new Map();
  for(const t of list('txs')){if(t.date<a)continue;const d=t.date>td?td:t.date;let v=EFF[t.kind]*uzs(t.amount,t.cur);if(t.kind==='transfer'){const to=S.accounts.get(t.toAcc);v+=to?uzs(t.toAmount||t.amount,to.cur):0}day.set(d,(day.get(d)||0)+v)}
  let v=totalUZS();for(let d=td;d>e;d=addD(d,-1))v-=day.get(d)||0;const o=[];for(let d=e;d>=a;d=addD(d,-1)){o.push({d,v});v-=day.get(d)||0}return o.reverse()}
