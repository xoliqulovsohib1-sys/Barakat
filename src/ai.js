import {S,list,setting} from './store.js';
import {today,addD,sum,fmtLong,monthStart,addM,monthEnd,hm} from './util.js';
import {open,overdue,moneyStats,accounts,balances,debtsOpen,focusStats,txs,limitState,uzs} from './logic.js';
const API='https://generativelanguage.googleapis.com/v1beta/';
export const hasAI=()=>!!S.set.gemini;
const ERR={400:'Kalit yoki soʻrov notoʻgʻri. Sozlamalarda kalitni tekshiring.',401:'Kalit ishlamadi. Sozlamalarda qayta kiriting.',403:'Bu kalitga ruxsat yoʻq. Yangi kalit oling.',404:'AI modeli topilmadi. Sozlamalarda kalitni qayta saqlang.',429:'Bepul limit tugadi. Birozdan keyin urinib koʻring.',500:'Google serverida xato. Birozdan keyin urinib koʻring.',503:'Google serveri band. Birozdan keyin urinib koʻring.'};
async function call(path,body,key=S.set.gemini){let r;try{r=await fetch(API+path,{method:body?'POST':'GET',headers:{'x-goog-api-key':key,...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined})}catch(e){throw new Error('Internet yoʻq yoki Google javob bermadi.')}if(!r.ok){const e=new Error(ERR[r.status]||`AI xatosi (${r.status})`);e.status=r.status;throw e}return r.json()}
export async function pickModel(key){
  const r=await call('models?pageSize=200',null,key);
  const ok=(r.models||[]).filter(m=>(m.supportedGenerationMethods||[]).includes('generateContent')).map(m=>m.name.replace('models/','')).filter(n=>/^gemini-[\d.]+-flash(-lite)?$/.test(n));
  const v=n=>parseFloat(n.match(/gemini-([\d.]+)/)[1])*10+(n.endsWith('lite')?0:1);
  ok.sort((a,b)=>v(b)-v(a));if(!ok.length)throw new Error('Bu kalitda mos AI modeli topilmadi.');return ok.slice(0,4);
}
export async function saveKey(k){const models=await pickModel(k);setting({gemini:k,geminiModels:models,geminiModel:models[0]})}
async function gen(parts,system,json=true){
  const models=S.set.geminiModels||[S.set.geminiModel];let last;
  for(const m of models){try{const r=await call(`models/${m}:generateContent`,{systemInstruction:{parts:[{text:system}]},contents:[{role:'user',parts}],generationConfig:{temperature:.2,...(json?{responseMimeType:'application/json'}:{})}});
      const t=((r.candidates||[])[0]?.content?.parts||[]).filter(p=>!p.thought).map(p=>p.text||'').join('');if(!t)throw new Error('AI javob bermadi. Qayta urinib koʻring.');
      if(!json)return t;return JSON.parse(t.replace(/^```json?|```$/g,'').trim())}
    catch(e){last=e instanceof SyntaxError?new Error('AI javobini oʻqib boʻlmadi. Qayta urinib koʻring.'):e;if(![404,429,500,503].includes(e.status))throw last}}
  throw last;
}
const catList=()=>list('cats').map(c=>`${c.id} = ${c.name} (${c.kind==='in'?'kirim':'chiqim'})`).join('; ');
const ITEMS=()=>`Har element: {"kind":"out|in|transfer|lend|borrow|repayIn|repayOut|task","amount":son,"cur":"UZS|USD|EUR|RUB","cat":"turkum id","note":"qisqa nom","date":"YYYY-MM-DD","person":"qarz boʻlsa ism","account":"naqd|karta|","labels":["mavjud teg"],"title":"task boʻlsa nomi","due":"YYYY-MM-DD yoki null","time":"HH:MM yoki null","pri":1-4,"project":"loyiha nomi yoki null"}.
out=xarajat, in=kirim, lend=men qarz berdim, borrow=men qarz oldim, repayIn=menga qaytarishdi, repayOut=men qaytardim, task=qilinadigan ish.
Turkumlar: ${catList()}.
Teglar: ${list('labels').map(l=>l.name).join(', ')||'yoʻq'}. Loyihalar: ${list('projects').map(p=>p.name).join(', ')||'yoʻq'}.
"50 ming"=50000, "yarim million"=500000, "bir yarim"=1.5. Oddiy gapda "50 ga oldim" odatda 50 ming soʻm. Summani oʻylab topma: aytilmagan boʻlsa elementni qoʻshma.`;
const now=()=>`Bugun ${today()} (${fmtLong(today())}), soat ${hm(Date.now())}. Foydalanuvchi Oʻzbekistonda.`;
const SYS=()=>`Sen oʻzbek tilidagi ovozli yozuv yordamchisisan. ${now()} Audio yoki matndan pul yozuvlari va vazifalarni ajratib ol. Faqat JSON qaytar: {"text":"eshitilgan matn oʻzbek lotinida","items":[...]}. ${ITEMS()}`;
export const b64=b=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result.split(',')[1]);r.onerror=no;r.readAsDataURL(b)});
export async function fromAudio(wav){return clean(await gen([{inlineData:{mimeType:'audio/wav',data:await b64(wav)}},{text:'Shu yozuvni tahlil qil.'}],SYS()))}
export async function fromText(t){return clean(await gen([{text:t}],SYS()))}
export async function fromImage(blob,mime){return clean(await gen([{inlineData:{mimeType:mime,data:await b64(blob)}},{text:'Bu chek yoki toʻlov surati. Umumiy summani bitta xarajat qilib yoz, nomi doʻkon yoki xizmat nomi boʻlsin. Sana surat ichida boʻlsa, oʻshani ol.'}],SYS()))}
const KINDS=['out','in','transfer','lend','borrow','repayIn','repayOut','task'];
function clean(r){const items=(Array.isArray(r.items)?r.items:[]).filter(i=>i&&KINDS.includes(i.kind)).map(i=>{
    const dt=s=>/^\d{4}-\d\d-\d\d$/.test(s||'')?s:null,tm=s=>/^\d\d:\d\d$/.test(s||'')?s:null;
    if(i.kind==='task')return i.title?{kind:'task',title:String(i.title).slice(0,300),due:dt(i.due),time:tm(i.time),pri:[1,2,3,4].includes(i.pri)?i.pri:4,labels:arr(i.labels),project:i.project||null}:null;
    const a=Number(i.amount);if(!(a>0)||!isFinite(a))return null;const c=S.cats.get(i.cat);const kd=i.kind==='in'?'in':'out';
    return{kind:i.kind,amount:a,cur:['UZS','USD','EUR','RUB'].includes(i.cur)?i.cur:'UZS',cat:c&&c.kind===kd?i.cat:kd==='in'?'i_boshqa':'boshqa',note:String(i.note||'').slice(0,120),date:dt(i.date)||today(),person:String(i.person||'').slice(0,60),account:S.accounts.has(i.account)?i.account:null,labels:arr(i.labels)}}).filter(Boolean);
  return{text:String(r.text||''),reply:String(r.reply||''),items}}
