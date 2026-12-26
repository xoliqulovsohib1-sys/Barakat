import {h,Fragment,render} from 'preact';
import {useState,useEffect,useRef,useMemo,useLayoutEffect} from 'preact/hooks';
import {S,useStore,put,setting,list} from './store.js';
import * as U from './util.js';
const P={
 today:'M12 3v2M12 19v2M4.6 4.6 6 6M18 18l1.4 1.4M3 12h2M19 12h2M4.6 19.4 6 18M18 6l1.4-1.4M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z',
 inbox:'M3.5 13.5 6 5.8A2 2 0 0 1 7.9 4.5h8.2A2 2 0 0 1 18 5.8l2.5 7.7V18a1.8 1.8 0 0 1-1.8 1.8H5.300A1.8 1.8 0 0 1 3.5 18ZM3.5 13.500H8a1 1 0 0 1 1 .8 3 3 0 0 0 6 0 1 1 0 0 1 1-.8h4.5',
 cal:'M4 8.500h16M7.5 3v3M16.5 3v3M6 4.500h12a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6.500a2 2 0 0 1 2-2Z',
 list:'M8.5 6.500H20M8.5 12H20M8.5 17.500H20M4.5 6.500h.01M4.5 12h.01M4.5 17.500h.01',
 folder:'M3.5 7a2 2 0 0 1 2-2h3.700l2 2.300h7.300a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2Z',
 timer:'M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16ZM12 9v4.200l2.6 1.600M9.5 2.500h5',
 wallet:'M4 7.500A2.5 2.5 0 0 1 6.5 5H17a1.5 1.5 0 0 1 1.5 1.500V8M4 7.500A1.5 1.5 0 0 0 5.5 9H18.500a1.5 1.5 0 0 1 1.5 1.500v7a1.5 1.5 0 0 1-1.5 1.500h-12A2.5 2.5 0 0 1 4 16.500ZM16 14h.01',
 me:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4.5 20c.8-3.6 3.7-5.5 7.5-5.500s6.7 1.9 7.5 5.5',
 plus:'M12 5v14M5 12h14',mic:'M12 15a3.2 3.2 0 0 0 3.2-3.200V6.200a3.2 3.2 0 0 0-6.4 0v5.600A3.2 3.2 0 0 0 12 15ZM5.5 11.500a6.5 6.5 0 0 0 13 0M12 18v3',
 search:'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13ZM15.5 15.5 20 20',flag:'M6 21V4.500c3.5-2 7 2 12 0v9c-5 2-8.5-2-12 0',
 tag:'M4 5.500v5.200a2 2 0 0 0 .6 1.400l7.3 7.300a2 2 0 0 0 2.8 0l4.7-4.700a2 2 0 0 0 0-2.800L12.1 4.600a2 2 0 0 0-1.4-.6H5.500A1.5 1.5 0 0 0 4 5.500ZM8.2 8.200h.01',
 hash:'M9.5 4 7.5 20M16.5 4l-2 16M4.5 9h15.500M4 15h15.5',repeat:'M17 3.5 20 6.500l-3 3M4 11V9.500a3 3 0 0 1 3-3h13M7 20.500l-3-3 3-3M20 13v1.500a3 3 0 0 1-3 3H4',
 clock:'M12 20.500a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17ZM12 7.500V12l3 2',bell:'M6 10a6 6 0 1 1 12 0c0 5 2 6.5 2 6.500H4S6 15 6 10ZM10 20h4',check:'M5 12.5 10 17.5 19.5 7',
 right:'M9.5 5.5 16 12l-6.5 6.5',left:'M14.5 5.5 8 12l6.5 6.5',down:'M5.5 9.5 12 16l6.5-6.5',x:'M6 6l12 12M18 6 6 18',trash:'M4.5 7h15M9.5 7V4.500h5V7M6.5 7l.8 12a1.5 1.5 0 0 0 1.5 1.400h6.400a1.5 1.5 0 0 0 1.5-1.400l.8-12',
 play:'M8 5.200v13.600a.6.6 0 0 0 .9.500l10.8-6.800a.6.6 0 0 0 0-1L8.9 4.700a.6.6 0 0 0-.9.500Z',pause:'M8.5 5v14M15.5 5v14',skip:'M5.5 6v12l9-6ZM18.5 6v12',stop:'M7 7h10v10H7Z',
 sound:'M4 9.500v5h3.500L12 18.500v-13L7.5 9.500ZM15.5 9a4.2 4.2 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11',gift:'M4.5 11.500h15V20h-15ZM3.5 8h17v3.500h-17ZM12 8v12M12 8S10.8 3.5 8.5 3.500a2.2 2.2 0 0 0 0 4.500ZM12 8s1.2-4.5 3.5-4.500a2.2 2.2 0 0 1 0 4.500Z',
 target:'M12 20.500a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17ZM12 16.500a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9ZM12 12h.01',pact:'M8 13l2.5 2.500L16 10M12 3.500l7 2.800v5.200c0 4.5-3 7.7-7 9-4-1.3-7-4.5-7-9V6.300Z',
 flame:'M12 21c3.7 0 6.3-2.5 6.3-6 0-4-3.3-5.5-4-9.5-2 1-3.2 3-3 5-1-.4-1.7-1.3-1.9-2.500C7.2 9.7 5.7 12 5.7 15c0 3.5 2.6 6 6.3 6Z',
 gear:'M12 15.200a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.400ZM19 12c0-.5 0-1-.1-1.400l2-1.5-2-3.4-2.3.9a7 7 0 0 0-2.4-1.400L13.8 3h-3.600l-.4 2.200a7 7 0 0 0-2.4 1.400l-2.3-.9-2 3.4 2 1.500a7 7 0 0 0 0 2.800l-2 1.5 2 3.4 2.3-.9a7 7 0 0 0 2.4 1.400l.4 2.200h3.600l.4-2.200a7 7 0 0 0 2.4-1.400l2.3.9 2-3.4-2-1.500c.1-.4.1-.9.1-1.400Z',
 spark:'M12 3.500c.8 4.6 3.4 7.2 8 8-4.6.8-7.2 3.4-8 8-.8-4.6-3.4-7.2-8-8 4.6-.8 7.2-3.4 8-8Z',cam:'M4 8.500a1.8 1.8 0 0 1 1.8-1.800H8L9.5 4.500h5L16 6.700h2.200A1.8 1.8 0 0 1 20 8.500v8.700a1.8 1.8 0 0 1-1.8 1.800H5.800A1.8 1.8 0 0 1 4 17.200ZM12 15.800a3.3 3.3 0 1 0 0-6.6 3.3 3.3 0 0 0 0 6.600Z',
 eye:'M2.8 12S6 5.8 12 5.8 21.2 12 21.2 12 18 18.2 12 18.2 2.8 12 2.8 12ZM12 14.700a2.7 2.7 0 1 0 0-5.4 2.7 2.7 0 0 0 0 5.400Z',eyeoff:'M4 4l16 16M9.5 6.200A9 9 0 0 1 12 5.800c6 0 9.2 6.2 9.2 6.200a16 16 0 0 1-3 3.700M6.3 7.800A15 15 0 0 0 2.8 12S6 18.2 12 18.200a9 9 0 0 0 4-.9',
 swap:'M7 4 3.5 7.5 7 11M3.5 7.500H17M17 13l3.5 3.500L17 20M20.5 16.500H7',chart:'M5 20v-7M12 20V5M19 20v-10',star:'M12 3.800l2.5 5.2 5.7.8-4.1 4 1 5.700L12 16.800l-5.1 2.7 1-5.7-4.1-4 5.7-.8Z',pin:'M12 21s6.500-6 6.500-11a6.500 6.500 0 1 0-13 0c0 5 6.500 11 6.500 11ZM12 12.300a2.300 2.300 0 1 0 0-4.600 2.300 2.300 0 0 0 0 4.600Z',more:'M5.5 12h.01M12 12h.01M18.5 12h.01',
 leaf:'M5 19.5c0-9 5-14 14.500-14.500C20 14.500 14.500 19.500 7.500 17M5 19.500c1.500-4.500 4.500-7.500 8.500-9',heart:'M12 19.500S4 14.800 4 9.300A4.300 4.300 0 0 1 12 7a4.300 4.300 0 0 1 8 2.300c0 5.500-8 10.200-8 10.200Z',pulse:'M3 12.500h4l2.500-7 4.500 13 2.500-6H21',call:'M6.500 4h2.700l1.600 4-2 1.500a11.500 11.500 0 0 0 5.700 5.700l1.500-2 4 1.600v2.700a1.700 1.700 0 0 1-1.800 1.700A15 15 0 0 1 4.800 5.800 1.700 1.700 0 0 1 6.500 4Z',
 edit:'M4.5 19.500l1-4.200L16 4.800a2 2 0 0 1 2.8 0l.4.4a2 2 0 0 1 0 2.800L8.7 18.500ZM14 7l3 3',note:'M6 4h12v16l-3-2-3 2-3-2-3 2ZM9 9h6M9 13h6',person:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM5 20c.7-3.5 3.3-5 7-5s6.3 1.5 7 5',shield:'M12 3.500l7 2.800v5.200c0 4.5-3 7.7-7 9-4-1.3-7-4.5-7-9V6.300Z',
 share:'M12 15V3.500M8 7l4-3.500L16 7M6 11H5v9h14v-9h-1',dl:'M12 4v11M8 11.500l4 4 4-4M5 20h14',ul:'M12 15V4M8 7.500l4-4 4 4M5 20h14',moon:'M19.5 14.500A8 8 0 0 1 9.5 4.500a8 8 0 1 0 10 10Z',lock:'M6.5 11h11v8.500h-11ZM8.5 11V8a3.5 3.5 0 0 1 7 0v3',sub:'M6 5v8a3 3 0 0 0 3 3h9M15 13l3 3-3 3',send:'M12 19V5M6 11l6-6 6 6',key:'M14.5 13.500a4.5 4.5 0 1 0-4-2.500L4 17.500V20h2.500l1-1v-1.500H9L12 14a4.5 4.5 0 0 0 2.5-.5ZM15.5 8.500h.01',phone:'M8 3.500h8a1.5 1.5 0 0 1 1.5 1.500v14a1.5 1.5 0 0 1-1.5 1.500H8A1.5 1.5 0 0 1 6.5 19V5A1.5 1.5 0 0 1 8 3.500ZM11 18h2'};
