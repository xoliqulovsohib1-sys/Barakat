// ruhlantiruvchi hisoblar: bosh ish, bosh maqsad, jami natija, marralar, kun gapi
import {S,list,put,patch,cached,setting} from './store.js';
import {today,addD,diffD,dow,sum,num,fmtMin,fmtH,fmtDay,short,weekStart} from './util.js';
import * as L from './logic.js';
import * as C from './sci.js';
// ---------- bosh ish ----------
export const doneToday=t=>!!t&&(t.done===today()||(t.log||[]).includes(today()));
export function mainTask(){const d=S.days.get(today());const t=d&&d.main&&S.tasks.get(d.main);return t&&!t.trash?t:null}
export const isWon=()=>{const d=S.days.get(today());return!!(d&&d.won)};
export function setMain(id,day=today()){const t=S.tasks.get(id);put('days',{...(S.days.get(day)||{id:day}),main:id,won:null,seen:0});if(!t)return;const p={};if(day===today()){p.top=day;if(!t.due||t.due<day)p.due=day}else if(!t.due||t.due<day)p.due=day;if(Object.keys(p).length)patch('tasks',id,p)}
export const serves=(g,t)=>!!g&&['focus','pom','tasks'].includes(g.metric)&&!!g.filter&&(g.filter[0]==='@'?(t.labels||[]).includes(g.filter.slice(1)):t.projectId===g.filter);
export function candidates(){return cached('cand',()=>{const td=today(),g=mainGoal(),now=[...L.top3().filter(t=>!t.done),...L.dueOn(td),...L.overdue()],far=L.open().filter(t=>!t.due&&(t.pri===1||serves(g,t)));
  const seen=new Set(),o=[];for(const t of[...now,...far]){if(seen.has(t.id))continue;seen.add(t.id);const pr=t.pri||4,old=t.due&&t.due<td?diffD(td,t.due):0;let n=[0,40,24,10,0][pr],w=[];
    if(t.top===td){n+=30}if(serves(g,t)){n+=26;w.push('bosh maqsadingizga xizmat qiladi')}if(pr===1)w.push('juda muhim deb belgilangan');if(old>1){n+=Math.min(9,old/2);w.push(`${old} kundan beri kutyapti`)}else if(t.due===td){n+=12;w.push(t.time?`bugun soat ${t.time} gacha`:'muddati bugun')}if(t.rec)n-=14;
    o.push({t,n,why:w.slice(0,2).join(', ')})}
  return o.sort((a,b)=>b.n-a.n)})}
// ---------- bosh maqsad ----------
export const goalsOn=()=>list('goals').filter(g=>!g.got).sort((a,b)=>(b.pin?1:0)-(a.pin?1:0)||a.created-b.created);
export const mainGoal=()=>goalsOn()[0]||null;
export function pinGoal(id){list('goals').forEach(g=>{if(g.id===id?!g.pin:g.pin)patch('goals',g.id,{pin:g.id===id})})}
export function goalInfo(g){const td=today(),v=L.goalValue(g),y=L.goalValue(g,addD(td,-1)),T0=g.target||1,sp=C.useStep(g),bs=sp&&sp.next.due&&!sp.next.miss,T=bs?sp.next.v:T0,due=bs?sp.next.due:g.due,left=Math.max(0,T0-v),B=bs?`${sp.i+1}-bosqichga `:'',u=L.unit(g),f=x=>`${L.fmtGoal(g,x)}${u?' '+u:''}`;
  const back=Math.min(14,Math.max(1,diffD(td,g.from)+1)),was=L.goalValue(g,addD(td,-back)),pace=(v-was)/back,dn=v-y;let say='',eta=null;
  if(v>=T0)say='Marraga yetdingiz. Mukofotingizni oling.';
  else if(due){const k=diffD(due,td);if(k<0)say=`${bs?`${sp.i+1}-bosqich muddati`:'Muddat'} ${-k} kun oldin tugadi.`;else{const q=Math.max(0,T-y)/(k+1),r=q-dn;say=r<=q*.02?`Bugungi ulush bajarildi. ${k?`${B||''}${k} kun qoldi`:'Bugun oxirgi kun'}.`:`Bugun yana ${f(L.METRIC[g.metric].u==='soat'?Math.ceil(r*10)/10:g.metric==='save'||g.metric==='income'?Math.ceil(r/1e3)*1e3:Math.ceil(r))} kerak. ${k?`${B||''}${k} kun qoldi`:'Oxirgi kun'}.`}}
  else if(pace>0){const k=Math.ceil(left/pace);if(k<1500){eta=addD(td,k);say=`Shu tezlikda ${fmtDay(eta,{full:1,long:1})} kuni yetasiz.`}}
  else say=v>0?'Oxirgi kunlarda siljish yoʻq. Bugun bir qadam qoʻying.':'Birinchi qadamni bugun qoʻying.';
  return{v,p:v/T0,sp,today:Math.max(0,dn),left,pace,eta,say,f}}
