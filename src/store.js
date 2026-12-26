import {useState,useEffect} from 'preact/hooks';
import {uid,today,addD} from './util.js';
const NAMES=['tasks','projects','labels','sessions','txs','accounts','cats','debts','limits','planned','goals','rewards','pacts','ledger','days','chat'];
export const S={ready:false,set:{},mem:false};
NAMES.forEach(n=>S[n]=new Map());
let db=null,subs=new Set(),tick=0,queued=false;
export let ver={n:0};
export function bump(){ver.n++;if(queued)return;queued=true;queueMicrotask(()=>{queued=false;tick++;subs.forEach(f=>f(tick))})}
export function useStore(){const[,f]=useState(0);useEffect(()=>{subs.add(f);return()=>subs.delete(f)},[])}
const memo=new Map();
export function cached(key,fn){const m=memo.get(key);if(m&&m.v===ver.n&&m.d===today())return m.r;const r=fn();memo.set(key,{v:ver.n,d:today(),r});return r}
function open(){return new Promise((ok,no)=>{const r=indexedDB.open('barakat',1);r.onupgradeneeded=()=>{NAMES.concat('set').forEach(n=>{if(!r.result.objectStoreNames.contains(n))r.result.createObjectStore(n,{keyPath:'id'})})};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);r.onblocked=()=>no(new Error('blocked'))})}
const all=n=>new Promise((ok,no)=>{const q=db.transaction(n).objectStore(n).getAll();q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)});
export const listeners={error:null};
function write(n,recs,del){
  if(!db)return;
  try{const t=db.transaction(n,'readwrite'),o=t.objectStore(n);recs.forEach(r=>del?o.delete(r):o.put(r));t.onerror=t.onabort=()=>listeners.error&&listeners.error(t.error)}
  catch(e){listeners.error&&listeners.error(e)}
}
export const DEFSET={id:'main',theme:'auto',focus:25,short:5,long:15,every:4,autoBreak:true,autoFocus:false,strict:true,mix:{rain:.6},music:null,musicVol:.5,vol:.8,cur:'UZS',usd:0,hide:false,name:'',tabPlan:'inbox',goalMin:100,goalTasks:5,chime:true,shortcut:false,geminiModel:'',created:today()};
export async function init(){
  try{db=await open();for(const n of NAMES)(await all(n)).forEach(r=>S[n].set(r.id,r));const s=(await all('set'))[0];S.set={...DEFSET,...s}}
  catch(e){db=null;S.mem=true;S.set={...DEFSET}}
  if(!S.cats.size)seedCats();
  if(!S.accounts.size)putMany('accounts',[{id:'naqd',name:'Naqd',icon:'💵',cur:'UZS',start:0,order:1},{id:'karta',name:'Karta',icon:'💳',cur:'UZS',start:0,order:2}]);
  try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}
  S.ready=true;bump();
}
export function put(n,r){if(!r.id)r={...r,id:uid()};S[n].set(r.id,r);write(n,[r]);bump();return r}
export function putMany(n,rs){rs.forEach(r=>S[n].set(r.id,r));write(n,rs);bump()}
export function patch(n,id,p){const r=S[n].get(id);if(!r)return null;return put(n,{...r,...p})}
export function del(n,id){S[n].delete(id);write(n,[id],true);bump()}
export function setting(p){S.set={...S.set,...p};write('set',[S.set]);bump()}
export const list=n=>[...S[n].values()];
export function exportAll(){const o={app:'barakat',v:1,at:new Date().toISOString(),set:{...S.set,gemini:undefined}};NAMES.forEach(n=>o[n]=list(n));return o}
export function importAll(o,replace){
  if(!o||o.app!=='barakat')throw new Error('Bu Barakat fayli emas');
  let c=0;NAMES.forEach(n=>{if(!Array.isArray(o[n]))return;if(replace&&o[n].length){write(n,[...S[n].keys()],true);S[n].clear()}
    const ok=o[n].filter(r=>r&&typeof r.id==='string');c+=ok.length;putMany(n,ok)});
  if(o.set&&typeof o.set==='object'){const{gemini,id,...rest}=o.set;if(!replace&&Array.isArray(rest.people)&&S.set.people){const m=new Map(S.set.people.map(p=>[p.id,p]));rest.people.forEach(p=>{const q=m.get(p.id);m.set(p.id,q?{...p,...q,log:[...new Set([...(p.log||[]),...(q.log||[])])].sort()}:p)});rest.people=[...m.values()]}setting(rest)}
  return c;
}
export function wipe(){NAMES.forEach(n=>{write(n,[...S[n].keys()],true);S[n].clear()});const k=S.set;S.set={id:'main'};setting({...DEFSET,onb:k.onb,gemini:k.gemini,geminiModel:k.geminiModel||'',geminiModels:k.geminiModels});seedCats();bump()}
export const CATS=[
 ['oziq','Oziq-ovqat','🛒','oziq-ovqat oziq bozor non gosht go\'sht sut meva sabzavot korzinka makro havas magazin do\'kon dokon market tuxum guruch yog\' shakar ichimlik suv kola'],
 ['kafe','Kafe va choyxona','☕','kafe choyxona osh somsa lavash burger kofe qahva tushlik obed obet abed kechki ovqat restoran fastfud choy shashlik pitsa evos oqtepa norin patr manti palov osh shaurma xotdog'],
 ['transport','Transport','🚕','taksi taxi yandex metro avtobus benzin zapravka gaz mashina yo\'lkira yo\'l kira moyka parkovka poyezd bilet'],
 ['uy','Uy va kommunal','🏠','kommunal svet elektr gaz suv ijara kvartira uy remont mebel xo\'jalik'],
 ['aloqa','Aloqa va internet','📱','internet telefon paynet simkarta beeline ucell mobiuz uzmobile tarif wifi'],
 ['soglik','Sogʻliq','💊','dorixona dori shifokor doktor klinika analiz stomatolog tish vitamin kasalxona bolnitsa bolnica poliklinika uzi uziga pochka ukol hamshira kapelnitsa rentgen operatsiya massaj retsept'],
 ['talim','Taʼlim va kitob','📚','kitob kurs o\'qish dars darslik repetitor seminar kontrakt'],
 ['kiyim','Kiyim','👕','kiyim ko\'ylak shim poyabzal krossovka kurtka kostyum ximchistka'],
 ['oila','Oila','👪','oila onam onamga dadam dadamga akam ukam singlim bola bolalar oyim'],
 ['ehson','Ehson va sovgʻa','🎁','ehson sadaqa sovg\'a sovga to\'y toyona to\'yona zakot xayriya'],
 ['sport','Sport','🏃','sport zal abonement fitnes yugurish marafon protein'],
 ['dam','Dam olish','🎬','kino dacha sayohat dam olish teatr o\'yin konsert obuna netflix youtube'],
 ['gozallik','Parvarish','✂️','sartarosh sartaroshxona salon soch parfyum kosmetika atr atir duxi krem shampun'],
 ['reklama','Reklama','📣','reklama target flayer banner bosmaxona pechat blogger'],
 ['jamoa','Jamoa oyligi','👥','xodim jamoa ustozga ustozlarga administrator kpi avans'],
 ['biznes','Biznes xarajati','💼','biznes ofis arenda jihoz printer kanselyariya server domen hosting servis'],
 ['soliq','Soliq va bank','🧾','soliq bank komissiya kredit jarima foiz'],
 ['boshqa','Boshqa','🧩','']];
