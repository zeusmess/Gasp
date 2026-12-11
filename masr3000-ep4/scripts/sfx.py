import numpy as np, wave, sys, os
SR=44100
out=sys.argv[1]
os.makedirs(out,exist_ok=True)
rng=np.random.default_rng(7)
def save(name,x):
    x=np.clip(x/ (np.max(np.abs(x))+1e-9)*0.9,-1,1)
    st=np.stack([x,x],1)
    with wave.open(os.path.join(out,name),'wb') as w:
        w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR)
        w.writeframes((st*32767).astype(np.int16).tobytes())
def t_(d): return np.arange(int(SR*d))/SR
def lp(x,a):  # one-pole lowpass, a per-sample array or scalar
    y=np.zeros_like(x); s=0.0
    a=np.broadcast_to(a,x.shape)
    for i in range(len(x)):
        s+=a[i]*(x[i]-s); y[i]=s
    return y
# whoosh / time warp: noise through sweeping lowpass + rising chirp + zap
d=2.0;t=t_(d)
n=rng.standard_normal(len(t))
cut=0.01+0.35*(t/d)**2
wh=lp(n,cut)*np.sin(np.pi*t/d)**1.5
f=150+2500*(t/d)**3
ch=0.35*np.sin(2*np.pi*np.cumsum(f)/SR)*(t/d)**2
zap=np.zeros_like(t); k=int(1.8*SR); tz=t[k:]-1.8
zap[k:]=0.6*np.sign(np.sin(2*np.pi*(1800-6000*tz)*tz))*np.exp(-tz*25)
save('warp.wav',wh+ch+zap)
# horn: two-tone square-ish horn (Egyptian microbus "kalaks"), plus hover hum
def horn(f0,d):
    t=t_(d); x=sum(np.sin(2*np.pi*f0*h*t)/h for h in (1,2,3,4,5))
    env=np.minimum(1,t/0.02)*np.minimum(1,(d-t)/0.05)
    return x*env
h=np.concatenate([horn(415,0.18),np.zeros(int(SR*0.06)),horn(520,0.18),np.zeros(int(SR*0.06)),horn(415,0.14),horn(520,0.42)])
save('horn.wav',h)
d=3.0;t=t_(d)
hum=(np.sin(2*np.pi*70*t)+0.5*np.sin(2*np.pi*140*t+np.sin(2*np.pi*6*t)))*np.sin(np.pi*t/d)
save('hover.wav',hum*0.6+lp(rng.standard_normal(len(t)),0.03)*np.sin(np.pi*t/d))
# water lapping
d=6.0;t=t_(d)
w=lp(rng.standard_normal(len(t)),0.04)*(0.5+0.5*np.sin(2*np.pi*0.7*t)**2)
save('water.wav',w)
# footsteps cartoon: 8 quick thumps + scratch
d=2.2;t=t_(d);x=np.zeros_like(t)
for i in range(9):
    k=int((0.12+i*0.17)*SR); tt=t[k:k+int(0.12*SR)]-t[k]
    x[k:k+len(tt)]+=np.sin(2*np.pi*(180-500*tt)*tt)*np.exp(-tt*40)*(0.6+0.05*i)
save('steps.wav',x)
d=0.6;t=t_(d)
sc=lp(rng.standard_normal(len(t)),0.3)*np.sin(2*np.pi*(9-12*t)*t)**2*np.exp(-t*3)
save('scratch.wav',sc)
# stamp thud
d=0.7;t=t_(d)
th=np.sin(2*np.pi*(90-60*t)*t)*np.exp(-t*9)+0.4*lp(rng.standard_normal(len(t)),0.2)*np.exp(-t*30)
save('thud.wav',th)
# pop / ding for list items
d=0.35;t=t_(d)
save('pop.wav',np.sin(2*np.pi*(600+900*t)*t)*np.exp(-t*14))
d=1.2;t=t_(d)
save('ding.wav',(np.sin(2*np.pi*1320*t)+0.5*np.sin(2*np.pi*1980*t))*np.exp(-t*4))
print('ok')