// ---------- jami ----------
export function days_(){ // har bir oʻlchov boʻyicha sanalar
  return cached('hist',()=>{const ss=[...L.sessions()].sort((a,b)=>a.start-b.start),tk=[];for(const t of list('tasks')){if(t.trash)continue;if(t.done)tk.push(t.done);(t.log||[]).forEach(d=>tk.push(d))}tk.sort();
    const act=[...new Set([...ss.map(s=>s.day),...tk])].sort().filter(d=>L.active(d)),st=[];let run=0,prev=null,best=0;let us={};for(const d of act){run=joined(prev,d,us)?run+1:(us={},1);if(run>best){best=run;st.push(d)}prev=d}
    const hr=[];let m=0;for(const s of ss){m+=s.min;while(hr.length<Math.floor(m/60))hr.push(s.day)}
    return{pom:ss.map(s=>s.day),hour:hr,task:tk,day:act,streak:st,clean:ss.filter(s=>s.clean).map(s=>s.day),log:[...new Set(list('txs').filter(t=>t.kind!=='fix').map(t=>t.date))].sort(),goal:list('goals').filter(g=>g.got).map(g=>g.got).sort(),main:list('days').filter(d=>d.won).map(d=>d.id).sort(),min:m}})}
export const MARKS={pom:['Pomodoro','pomodoro','timer',[1,10,25,50,100,250,500,1000,2500]],hour:['Chuqur ish','soat chuqur ish','clock',[5,10,25,50,100,250,500,1000,2500]],task:['Bajarilgan vazifa','ta vazifa','check',[1,10,50,100,250,500,1000,2500,5000]],main:['Bosh ish','kun bosh ish bajarildi','star',[1,7,21,50,100,200,365]],streak:['Ketma-ket kun','kun ketma-ket','flame',[3,7,14,21,30,60,100,200,365]],day:['Faol kun','faol kun','today',[7,30,60,100,200,365,730]],clean:['Chalgʻimagan seans','chalgʻimagan seans','shield',[5,25,50,100,250,500,1000]],log:['Pul hisobi','kun pul hisobi','wallet',[7,30,60,100,200,365,730]],goal:['Erishilgan maqsad','ta maqsad','target',[1,3,5,10,25,50]]};
export function marks(){return cached('marks',()=>{const h=days_(),got=[],next=[];for(const k in MARKS){const[n,u,ic,st]=MARKS[k],a=h[k];let pv=0;for(const s of st){if(a.length>=s)got.push({id:k+s,k,n,u,ic,s,d:a[s-1]});else{const v=k==='hour'?h.min/60:a.length;next.push({id:k+s,k,n,u,ic,s,v,left:s-v,p:v/s,seg:(v-pv)/(s-pv)});break}pv=s}}
  return{got:got.sort((a,b)=>b.d<a.d?-1:b.d>a.d?1:b.s-a.s),next:next.sort((a,b)=>b.p-a.p)}})}
export function totals(){return cached('tot',()=>{const h=days_(),td=today(),c=a=>{let n=0;for(let i=a.length-1;i>=0&&a[i]===td;i--)n++;return n},ld=list('ledger');
  const f=[...L.sessions().map(s=>s.day),...h.task].sort()[0];
  return{min:h.min,pom:h.pom.length,task:h.task.length,day:h.day.length,best:Math.max(h.streak.length,L.streak().n),streak:L.streak().n,clean:h.clean.length,log:h.log.length,goal:h.goal.length,main:h.main.length,gift:ld.filter(l=>l.kind==='buy').length+list('goals').filter(g=>g.got&&g.reward).length,xp:L.xp(),note:list('days').filter(d=>d.note).length,from:f||null,
    t:{min:L.minOn(td),pom:c(h.pom),task:c(h.task)}}})}
