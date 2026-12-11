import subprocess
V='assets/vo/'; X='assets/sfx/'
voices=[(V+'n1.mp3',2.6,1.0),(V+'n2.mp3',11.5,1.0),(V+'boatman.wav',19.6,1.1),(V+'r1.mp3',27.6,1.0),(V+'robot_slice.wav',45.0,1.0)]
sfx=[(X+'pop.wav',1.0,.35),(X+'water.wav',11.2,.30),(X+'water.wav',16.6,.25),(X+'pop.wav',15.94,.45),(X+'warp.wav',22.3,.8),
     (X+'hover.wav',24.4,.35),(X+'horn.wav',25.85,.55),(X+'pop.wav',25.4,.3),(X+'pop.wav',26.4,.3),
     (X+'pop.wav',34.7,.4),(X+'pop.wav',35.5,.4),(X+'pop.wav',36.3,.4),(X+'thud.wav',38.26,.9),
     (X+'scratch.wav',40.2,.6),(X+'steps.wav',40.6,.6),(X+'hover.wav',41.5,.25),(X+'pop.wav',44.0,.5),(X+'ding.wav',49.8,.35),(X+'thud.wav',47.05,.6)]
ins=['-i','assets/music/music.wav']; fc=[]
for i,(f,t,g) in enumerate(voices):
    ins+=['-i',f]; d=int(t*1000); fc.append(f'[{i+1}:a]aresample=48000,aformat=channel_layouts=stereo,volume={g},adelay={d}|{d}[v{i}]')
off=len(voices)+1
for j,(f,t,g) in enumerate(sfx):
    ins+=['-i',f]; d=int(t*1000); fc.append(f'[{off+j}:a]aresample=48000,aformat=channel_layouts=stereo,volume={g},adelay={d}|{d}[s{j}]')
fc.append(''.join(f'[v{i}]' for i in range(len(voices)))+f'amix=inputs={len(voices)}:normalize=0,highpass=f=80,acompressor=threshold=-18dB:ratio=3:attack=5:release=120,asplit=2[vo][vokey]')
fc.append('[0:a]aresample=48000,volume=0.55[mus]')
fc.append('[mus][vokey]sidechaincompress=threshold=0.03:ratio=8:attack=20:release=350[musd]')
fc.append(''.join(f'[s{j}]' for j in range(len(sfx)))+f'amix=inputs={len(sfx)}:normalize=0[sx]')
fc.append('[vo][musd][sx]amix=inputs=3:normalize=0,atrim=0:54,loudnorm=I=-14:TP=-1.5:LRA=11[out]')
cmd=['ffmpeg','-v','error','-y',*ins,'-filter_complex',';'.join(fc),'-map','[out]','-ar','48000','-c:a','pcm_s16le','cache/mix.wav']
subprocess.run(cmd,check=True); print('mix ok')
