import numpy as np, wave, sys
SR=44100; BPM=105; B=60/BPM; E=B/2; S=B/4
TOTAL=54.0
L=int(SR*TOTAL)
mixL=np.zeros(L); mixR=np.zeros(L)
rng=np.random.default_rng(3)
def add(x,t0,g=1.0,pan=0.0):
    i=int(t0*SR); 
    if i>=L: return
    x=x[:L-i]
    mixL[i:i+len(x)]+=x*g*(1-pan)/1; mixR[i:i+len(x)]+=x*g*(1+pan)/1
def hz(m): return 440*2**((m-69)/12)
def tt(d): return np.arange(int(SR*d))/SR
# --- instruments
def oud(m,d=0.9,bright=0.5):
    f=hz(m); N=int(SR/f); n=int(SR*d)
    buf=rng.uniform(-1,1,N); out=np.zeros(n)
    for i in range(n):
        out[i]=buf[i%N]
        buf[i%N]=0.5*(buf[i%N]+buf[(i+1)%N])*(0.994+0.004*bright)
    env=np.minimum(1,(n-np.arange(n))/(0.05*SR))
    return out*env*0.6
def ney(m,d):
    t=tt(d); f=hz(m)*(1+0.004*np.sin(2*np.pi*5.5*t))
    ph=2*np.pi*np.cumsum(f)/SR
    x=np.sin(ph)+0.25*np.sin(2*ph)+0.1*np.sin(3*ph)
    x+=0.15*rng.standard_normal(len(t))*np.sin(ph)**2
    env=np.minimum(1,t/0.12)*np.minimum(1,(d-t)/0.15)
    return x*env*0.25
def dum():
    t=tt(0.35); return (np.sin(2*np.pi*(110-50*t)*t)*np.exp(-t*12))*0.9
def tek():
    t=tt(0.09); n=rng.standard_normal(len(t)); n=np.diff(np.concatenate([[0],n]))
    return n*np.exp(-t*60)*0.35
def kick():
    t=tt(0.4); return np.sin(2*np.pi*(150*np.exp(-t*20)+45)*t)*np.exp(-t*7)*0.9
def snare():
    t=tt(0.25); return (0.6*rng.standard_normal(len(t))*np.exp(-t*18)+0.4*np.sin(2*np.pi*190*t)*np.exp(-t*25))*0.5
def hat():
    t=tt(0.05); n=np.diff(np.concatenate([[0],rng.standard_normal(len(t))])); return n*np.exp(-t*90)*0.12
def saw(f,t): return 2*((f*t)%1)-1
def pad(ms,d):
    t=tt(d); x=0
    for m in ms:
        for dt in (-0.08,0,0.08):
            x=x+saw(hz(m+dt),t)
    env=np.minimum(1,t/0.3)*np.minimum(1,(d-t)/0.4)
    # soft lowpass via moving average
    k=24; x=np.convolve(x,np.ones(k)/k,mode='same')
    return x*env*0.035
def bass(m,d):
    t=tt(d); x=saw(hz(m),t)+0.5*np.sin(2*np.pi*hz(m)*t)
    x=np.convolve(x,np.ones(30)/30,mode='same')
    return x*np.exp(-t*3)*0.35
def arp(m,d):
    t=tt(d); x=np.sign(np.sin(2*np.pi*hz(m)*t)); return x*np.exp(-t*14)*0.07
# Hijaz on D (D=62): D Eb F# G A Bb C D
H=[62,63,66,67,69,70,72,74]
motif=[(0,1),(1,0.5),(2,0.5),(3,1),(4,1),(3,0.5),(2,0.5),(1,0.5),(0,1.5),
       (4,0.5),(5,0.5),(4,0.5),(3,0.5),(2,1),(1,0.5),(2,0.5),(0,2)]
def play_motif(t0,inst,oct=0,g=1.0,pan=0.0):
    t=t0
    for deg,beats in motif:
        d=beats*B
        if inst=='oud': add(oud(H[deg]+oct, max(0.5,d+0.3)),t,g,pan)
        elif inst=='ney': add(ney(H[deg]+oct+12,d*0.98),t,g,pan)
        elif inst=='lead':
            tt_=tt(d*0.95); f=hz(H[deg]+oct+12)
            x=(saw(f,tt_)+saw(f*1.005,tt_))*np.minimum(1,tt_/0.01)*np.exp(-tt_*2)
            x=np.convolve(x,np.ones(8)/8,mode='same')*0.09
            add(x,t,g,pan)
        t+=d
    return t