export const I=({n,s=22,w=1.8,fill,c,st})=><svg class={'i '+(c||'')} style={st} width={s} height={s} viewBox="0 0 24 24" fill={fill?'currentColor':'none'} stroke="currentColor" stroke-width={w} stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={P[n]||P.more}/></svg>;
// ---------- qatlamlar ----------
let stack=[],setStack=null,toastSet=null,tid=0;
const upd=()=>setStack&&setStack([...stack]);
export const ui={
  push:(C,p={})=>open('page',C,p),sheet:(C,p={})=>open('sheet',C,p),full:(C,p={})=>open('full',C,p),
  back:()=>{if(stack.length)history.back()},
  replace:(k,C,p={})=>{stack.pop();stack.push({id:++tid,k,C,p});upd()},
  toast:(m,undo,ic)=>toastSet&&toastSet({m,undo,ic,id:++tid}),
  depth:()=>stack.length,
};
function open(k,C,p){stack.push({id:++tid,k,C,p});history.pushState({n:stack.length},'');upd()}
let guard=null;export const setGuard=f=>{guard=f};
addEventListener('popstate',()=>{if(guard&&stack.length&&stack[stack.length-1].k==='full'){if(!guard()){history.pushState({n:stack.length},'');return}}if(stack.length){const l=stack[stack.length-1];l.out=true;upd();setTimeout(()=>{stack=stack.filter(x=>x!==l);upd()},l.k==='full'?200:240)}});
export function Layers(){
  const[s,f]=useState([]);useEffect(()=>{setStack=f},[]);
  useEffect(()=>{const a=s.filter(l=>!l.out),c=document.documentElement.classList;c.toggle('locked',a.length>0&&a[a.length-1].k!=='page');c.toggle('paged',a.length>0&&a[a.length-1].k==='page')},[s]);
  return s.map(l=>l.k==='sheet'?<SheetBox key={l.id} l={l}/>:<div key={l.id} class={`lay ${l.k} ${l.out?'out':''}`}><l.C {...l.p}/></div>);
}
function SheetBox({l}){
  const r=useRef(),d=useRef(null);
  const down=e=>{if(e.target.closest('button,input,textarea,a,select'))return;d.current={y:e.clientY,t:Date.now()};r.current.style.transition='none'};
  const move=e=>{if(!d.current)return;const y=Math.max(0,e.clientY-d.current.y);d.current.dy=y;r.current.style.transform=`translateY(${y}px)`};
  const up=()=>{if(!d.current)return;const{dy=0,t}=d.current;d.current=null;r.current.style.transition='';r.current.style.transform='';if(dy>120||(dy>40&&Date.now()-t<250))ui.back()};
  return<div class={`lay sheet ${l.out?'out':''}`}><div class="scrim" onClick={()=>ui.back()}/>
    <div class={`sh ${l.p.tall?'tall':''}`} ref={r} role="dialog" aria-modal="true"><div class="grab" onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);down(e)}} onPointerMove={move} onPointerUp={up} onPointerCancel={up}><i/></div><l.C {...l.p}/></div></div>;
}
export function Toasts(){
  const[t,f]=useState(null);useEffect(()=>{toastSet=f},[]);
  useEffect(()=>{if(!t)return;const x=setTimeout(()=>f(null),t.undo?5000:2800);return()=>clearTimeout(x)},[t]);
  if(!t)return null;
  return<div class="toast" role="status" key={t.id}>{t.ic&&<I n={t.ic} s={18}/>}<span>{t.m}</span>{t.undo&&<button onClick={()=>{t.undo();f(null)}}>Qaytarish</button>}</div>;
}
export const Page=({title,right,children,big=true,sub})=><div class="page"><header class="nav"><button class="nb" onClick={ui.back} aria-label="Orqaga"><I n="left" s={24} w={2.2}/></button><div class="nr">{right}</div></header><div class="scroll">{big&&<h1 class="lt">{title}</h1>}{sub&&<p class="sub">{sub}</p>}{children}<div class="pad"/></div></div>;
export const Head=({t,right,left})=><div class="shh">{left||<button class="tb" onClick={ui.back}>Yopish</button>}<b>{t}</b>{right||<span class="tb"/>}</div>;
export const Seg=({v,on,o,cls=''})=><div class={'seg '+cls} role="tablist">{o.map(([k,l,n])=><button key={k} role="tab" aria-selected={v===k} class={v===k?'on':''} onClick={()=>on(k)}>{l}{n>0&&<small>{n}</small>}</button>)}</div>;
export const Grp=({t,right,children,foot,cls=''})=><section class={'gw '+cls}>{(t||right)&&<div class="gh"><h2>{t}</h2>{right}</div>}<div class="grp">{children}</div>{foot&&<p class="gf">{foot}</p>}</section>;
export const Row=({ic,icC,em,t,d,v,on,chev=on,right,red,cls=''})=>{const T=on?'button':'div';return<T class={`row ${red?'red':''} ${cls}`} onClick={on}>{ic&&<span class="ri" style={icC?{'--c':U.color(icC)}:null}><I n={ic} s={20}/></span>}{em&&<span class="em">{em}</span>}<span class="rt"><span class="r1">{t}</span>{d&&<span class="r2">{d}</span>}</span>{v!=null&&<span class="rv">{v}</span>}{right}{chev&&<I n="right" s={16} w={2.2} c="chev"/>}</T>};
export const Tog=({on,v,label})=><button class={'tog '+(v?'on':'')} role="switch" aria-checked={!!v} aria-label={label} onClick={e=>{e.stopPropagation();on(!v)}}><i/></button>;
export const Empty=({ic,t,d,b,on})=><div class="empty">{ic&&<I n={ic} s={34} w={1.5}/>}<b>{t}</b>{d&&<p>{d}</p>}{b&&<button class="btn soft" onClick={on}>{b}</button>}</div>;
export const Btn=({children,on,k='',dis,ic})=><button class={'btn '+k} disabled={dis} onClick={on}>{ic&&<I n={ic} s={20} w={2} fill={ic==='play'}/>}{children}</button>;
export const Bar=({p,c,cls=''})=><div class={'bar '+cls}><i style={{width:Math.min(100,Math.max(p>0?2:0,p*100))+'%',background:c}}/></div>;
export const Chip=({on,c,children,x,cls='',ic})=><button class={'chip '+cls} style={c?{'--c':U.color(c)}:null} onClick={on}>{ic&&<I n={ic} s={16} w={2}/>}{children}{x&&<I n="x" s={13} w={2.4}/>}</button>;
export function rich(s){const o=[];let i=0;for(const m of s.matchAll(/\*\*(.+?)\*\*|(https?:\/\/[^\s]+)/g)){o.push(s.slice(i,m.index));o.push(m[1]?<b>{m[1]}</b>:<a href={m[2]} target="_blank" rel="noopener noreferrer" onClick={e=>e.stopPropagation()}>{m[2].replace(/^https?:\/\/(www\.)?/,'').slice(0,28)}</a>);i=m.index+m[0].length}o.push(s.slice(i));return o}
// klaviaturani darrov ochish (iOS)
let ghost;export function prime(){if(!ghost){ghost=document.createElement('input');ghost.setAttribute('aria-hidden','true');ghost.tabIndex=-1;ghost.style.cssText='position:fixed;top:40%;left:0;width:1px;height:1px;opacity:0;font-size:16px;border:0;padding:0';document.body.appendChild(ghost)}ghost.focus({preventScroll:true})}
export function useKb(){const[k,f]=useState(0);useEffect(()=>{const v=window.visualViewport;if(!v)return;const c=()=>f(Math.max(0,innerHeight-v.height-v.offsetTop));c();v.addEventListener('resize',c);v.addEventListener('scroll',c);return()=>{v.removeEventListener('resize',c);v.removeEventListener('scroll',c)}},[]);return k}
export const Grow=({v,on,ph,cls='',auto,rf,onKey,max,label})=>{const r=useRef();useLayoutEffect(()=>{const e=r.current;e.style.height='0';e.style.height=e.scrollHeight+'px'},[v]);useEffect(()=>{if(auto)r.current.focus({preventScroll:true});if(rf)rf.current=r.current},[]);return<textarea ref={r} rows="1" class={cls} value={v} placeholder={ph} aria-label={label||ph} maxLength={max} onInput={e=>on(e.target.value,e.target)} onKeyDown={onKey}/>};
export function Cal({v,on,min,marks}){
  const[m,sm]=useState(U.monthStart(v||U.today()));const d0=U.weekStart(m),t=U.today(),end=U.monthEnd(m);const c=[];for(let i=0;i<42;i++){const d=U.addD(d0,i);if(i>=35&&d>end)break;c.push(d)}
  const D=U.D(m);
  return<div class="cal"><div class="calh"><button aria-label="Oldingi oy" onClick={()=>sm(U.addM(m,-1))}><I n="left" s={20} w={2.2}/></button><b>{U.cap(U.MONTHS[D.getMonth()])} {D.getFullYear()}</b><button aria-label="Keyingi oy" onClick={()=>sm(U.addM(m,1))}><I n="right" s={20} w={2.2}/></button></div>
    <div class="calg">{U.DSH.map(x=><span key={x} class="cw">{x}</span>)}{c.map(d=><button key={d} class={`${d===v?'on':''} ${d===t?'td':''} ${d.slice(0,7)!==m.slice(0,7)?'off':''}`} disabled={min&&d<min} onClick={()=>on(d)} aria-label={U.fmtLong(d)}>{+d.slice(8)}{marks&&marks(d)&&<i/>}</button>)}</div></div>;
}
export function Swipe({children,left,right,onLeft,onRight}){
  const r=useRef(),s=useRef(null),[m,sm]=useState(0);
  const dn=e=>{if(e.pointerType==='mouse'&&e.button)return;s.current={x:e.clientX,y:e.clientY,on:false}};
  const mv=e=>{const q=s.current;if(!q)return;const dx=e.clientX-q.x,dy=e.clientY-q.y;if(!q.on){if(Math.abs(dy)>10&&Math.abs(dy)>Math.abs(dx)){s.current=null;return}if(Math.abs(dx)<12||Math.abs(dx)<Math.abs(dy)*1.4)return;q.on=true;try{r.current.setPointerCapture(e.pointerId)}catch(x){}}
    const v=(dx>0&&!onRight)||(dx<0&&!onLeft)?dx*.15:dx;q.v=v;r.current.style.transform=`translateX(${v}px)`;r.current.style.transition='none';const z=v>84?1:v<-84?-1:v>0?.5:-.5;if(z!==m)sm(z)};
  const up=()=>{const q=s.current;s.current=null;if(!q||!q.on)return;r.current.style.transition='';r.current.style.transform='';r.current.dataset.sw='1';setTimeout(()=>{if(r.current)delete r.current.dataset.sw;sm(0)},120);if(q.v>84&&onRight)onRight();else if(q.v<-84&&onLeft)onLeft()};
  return<div class={`sw ${m>0?'r':m<0?'l':''} ${Math.abs(m)===1?'full':''}`}><span class="swb rr">{right}</span><span class="swb ll">{left}</span><div class="swi" ref={r} onPointerDown={dn} onPointerMove={mv} onPointerUp={up} onPointerCancel={up} onClickCapture={e=>{if(r.current.dataset.sw){e.stopPropagation();e.preventDefault()}}}>{children}</div></div>;
}
export const af=e=>{if(e&&!e._f){e._f=1;e.focus({preventScroll:true})}};
// ---------- grafiklar ----------
export function Bars({data,fmt,ht=132,c='var(--ac)',sel,on,goal,label}){
  const mx=Math.max(1,goal||0,...data.map(d=>d.v)),n=data.length,[hv,sh]=useState(null);const cur=hv!=null?hv:sel;
  return<div class="bars" role="img" aria-label={label||data.map(d=>`${d.l}: ${fmt(d.v)}`).join(', ')}><div class="bt">{cur!=null&&data[cur]?<><b>{fmt(data[cur].v)}</b> <span>{data[cur].f||data[cur].l}</span></>:' '}</div>
    <div class="bp" style={{height:ht+"px"}} onPointerLeave={()=>sh(null)}>{goal>0&&<i class="bg" style={{bottom:goal/mx*100+'%'}}/>}{data.map((d,i)=><button key={i} class={cur===i?'on':''} onPointerEnter={()=>sh(i)} onClick={()=>{sh(i);on&&on(i)}} aria-label={`${d.f||d.l}: ${fmt(d.v)}`}><i style={{height:d.v>0?Math.max(2.5,d.v/mx*100)+'%':'0',background:d.c||c}}/></button>)}</div>
    <div class="bx">{data.map((d,i)=><span key={i}>{n<=12||i%Math.ceil(n/7)===0?d.l:''}</span>)}</div></div>;
}
export function Line({data,fmt,lab,label}){
  const[hv,sh]=useState(null),r=useRef(),n=data.length;if(n<2)return null;const vs=data.map(d=>d.v),mn=Math.min(...vs),mx=Math.max(...vs),sp=mx-mn||1,W=320,H=110,x=i=>i/(n-1)*W,y=v=>8+(1-(v-mn)/sp)*(H-16),c=hv!=null?hv:n-1;
  const p=data.map((d,i)=>`${i?'L':'M'}${x(i).toFixed(1)} ${y(d.v).toFixed(1)}`).join(''),mv=e=>{const b=r.current.getBoundingClientRect();sh(Math.max(0,Math.min(n-1,Math.round((e.clientX-b.left)/b.width*(n-1)))))};
  return<div class="ln" role="img" aria-label={label}><div class="bt"><b>{fmt(data[c].v)}</b> <span>{lab(data[c].d)}</span></div><div class="lw"><svg ref={r} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" onPointerDown={mv} onPointerMove={mv} onPointerLeave={()=>sh(null)}>{mn<0&&mx>0&&<line x1="0" x2={W} y1={y(0)} y2={y(0)} class="z"/>}<path d={p+`L${W} ${H}L0 ${H}Z`} class="f"/><path d={p} class="s"/><line x1={x(c)} x2={x(c)} y1="0" y2={H} class="v"/></svg><i class="dt" style={{left:x(c)/W*100+'%',top:`calc(${y(data[c].v)/H} * 110px)`}}/></div><div class="lx"><span>{lab(data[0].d)}</span><span>{lab(data[n-1].d)}</span></div></div>;
}
export {h,Fragment,render,useState,useEffect,useRef,useMemo,useLayoutEffect};
