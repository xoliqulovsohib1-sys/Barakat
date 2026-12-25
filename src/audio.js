let ctx=null,master=null,buses={},timer=null,vol=.8;
export const SOUNDS=[['rain','Yomgʻir','rain'],['jala','Jala','jala'],['deraza','Derazadagi yomgʻir','deraza'],['chodir','Chodirdagi yomgʻir','chodir'],['momaqaldiroq','Momaqaldiroq','momaqaldiroq'],['dengiz','Dengiz','dengiz'],['daryo','Daryo','daryo'],['shamol','Shamol','shamol'],['gulxan','Gulxan','gulxan'],['qushlar','Qushlar','qushlar'],['chigirtka','Tungi chigirtka','tun-chigirtka'],['kafe','Kafe','kafe'],['poyezd','Poyezd','poyezd']];
export const MUSIC=[['tun','Tun','Chuqur, sokin tovush. Yozish va oʻqish uchun'],['tong','Tong','Yengil pianino. Ertalabki ish uchun'],['lofi','Lo-fi','Sokin ritm. Bir xil ishlar uchun'],['kosmos','Kosmos','Keng, uzoq ohanglar. Oʻylash uchun'],['gamma','40 Hz','Binaural ton va past shovqin. Quloqchin bilan']];
const FILE=Object.fromEntries([...SOUNDS.map(s=>[s[0],s[2]]),...MUSIC.map(m=>[m[0],m[0]])]);
const cache={};
export function unlock(){
  try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){}
  if(!ctx){const A=window.AudioContext||window.webkitAudioContext;if(!A)return null;ctx=new A();master=ctx.createGain();master.gain.value=vol;master.connect(ctx.destination)}
  if(ctx.state!=='running')ctx.resume().catch(()=>{});
  return ctx;
}
async function load(id){if(!cache[id])cache[id]=fetch(`snd/${FILE[id]}.mp3`).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(b=>new Promise((ok,no)=>ctx.decodeAudioData(b,ok,no))).catch(e=>{delete cache[id];throw e});return cache[id]}
function schedule(b){const X=Math.min(3,b.buf.duration*.15);while(b.next<ctx.currentTime+8){const s=ctx.createBufferSource(),g=ctx.createGain(),t=Math.max(b.next,ctx.currentTime+.02),L=b.buf.duration;s.buffer=b.buf;const N=24,up=new Float32Array(N),dn=new Float32Array(N);for(let i=0;i<N;i++){up[i]=Math.sin(i/(N-1)*Math.PI/2);dn[i]=Math.cos(i/(N-1)*Math.PI/2)}
  g.gain.value=0;g.gain.setValueCurveAtTime(up,t,X);g.gain.setValueCurveAtTime(dn,t+L-X-.02,X);s.connect(g);g.connect(b.g);s.start(t);s.stop(t+L);b.src.push(s);s.onended=()=>{b.src=b.src.filter(x=>x!==s)};b.next=t+L-X-.02}}
async function start(id,v){
  if(buses[id]){buses[id].g.gain.setTargetAtTime(v,ctx.currentTime,.3);buses[id].v=v;return}
  const b=buses[id]={g:ctx.createGain(),v,src:[],next:0};b.g.gain.value=0;b.g.connect(master);
  try{b.buf=await load(id)}catch(e){if(buses[id]===b)delete buses[id];throw new Error('Tovush yuklanmadi. Internetni tekshiring')}
  if(buses[id]!==b)return;b.next=ctx.currentTime+.03;b.g.gain.setTargetAtTime(b.v,ctx.currentTime,.8);schedule(b);
  if(!timer)timer=setInterval(()=>Object.values(buses).forEach(x=>x.buf&&schedule(x)),2000);
}
function stop(id){const b=buses[id];if(!b)return;delete buses[id];if(b.buf){b.g.gain.setTargetAtTime(0,ctx.currentTime,.4);setTimeout(()=>{b.src.forEach(s=>{try{s.stop()}catch(e){}});b.g.disconnect()},2000)}if(!Object.keys(buses).length&&timer){clearInterval(timer);timer=null}}
export async function play(mix,music,musicVol){if(!unlock())return;const want={...mix};if(music)want[music]=musicVol;for(const id of Object.keys(buses))if(!want[id])stop(id);const r=await Promise.allSettled(Object.entries(want).filter(([k,v])=>v>0&&FILE[k]).map(([k,v])=>start(k,v)));const f=r.find(x=>x.status==='rejected');if(f)throw f.reason}
export function stopAll(){Object.keys(buses).forEach(stop)}
export const playing=()=>Object.keys(buses).length>0;
export function volume(v){vol=v;if(master)master.gain.setTargetAtTime(v,ctx.currentTime,.1)}
export function chime(up=true){if(!unlock())return;const t=ctx.currentTime+.02;(up?[523.25,659.25,783.99,1046.5]:[783.99,587.33,493.88]).forEach((f,i)=>{[1,2.76].forEach((h,j)=>{const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=f*h;const a=t+i*.16;g.gain.setValueAtTime(0,a);g.gain.linearRampToValueAtTime(j?.04:.22,a+.012);g.gain.exponentialRampToValueAtTime(.0004,a+(j?.7:2.2));o.connect(g);g.connect(ctx.destination);o.start(a);o.stop(a+2.4)})})}
export function tick(){if(!ctx||ctx.state!=='running')return;const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime;o.frequency.value=880;g.gain.setValueAtTime(.06,t);g.gain.exponentialRampToValueAtTime(.0005,t+.08);o.connect(g);g.connect(ctx.destination);o.start(t);o.stop(t+.09)}
