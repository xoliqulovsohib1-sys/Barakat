import numpy as np, subprocess, sys
from scipy.signal import fftconvolve, butter, sosfilt
SR=44100; rng=np.random.default_rng(7)
def f(m): return 440*2**((m-69)/12)
def env(n,a,r):
    e=np.ones(n); a=min(int(a*SR),n//2); r=min(int(r*SR),n-a); e[:a]=np.sin(np.linspace(0,np.pi/2,a))**2; e[n-r:]=np.cos(np.linspace(0,np.pi/2,r))**2; return e
def ir(sec,dark=3000):
    n=int(sec*SR); t=np.arange(n)/SR; o=[]
    for c in range(2):
        x=rng.standard_normal(n)*np.exp(-t*6.9/sec); x[:int(.012*SR)]*=np.linspace(0,1,int(.012*SR))
        o.append(sosfilt(butter(2,dark,'low',fs=SR,output='sos'),x))
    o=np.array(o); return o/np.sqrt((o**2).sum(1,keepdims=True))
def rev(x,sec=4,wet=.5,dark=3000):
    I=ir(sec,dark); w=np.array([fftconvolve(x[c],I[c])[:x.shape[1]] for c in range(2)]); return x*(1-wet)+w*wet
def add(buf,s,at,pan=0,g=1):
    i=int(at*SR); n=min(len(s),buf.shape[1]-i)
    if n<=0: return
    a=(pan+1)*np.pi/4; buf[0,i:i+n]+=s[:n]*np.cos(a)*g; buf[1,i:i+n]+=s[:n]*np.sin(a)*g
def pad(m,d,bright=.5,det=.004):
    n=int(d*SR); t=np.arange(n)/SR; x=np.zeros(n)
    for k in range(5):
        fr=f(m)*(1+det*(k-2)/2); ph=rng.uniform(0,6.28)
        for h,a in ((1,1),(2,.35*bright),(3,.16*bright),(4,.07*bright)): x+=a*np.sin(2*np.pi*fr*h*t+ph*h+.6*np.sin(2*np.pi*.07*(k+1)*t))
    return x/8*env(n,d*.35,d*.45)
def piano(m,d=4,v=1):
    n=int(d*SR); t=np.arange(n)/SR; fr=f(m); x=np.zeros(n)
    for h in range(1,9): x+=np.sin(2*np.pi*fr*h*np.sqrt(1+.0004*h*h)*t+rng.uniform(0,1))*np.exp(-t*(1.1+.55*h)*(1+max(0,m-60)*.02))*(.75**(h*1.6))*(1 if h>1 else 1.3)
    k=int(.01*SR); x[:k]*=np.sin(np.linspace(0,np.pi/2,k))**2; return x*v*env(n,.001,.3)*.5
def ep(m,d,v=1):
    n=int(d*SR); t=np.arange(n)/SR; fr=f(m); I=1.1*np.exp(-t*3)
    x=np.sin(2*np.pi*fr*t+I*np.sin(2*np.pi*fr*t))+.12*np.sin(2*np.pi*fr*4*t)*np.exp(-t*9); return x*np.exp(-t*.9)*env(n,.006,.25)*v*.45*(1+.1*np.sin(2*np.pi*4.6*t))
def bell(m,d=7,v=1):
    n=int(d*SR); t=np.arange(n)/SR; fr=f(m); x=np.sin(2*np.pi*fr*t+.8*np.exp(-t*2)*np.sin(2*np.pi*fr*2.76*t)); return x*np.exp(-t*.8)*env(n,.02,1)*v*.3
def save(x,name,kbps=96):
    # aylanma: oxiri boshiga ulanadi
    c=int(6*SR); L=x.shape[1]-c; y=x[:,:L].copy(); w=np.linspace(0,np.pi/2,c); y[:,:c]=y[:,:c]*np.sin(w)+x[:,L:]*np.cos(w)
    y=sosfilt(butter(2,30,'high',fs=SR,output='sos'),y); y=np.tanh(y/np.percentile(np.abs(y),99.7)*.7)*.8
    subprocess.run(['ffmpeg','-y','-loglevel','error','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-c:a','libmp3lame','-b:a',f'{kbps}k',f'dist/snd/{name}.mp3'],input=y.T.astype('<f4').tobytes(),check=True); print(name,y.shape[1]/SR,flush=True)
T=lambda s:np.zeros((2,int(s*SR)))
def tun():
    b=T(174); ch=[[38,50,57,62,65],[34,46,53,58,65],[41,48,57,60,64],[36,48,55,62,64],[38,45,53,60,65],[43,50,58,62,69]]; L=14
    for i in range(12):
        for j,m in enumerate(ch[i%6]): add(b,pad(m,L*1.75,.35 if j else .6),i*L,(-.6,-.2,.2,.5,.7)[j],.9 if j else 1.1)
    return rev(b,6,.55,2200)
def tong():
    b=T(166); ch=[[43,59,62,66,69],[40,55,59,62,66],[36,55,59,64,67],[38,57,62,66,69]]; L=10
    for i in range(16):
        c=ch[i%4]
        for j,m in enumerate(c[:4]): add(b,pad(m,L*1.6,.25),i*L,(-.4,0,.3,.5)[j],.5)
        add(b,piano(c[0],6,.7),i*L,-.2)
        t=0
        while t<L-.6:
            m=int(rng.choice(c[1:]))+int(rng.choice([0,0,12,12,24],p=[.3,.2,.25,.15,.1])); add(b,piano(m,5,rng.uniform(.35,.8)),i*L+t+rng.uniform(0,.05),rng.uniform(-.5,.5)); t+=rng.choice([.625,1.25,1.25,1.875,2.5])
    return rev(b,3.6,.42,4500)
def lofi():
    bpm=74; q=60/bpm; bars=48; b=T(bars*4*q+6.01); d=T(bars*4*q+6.01)
    ch=[[45,60,64,67,71],[38,60,65,69,72],[43,59,65,69,74],[36,59,64,67,71],[41,57,60,64,67],[40,56,62,67,71],[45,60,64,67,72],[45,59,62,67,71]]
    n=int(.4*SR); t=np.arange(n)/SR; kick=np.sin(2*np.pi*(46*t+38*(1-np.exp(-t*28))/28))*np.exp(-t*8.5)
    sn=sosfilt(butter(2,[700,4200],'band',fs=SR,output='sos'),rng.standard_normal(n))*np.exp(-t*19)*1.2
    hh=sosfilt(butter(2,7000,'high',fs=SR,output='sos'),rng.standard_normal(n//4))*np.exp(-t[:n//4]*70)*.5
    for i in range(bars+1):
        c=ch[i%8]; s=i*4*q
        for k,m in enumerate(c[1:]):
            add(b,ep(m,4*q*.95,.55),s+k*.018+rng.uniform(0,.01),(-.4,-.1,.2,.4)[k])
            if i%2: add(b,ep(m,1.6*q,.3),s+2.5*q+k*.012,(-.4,-.1,.2,.4)[k])
        bs=np.sin(2*np.pi*f(c[0])*np.arange(int(1.6*q*SR))/SR)*env(int(1.6*q*SR),.01,.3)
        add(b,bs,s,0,.55); add(b,bs,s+2.5*q,0,.4)
        if i>=2:
            for bt in (0,1.75,2.5): add(d,kick,s+bt*q,0,.8)
            for bt in (1,3): add(d,sn,s+bt*q+.012,.05,.42)
            for e in range(8): add(d,hh,s+(e*.5+(.09 if e%2 else 0))*q,.25,.28 if e%2 else .4)
        if i%4==2 or i%8==7:
            for e in range(3): add(b,ep(int(rng.choice([72,74,76,79,81,84])),1.4*q,.4),s+(1+e*.75)*q,.3)
    N=b.shape[1]; cr=np.zeros(N); k=rng.integers(0,N,int(N/SR*9)); cr[k]=rng.standard_normal(len(k))*.5; cr=sosfilt(butter(2,[900,6000],'band',fs=SR,output='sos'),cr)
    hiss=sosfilt(butter(1,2500,'low',fs=SR,output='sos'),rng.standard_normal(N))*.006
    x=rev(b,1.8,.25,3000)+d*.75+cr*.35+hiss; return sosfilt(butter(2,5200,'low',fs=SR,output='sos'),x)
def kosmos():
    b=T(186); L=18; ch=[[33,45,52,59,64,68],[29,45,53,60,64,67],[36,43,52,59,62,67],[31,47,50,57,62,66],[38,45,53,57,64,69]]
    for i in range(10):
        c=ch[i%5]
        for j,m in enumerate(c): add(b,pad(m,L*1.7,.3,.006),i*L,(-.7,-.4,-.1,.2,.5,.7)[j],.75)
        for k in range(4): add(b,bell(int(rng.choice(c[2:]))+12*int(rng.integers(1,3)),7,rng.uniform(.25,.6)),i*L+rng.uniform(0,L-2),rng.uniform(-.8,.8))
    return rev(b,7,.6,3800)
def gamma():
    n=int(126*SR); t=np.arange(n)/SR; w=rng.standard_normal((2,n)); w=np.cumsum(w,1); w=sosfilt(butter(2,[35,900],'band',fs=SR,output='sos'),w); w/=np.abs(w).max()
    sw=.8+.2*np.sin(2*np.pi*t/30); return w*sw*.8+np.array([np.sin(2*np.pi*200*t),np.sin(2*np.pi*240*t)])*.07
for k,g in dict(tun=tun,tong=tong,lofi=lofi,kosmos=kosmos,gamma=gamma).items(): save(g(),k)
