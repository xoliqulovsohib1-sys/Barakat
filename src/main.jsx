import {h,Fragment,render,ui,I,Layers,Toasts,useState,useEffect} from './ui.jsx';
import * as P from './parse.js';
import {S,useStore,init,setting,listeners,list} from './store.js';
import * as U from './util.js';
import * as L from './logic.js';
import * as A from './audio.js';
import {Today,Plan,addTaskUI} from './tasks.jsx';
import {Focus,boot,MiniRun,notify,getRun} from './focus.jsx';
import {Money,VoiceSheet} from './money.jsx';
import {Me,Onboard} from './me.jsx';
import {Wins} from './drive.jsx';
import * as V from './drive.js';
import * as K from './calm.js';
const T=[['today','Bugun','today',Today],['plan','Reja','inbox',Plan],['focus','Fokus','timer',Focus],['money','Pul','wallet',Money],['me','Men','me',Me]];
function theme(){const d=S.set.theme==='dark'||(S.set.theme==='auto'&&matchMedia('(prefers-color-scheme:dark)').matches);document.documentElement.classList.toggle('dark',d);const m=document.querySelector('meta[name=theme-color]');if(m)m.content=d?'#0E0A16':'#F1EFF7'}
// ilova ochiq turgan vaqt: fokusdan tashqari, oxirgi daqiqada tegilgan boʻlsa
let last=Date.now(),buf=0,vis=0,nudge='';['pointerdown','keydown'].forEach(e=>addEventListener(e,()=>{last=Date.now()},{passive:true,capture:true}));
const flush=()=>{if(buf>0&&S.ready){const b=buf;buf=0;K.addUse(b)}};
function usage(s){if(!S.ready||document.hidden||getRun()||Date.now()-last>6e4)return;buf+=s;vis+=s;if(buf>=60)flush();const td=U.today();if(vis>=600&&nudge!==td&&K.byeOn()&&!ui.depth()&&U.diffD(td,S.set.created||td)>=2){nudge=td;ui.toast('10 daqiqa boʻldi. Reja tayyor boʻlsa, ilovani yopsangiz boʻladi',null,'clock')}}
const told=new Set();
function remind(){const n=new Date(),td=U.today(),m=n.getHours()*60+n.getMinutes();L.dueOn(td).forEach(t=>{if(!t.time||t.rem==null)return;const at=+t.time.slice(0,2)*60+ +t.time.slice(3)-t.rem,k=t.id+td+t.time;if(m>=at&&m<=at+2&&!told.has(k)){told.add(k);if(!getRun())A.chime(true);ui.toast(`${t.time} ${t.title}`,null,'bell');notify(t.title,`Soat ${t.time} da`)}})}
function App(){
  useStore();const[t,st]=useState(()=>{const h=location.hash.slice(1);return T.some(x=>x[0]===h)?h:'today'}),[seen,ss]=useState({[t]:1}),[ob,so]=useState(false);
  const go=k=>{st(k);ss(s=>({...s,[k]:1}));const e=document.querySelector(`#t-${k} .scroll`);if(k===t&&e)e.scrollTo({top:0,behavior:'smooth'})};window.go=go;
  useEffect(()=>{listeners.error=()=>ui.toast('Saqlanmadi: telefonda joy yetmayapti. Zaxira oling');init().then(()=>{L.purge();theme();boot()});const i=setInterval(()=>{remind();usage(20)},20000),v=()=>{if(!document.hidden){last=Date.now();vis=0;remind();setting({})}else flush()};document.addEventListener('visibilitychange',v);matchMedia('(prefers-color-scheme:dark)').addEventListener('change',theme);return()=>clearInterval(i)},[]);
  useEffect(()=>{if(S.ready)theme()},[S.set.theme]);
  if(!S.ready)return null;
  if(!S.set.onb&&!ob)return<><Onboard done={()=>{setting({onb:1});so(true)}}/><Toasts/></>;
  const late=K.isLight()?0:L.overdue().length+L.dueOn(U.today()).length;
  return<>{T.map(([k,n,ic,C])=><main key={k} id={'t-'+k} class={'tab '+(t===k?'on':'')} hidden={t!==k}>{seen[k]&&(t===k||1)&&<C/>}</main>)}
    <div class="tb-w">{t!=='focus'&&t!=='me'&&<><button class="fab m" aria-label="Ovoz bilan yozish" onClick={()=>ui.sheet(VoiceSheet)}><I n="mic" s={23}/></button><button class="fab" aria-label={t==='money'?'Pul yozuvi qoʻshish':'Vazifa qoʻshish'} onClick={()=>addTaskUI(t==='today'?{due:U.today()}:{},t==='money'?'money':'task')}><I n="plus" s={30} w={2.4}/></button></>}<nav class="tabs" aria-label="Boʻlimlar">{T.map(([k,n,ic])=><button key={k} class={t===k?'on':''} aria-current={t===k?'page':undefined} onClick={()=>go(k)}><I n={ic} s={25} w={t===k?2.1:1.8}/>{n}{k==='today'&&late>0&&<b>{late>99?'99+':late}</b>}</button>)}</nav></div>
    {S.mem&&<div class="warn r" style={{position:'absolute',top:'calc(var(--st) + 6px)',left:'12px',right:'12px',zIndex:9}}><I n="shield" s={20}/><span>Bu oynada maʼlumot saqlanmaydi (maxfiy rejim). Oddiy oynada oching.</span></div>}
    <MiniRun/><Layers/><Toasts/><Wins/></>;
}
render(<App/>,document.getElementById('app'));
if('serviceWorker'in navigator&&/^https?:$/.test(location.protocol)){navigator.serviceWorker.register('sw.js').catch(()=>{});let f=!!navigator.serviceWorker.controller;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(f)ui.toast('Yangi versiya tayyor. Ilovani qayta oching');f=true})}
window.__b={S,L,U,P,V,K,list};