export const ICATS=[
 ['i_oylik','Oylik','💰','oylik maosh ish haqi avans stipendiya'],
 ['i_biznes','Biznes tushumi','📈','tushum biznes o\'quvchi oquvchi kurs to\'lovi mijoz savdo sotuv markaz abonent'],
 ['i_xizmat','Xizmat va frilans','🧑‍💻','frilans freelance xizmat loyiha smm dizayn montaj buyurtma zakaz'],
 ['i_sovga','Sovgʻa','🎁','sovg\'a sovga hadya to\'yona'],
 ['i_qaytim','Qaytim','↩️','qaytdi qaytim keshbek cashback vozvrat'],
 ['i_boshqa','Boshqa kirim','🪙','']];
function seedCats(){putMany('cats',[...CATS.map((c,i)=>({id:c[0],name:c[1],icon:c[2],words:c[3],kind:'out',order:i,stat:true})),...ICATS.map((c,i)=>({id:c[0],name:c[1],icon:c[2],words:c[3],kind:'in',order:50+i,stat:true}))])}
export const cat=id=>S.cats.get(id)||{name:'Turkumsiz',icon:'•',kind:'out'};
export function gtdSeed(){const ps=[['Maqsad va loyihalar','gunafsha'],['Keyingi harakat','yashil'],['Kutilayotganlar','zar'],['Qachondir','osmon']];putMany('projects',ps.map((p,i)=>({id:uid()+i,name:p[0],color:p[1],order:i+1,sections:[],fav:i===1})))}