MOT=sum(b for _,b in motif)*B  # length of motif
def maqsum(t0,bars,g=1.0):
    for b in range(bars):
        s=t0+b*4*B
        add(dum(),s,g); add(tek(),s+E,g,0.3); add(tek(),s+3*E,g,-0.3); add(dum(),s+4*E,g); add(tek(),s+6*E,g,0.3)
        add(tek(),s+7*E,g*0.6,-0.3)
# ---- PART A: ancient (0 - 22.5)
add(oud(50,3.0),0.0,0.9)            # opening low D strum
add(oud(57,2.5),0.05,0.6,0.2)
maqsum(0.6,int((22.4-0.6)/(4*B)),0.8)
t=1.2
t=play_motif(t,'oud',-12,0.9,-0.1)
t2=play_motif(t,'ney',-12,0.8,0.15); play_motif(t,'oud',-12,0.5,-0.1)
play_motif(t2,'oud',0,0.45,0.2)
# riser into warp 20.8 - 23.0
d=2.4; tr=tt(d)
riser=(np.convolve(rng.standard_normal(len(tr)),np.ones(6)/6,mode='same')*(tr/d)**2*0.5
       + 0.2*np.sin(2*np.pi*np.cumsum(200+1500*(tr/d)**2)/SR)*(tr/d))
add(riser,21.7,0.7)
# ---- PART B: synthwave (23.0 - 40.3)
startB=24.1
chords=[[50,54,57],[51,55,58],[50,54,57],[48,51,55]]  # D, Eb, D, Cm
bars=int((40.3-startB)/(4*B))
for b in range(bars):
    s=startB+b*4*B; ch=chords[b%4]
    add(pad([c+12 for c in ch],4*B),s,1.0)
    for q in range(4):
        add(kick(),s+q*B,0.8)
        if q in (1,3): add(snare(),s+q*B,0.8)
    for e in range(8):
        add(hat(),s+e*E+E/2,1.0,0.4)
        add(bass(ch[0]-12,E*0.9),s+e*E,0.9)
    for x in range(16):
        add(arp(ch[x%3]+24+(12 if x%8>=6 else 0),S*0.9),s+x*S,1.0,-0.4 if x%2 else 0.4)
    # darbuka layer keeps the Egyptian groove
    add(dum(),s,0.4); add(tek(),s+E,0.5); add(tek(),s+3*E,0.5); add(dum(),s+4*E,0.4); add(tek(),s+6*E,0.5)
play_motif(startB+4*4*B,'lead',0,0.8)
# comic stop at 40.3 -> sparse "sneaky" groove for the mummy (40.8 - 46.8)
s0=40.8
for b in range(int((46.8-s0)/(4*B))+1):
    s=s0+b*4*B
    for e in range(8):
        if e in (0,3,6): add(oud(H[[0,2,1][e//3]]-12,0.4,0.2),s+e*E,0.7)
        add(tek(),s+e*E,0.35)
    add(dum(),s,0.6); add(dum(),s+4*E,0.6)
# ---- OUTRO (47 - 54): full hit + oud + pad, triumphant sting
s=47.0
add(pad([62,66,69,74],6.5),s,1.2)
for i,m in enumerate([62,66,69,74,78]): add(oud(m,1.5),s+0.12*i,0.8,(i-2)*0.15)
for q in range(8):
    add(kick(),s+q*B,0.7)
    if q%2: add(snare(),s+q*B,0.6)
add(dum(),s+8*B,1.0); add(oud(50,3),s+8*B,1.0); add(pad([50,54,57,62],2.5),s+8*B,1.4)
# master
m=np.stack([mixL,mixR],1)
m=np.tanh(m/np.max(np.abs(m))*1.6)*0.8
fade=np.ones(L); f=int(0.8*SR); fade[-f:]=np.linspace(1,0,f)
m*=fade[:,None]
with wave.open(sys.argv[1],'wb') as w:
    w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR)
    w.writeframes((m*32767).astype(np.int16).tobytes())
print('motif len',MOT)