// oyiga 2 kun himoya: seriya hisobi bilan bir xil qoida
function joined(p,d,us){if(!p)return false;const g=diffD(d,p)-1;if(g===0)return true;if(g>60)return false;let k=0;for(let i=1;i<=g;i++){const x=addD(p,i);if(L.light(x))continue;if(++k>2)return false;const m=x.slice(0,7);us[m]=(us[m]||0)+1;if(us[m]>2)return false}return true}
export function hoursLine(n=90){const td=today(),a=addD(td,-n+1),ss=L.sessions();let v=sum(ss.filter(s=>s.day<a),s=>s.min)/60;const m=new Map();ss.forEach(s=>{if(s.day>=a)m.set(s.day,(m.get(s.day)||0)+s.min/60)});const o=[];for(let d=a;d<=td;d=addD(d,1)){v+=m.get(d)||0;o.push({d,v})}const i=o.findIndex(x=>x.v>0);return i<0?[]:o.slice(Math.max(0,i-1))}
// ---------- kun gapi ----------
const DN=['dushanba','seshanba','chorshanba','payshanba','juma','shanba','yakshanba'];
export function say(){const td=today(),n=new Date(),hr=n.getHours(),mn=L.minOn(td),gm=S.set.goalMin,st=L.streak(),ss=L.sessions();if(!ss.length&&!totals().task)return null;
  if(C.isBack())return['flame',C.gap()>3?'Qaytganingiz yaxshi boʻldi. Bugungi birinchi seans yoki 3 ta vazifa uchun +25 ball.':'Kecha boʻlmadi, hech gap yoʻq. Bugun qaytsangiz +25 ball.'];
  if(mn>=480)return['moon',`Bugun ${fmtH(mn)} fokus. Shu yetadi: bundan keyingi soat kam natija beradi.`];
  if(hr>=23||hr<4)return['moon','Kech boʻldi. Qolganini ertaga yozib qoʻying: uyqusiz ertangi diqqat ham ketadi.'];
  if(hr>=16&&st.n>=3&&!L.active(td))return['flame',`${st.n} kunlik seriyangiz bor. Bugun bitta seans uni saqlab qoladi.`];
  const r=L.records().day;if(mn>0&&r&&r.k!==td&&r.v>mn&&r.v-mn<=30)return['star',`Yana ${fmtMin(r.v-mn+1)}: kunlik rekordingiz yangilanadi.`];
  if(mn>=gm)return['check','Kunlik marra bajarildi. Bundan keyingisi foyda.'];
  if(mn>0&&gm-mn<=30)return['target',`Kunlik marragacha ${fmtMin(gm-mn)} qoldi.`];
  const m=marks().next.find(x=>x.k!=='goal'&&x.k!=='day'&&x.v>0&&(x.p>=.93||x.left<=1)&&x.s>1);if(m)return[m.ic,m.k==='hour'?`Yana ${fmtMin(m.left*60)}: jami ${num(m.s)} soat boʻladi.`:`Yana ${num(m.left)} ta: ${num(m.s)} ${m.u}.`];
  const wk=addD(td,-7),lim=n.getHours()*60+n.getMinutes(),pr=sum(ss.filter(s=>s.day===wk),s=>{const d=new Date(s.start);return d.getHours()*60+d.getMinutes()<=lim?s.min:0});if(mn-pr>=15&&pr>0)return['chart',`Oʻtgan ${DN[dow(td)-1]} shu paytidan ${fmtMin(mn-pr)} oldindasiz.`];
  const f=cached('bh',()=>L.focusStats(addD(td,-30),td));if(f.n>=10&&mn<gm){let b=0;for(let i=0;i<23;i++)if(f.hrs[i]+f.hrs[i+1]>f.hrs[b]+f.hrs[b+1])b=i;if(hr===b||hr===b+1)return['clock',`Siz eng koʻp soat ${b} dan ${b+2} gacha ishlaysiz. Hozir ayni payti.`]}
  const nt=list('days').filter(d=>d.note&&d.note.trim().length>8&&diffD(td,d.id)>=6);if(nt.length){const x=nt[diffD(td,'2026-01-01')%nt.length],q=x.note.trim().split('\n')[0];return['note',`${fmtDay(x.id,{full:1,long:1})} kuni yozgansiz: “${q.length>90?q.slice(0,88)+'…':q}”`]}
  return h_()}
const h_=()=>{const td=today(),w=weekStart(td),k=diffD(td,w),a=sum(L.sessBetween(w,td),s=>s.min),b=sum(L.sessBetween(addD(w,-7),addD(w,k-7)),s=>s.min);if(a<10&&b<10)return null;if(a>=b)return['chart',b>=10?`Bu hafta ${fmtH(a)} fokus. Oʻtgan hafta shu kungacha ${fmtH(b)} edi.`:`Bu hafta ${fmtH(a)} chuqur ishladingiz.`];return['chart',`Yana ${fmtH(b-a+1)} fokus bilan oʻtgan haftadan oʻzasiz.`]};
// ---------- yangi gʻalabalar ----------
export function news(){const s=S.set.marks,g=marks().got.map(x=>x.id);
  if(!Array.isArray(s)){setting({marks:g});return null}
  const nw=marks().got.filter(x=>!s.includes(x.id));
  if(nw.length){setting({marks:[...new Set([...s,...g])]});if(nw.length<=3)return{k:'mark',m:nw.sort((a,b)=>b.s-a.s)[0]}}
  const ns=C.newStep();if(ns)return ns;
  const go=goalsOn().find(x=>x.target&&!x.hit&&L.goalValue(x)>=x.target);if(go){patch('goals',go.id,{hit:today()});return{k:'goal',id:go.id}}
  return null}