const arr=a=>(Array.isArray(a)?a:[]).map(String).filter(x=>list('labels').some(l=>l.name===x)).slice(0,5);
function context(){
  const t=today(),R=n=>Math.round(n);let o=[now()];
  o.push('Hamyonlar: '+accounts().map(a=>`${a.name} ${R(balances().get(a.id)||0)} ${a.cur}`).join('; '));
  for(let i=0;i<6;i++){const a=addM(monthStart(t),-i),b=monthEnd(a),s=moneyStats(a,b);if(!s.list.length)continue;o.push(`${a.slice(0,7)}: kirim ${R(s.in)}, chiqim ${R(s.out)}; chiqim turkumlari: ${s.outCats.slice(0,10).map(c=>`${S.cats.get(c.k)?.name||c.k} ${R(c.sum)}`).join(', ')}; kirim: ${s.inCats.map(c=>`${S.cats.get(c.k)?.name||c.k} ${R(c.sum)}`).join(', ')}`)}
  o.push('Soʻnggi yozuvlar: '+txs().slice(0,70).map(x=>`${x.date} ${x.kind} ${R(x.amount)}${x.cur==='UZS'?'':x.cur} ${S.cats.get(x.cat)?.name||''} ${x.note||''}`).join(' | '));
  o.push('Qarzlar: '+(debtsOpen().map(d=>`${d.dir==='lend'?'menga qarzdor':'men qarzdorman'} ${d.person} ${R(d.left)} ${d.cur}${d.due?' muddat '+d.due:''}`).join('; ')||'yoʻq'));
  o.push('Limitlar: '+(limitState().map(l=>`${l.id==='all'?'umumiy':S.cats.get(l.id)?.name} ${R(l.used)}/${l.amount}`).join('; ')||'yoʻq'));
  o.push(`Kechikkan vazifalar (${overdue().length}): `+overdue().slice(0,40).map(x=>`${x.title} (${x.due})`).join(' | '));
  o.push('Yaqin 7 kun: '+open().filter(x=>x.due&&x.due>=t&&x.due<=addD(t,7)).slice(0,50).map(x=>`${x.due}${x.time?' '+x.time:''} p${x.pri||4} ${x.title}`).join(' | '));
  o.push('Sanasiz vazifalardan: '+open().filter(x=>!x.due).slice(0,60).map(x=>x.title).join(' | '));
  const f=focusStats(addD(t,-6),t),m=focusStats(addD(t,-29),t);o.push(`Fokus: 7 kun ${R(f.min)} daq ${f.n} seans; 30 kun ${R(m.min)} daq ${m.n} seans, chalgʻimagan ${R(m.clean*100)}%`);
  return o.join('\n');
}
export async function chat(hist){
  const sys=`Sen “Barakat” ilovasidagi yordamchisan. Vazifa, vaqt va pul boʻyicha oʻzbek tilida, lotin yozuvida, qisqa va aniq javob ber (koʻpi bilan 6 gap yoki qisqa roʻyxat). Faqat berilgan maʼlumotga tayan, raqam oʻylab topma, yetmasa ayt. Investitsiya yoki davolash boʻyicha shaxsiy maslahat berma. Foydalanuvchi biror narsani yozib qoʻyishni soʻrasa, items ga qoʻsh, ilova tasdiq soʻraydi. Faqat JSON: {"reply":"javob matni, markdownsiz","items":[]}. ${ITEMS()}\nMAʼLUMOT:\n${context()}`;
  return clean(await gen([{text:hist.map(h=>(h.me?'Men: ':'Sen: ')+h.t).join('\n')}],sys));
}
// ---------- ovoz yozish ----------
export function recorder(){
  let stream,ac,node,src,chunks=[],an,rate,stopped=false;
  return{
    async start(){
      if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)throw new Error('Bu brauzerda mikrofon ishlamaydi.');
      try{if(navigator.audioSession)navigator.audioSession.type='play-and-record'}catch(e){}
      try{stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}})}catch(e){throw new Error(e.name==='NotAllowedError'?'Mikrofonga ruxsat berilmagan. iPhone sozlamalaridan ruxsat bering.':'Mikrofon topilmadi.')}
      if(stopped){stream.getTracks().forEach(t=>t.stop());return}
      const A=window.AudioContext||window.webkitAudioContext;ac=new A();if(ac.state!=='running')await ac.resume();rate=ac.sampleRate;src=ac.createMediaStreamSource(stream);an=ac.createAnalyser();an.fftSize=512;src.connect(an);
      node=ac.createScriptProcessor(4096,1,1);node.onaudioprocess=e=>chunks.push(new Float32Array(e.inputBuffer.getChannelData(0)));src.connect(node);const z=ac.createGain();z.gain.value=0;node.connect(z);z.connect(ac.destination);
    },
    level(){if(!an)return 0;const b=new Uint8Array(an.fftSize);an.getByteTimeDomainData(b);let m=0;for(const v of b)m=Math.max(m,Math.abs(v-128));return m/128},
    stop(){stopped=true;if(stream)stream.getTracks().forEach(t=>t.stop());if(node)node.disconnect();if(ac)ac.close().catch(()=>{});try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){}
      const n=chunks.reduce((s,c)=>s+c.length,0);if(!n)return null;const all=new Float32Array(n);let p=0;chunks.forEach(c=>{all.set(c,p);p+=c.length});return wav(all,rate)}
  };
}
function wav(x,r){const R=16000,k=r/R,n=Math.floor(x.length/k),o=new Int16Array(n);for(let i=0;i<n;i++){let a=Math.floor(i*k),b=Math.max(a+1,Math.floor((i+1)*k)),s=0;for(let j=a;j<b;j++)s+=x[j]||0;o[i]=Math.max(-1,Math.min(1,s/(b-a)))*32767}
  const h=new DataView(new ArrayBuffer(44)),w=(p,s)=>[...s].forEach((c,i)=>h.setUint8(p+i,c.charCodeAt(0)));w(0,'RIFF');h.setUint32(4,36+n*2,true);w(8,'WAVEfmt ');h.setUint32(16,16,true);h.setUint16(20,1,true);h.setUint16(22,1,true);h.setUint32(24,R,true);h.setUint32(28,R*2,true);h.setUint16(32,2,true);h.setUint16(34,16,true);w(36,'data');h.setUint32(40,n*2,true);
  const b=new Blob([h.buffer,o.buffer],{type:'audio/wav'});b.dur=n/R;return b}
