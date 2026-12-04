# make_sprites.py — 선수 동작 시트를 칸별 그림(public/img/p/*.webp)과 위치표(public/js/sprites.js)로 만든다
# 시트마다 사람 키(그림 픽셀)를 맞춰 모든 칸이 같은 비율이 되게 하고, 발 가운데·바닥을 기준점으로 적는다
#   사용: python3 tools/make_sprites.py <시트 폴더> [<시트 폴더2> ...]
import sys, os, json
import numpy as np
from PIL import Image
from collections import deque
SRCS=sys.argv[1:]; ROOT=os.path.join(os.path.dirname(__file__),'..','public'); OUT=os.path.join(ROOT,'img','p'); os.makedirs(OUT,exist_ok=True)
REF=240   # 게임 그림의 사람 키(픽셀)
# 이름, 파일, 줄 수, 칸 수, 줄별 방향(F 앞모습/B 뒷모습/None 안 씀), 칸별 사용(None 이면 모두), 시트의 사람 키(픽셀, 원본)
SETS=[
 # 2차 추가분: 마젠타 배경 + 왼쪽에 이름표 칸(버림), 해상도가 낮고 노랑이 레몬색이라 귤색으로 맞춘다
 ('smash','점프스매시_뒷모습_5칸.png',1,5,['B'],None,152,'m'),
 ('ready','준비자세_스플릿스텝_달리기_앞모습_4칸.png',1,4,['F'],None,152,'m'),
 ('net','헤어핀_앞모습_4칸.png',1,4,['F'],None,152,'m'),('net','헤어핀_뒷모습_4칸.png',1,4,['B'],None,152,'m'),
 ('drivebh','백핸드드라이브_앞모습_4칸.png',1,4,['F'],None,152,'m'),('drivebh','백핸드드라이브_뒷모습_4칸.png',1,4,['B'],None,152,'m'),
 ('srvL','롱서브_앞모습_4칸.png',1,4,['F'],None,152,'m'),('srvL','롱서브_뒷모습_4칸.png',1,4,['B'],None,152,'m'),
 ('srvS','짧은서브_앞모습_4칸.png',1,4,['F'],None,152,'m'),('srvS','짧은서브_뒷모습_4칸.png',1,4,['B'],None,152,'m'),
 ('emo','감정표현_앞모습_3칸.png',1,3,['F'],None,182,'m'),('emo','감정표현_뒷모습_3칸.png',1,3,['B'],None,182,'m'),
]
def find(n):
    for SRC in SRCS:
        for d,_,fs in os.walk(SRC):
            if n in fs: return os.path.join(d,n)
    raise FileNotFoundError(n)
def alpha_of(im):
    a=np.array(im.convert('RGBA'))
    if a[...,3].min()<250: return a
    # 흰(옅은 체크무늬) 배경: 가장자리에서 이어진 밝은 부분을 지운다
    bg=a[...,:3].min(axis=2)>228; h,w=bg.shape; m=np.zeros_like(bg); q=deque()
    for x in range(w):
        for y in (0,h-1):
            if bg[y,x]: m[y,x]=1; q.append((y,x))
    for y in range(h):
        for x in (0,w-1):
            if bg[y,x] and not m[y,x]: m[y,x]=1; q.append((y,x))
    while q:
        y,x=q.popleft()
        for ny,nx in ((y+1,x),(y-1,x),(y,x+1),(y,x-1)):
            if 0<=ny<h and 0<=nx<w and bg[ny,nx] and not m[ny,nx]: m[ny,nx]=1; q.append((ny,nx))
    a[...,3]=np.where(m,0,255); return a
def magenta(im):
    a=np.array(im.convert('RGBA')).astype(float)[4:-4,4:-4]   # 가장자리 테두리 줄 버림
    r,g,b=a[...,0],a[...,1],a[...,2]; m=np.minimum(r,b)-g
    al=np.clip(1-(m-45)/(130-45),0,1); al=np.where((r>g)&(b>g),al,1)
    lim=g+(np.minimum(r,b)-g)*al; a[...,0]=np.where(al<1,np.minimum(r,lim+15),r); a[...,2]=np.where(al<1,np.minimum(b,lim+15),b)
    a[...,3]=255*al
    # 레몬 노랑(색상 47~62°) → 귤색 노랑(약 41°): 다른 그림과 같은 노랑으로
    import colorsys
    rgb=a[...,:3]/255; mx=rgb.max(axis=2); mn=rgb.min(axis=2); sat=np.where(mx>0,(mx-mn)/np.maximum(mx,1e-6),0)
    hh=np.zeros_like(mx); d=np.maximum(mx-mn,1e-6)
    hh=np.where(mx==rgb[...,0],((rgb[...,1]-rgb[...,2])/d)%6,np.where(mx==rgb[...,1],(rgb[...,2]-rgb[...,0])/d+2,(rgb[...,0]-rgb[...,1])/d+4))*60
    sel=(hh>=44)&(hh<=64)&(sat>.5)&(mx>.35)
    nh=41/60; c=mx*sat; x=c*(1-abs((nh%2)-1)); r2=c; g2=x; m0=mx-c   # 색상 0~60° 구간: (C, X, 0)
    a[...,0]=np.where(sel,(r2+m0)*255,a[...,0]); a[...,1]=np.where(sel,(g2+m0)*255,a[...,1]); a[...,2]=np.where(sel,m0*255,a[...,2])
    # 라켓 줄에 남은 보라·분홍빛(색상 250~335°)은 회색으로
    pur=(hh>=250)&(hh<=335)&(sat>.08)&(mx>.45)&(a[...,3]>0)
    gray=mx*235; a[...,0]=np.where(pur,gray,a[...,0]); a[...,1]=np.where(pur,gray,a[...,1]); a[...,2]=np.where(pur,gray*1.02,a[...,2])
    # 칸 사이 흰 구분선: 가로·세로로 길게 이어진 흰 줄 지우기
    wh=(a[...,:3].min(axis=2)>215)&(a[...,3]>100)
    for y in np.where(wh.mean(axis=1)>.5)[0]: a[max(0,y-2):y+3,:,3]=0
    for x in np.where(wh.mean(axis=0)>.5)[0]: a[:,max(0,x-2):x+3,3]=0
    return a.clip(0,255).astype(np.uint8)
def groups(mask1d,n):
    segs=[]; s=None
    for i,c in enumerate(list(mask1d)+[False]):
        if c and s is None: s=i
        if not c and s is not None: segs.append([s,i]); s=None
    while len(segs)>n:  # 가장 가까운 두 덩어리를 합친다 (효과선·작은 조각)
        k=min(range(len(segs)-1),key=lambda i:segs[i+1][0]-segs[i][1]); segs[k:k+2]=[[segs[k][0],segs[k+1][1]]]
    return segs
def comps(m):
    # 8방향으로 이어진 덩어리 번호 매기기
    lab=np.zeros(m.shape,int); h,w=m.shape; n=0
    for y0,x0 in zip(*np.where(m)):
        if lab[y0,x0]: continue
        n+=1; lab[y0,x0]=n; q=deque([(y0,x0)])
        while q:
            y,x=q.popleft()
            for dy in (-1,0,1):
                for dx in (-1,0,1):
                    ny,nx=y+dy,x+dx
                    if 0<=ny<h and 0<=nx<w and m[ny,nx] and not lab[ny,nx]: lab[ny,nx]=n; q.append((ny,nx))
    return lab,n
def split2d(a,n):
    # 2차 시트: 가장 큰 덩어리 n개를 사람으로 보고, 작은 조각(떨어진 라켓 머리·효과선)은 실제 거리가 가장 가까운 사람에게 붙인다
    m=a[...,3]>40; lab,k=comps(m); area=np.bincount(lab.ravel())[1:]
    seeds=sorted(np.argsort(-area)[:n]+1,key=lambda c:np.where(lab==c)[1].mean())
    sp=[np.stack(np.where(lab==c),1)[::7].astype(float) for c in seeds]; own=np.zeros(k+1,int)
    for i,c in enumerate(seeds): own[c]=i
    for c in range(1,k+1):
        if c in seeds: continue
        p=np.stack(np.where(lab==c),1)[::3].astype(float)
        if area[c-1]<12: own[c]=-1; continue   # 티끌은 버림
        own[c]=int(np.argmin([np.sqrt(((p[:,None]-q[None])**2).sum(-1)).min() for q in sp]))
    out=[]
    for i in range(n):
        keep=(own[lab]==i)&m; b=a.copy(); b[...,3]=np.where(keep,b[...,3],0)
        ys,xs=np.where(keep); out.append(b[:,xs.min():xs.max()+1])
    return out
man={}
for name,fn,rows,cols,dirs,pick,href,*opt in SETS:
    mg='m' in opt; a=magenta(Image.open(find(fn))) if mg else alpha_of(Image.open(find(fn))); al=a[...,3]>40
    if mg:  # 왼쪽 이름표 칸(남색·흰색 상자)을 지운다: 맨 왼쪽 덩어리
        nv=(a[...,2]>50)&(a[...,0]<70)&(a[...,1]<80)&(a[...,3]>200)   # 이름표 상자의 남색
        col=nv.sum(axis=0)>a.shape[0]*.3; xs=[x for x in range(int(a.shape[1]*.35)) if col[x]]
        a[:,:(max(xs)+3 if xs else 0),3]=0; al=a[...,3]>40
    def cells(m,n):
        # 칸 나누기: 빈 틈으로 나누고, 라켓이 옆 칸에 닿아 틈이 모자라면 같은 간격 근처에서 그림이 가장 얇은 세로줄로 자른다
        g=groups(m.any(axis=0),n)
        if len(g)==n and not mg: return g
        raw=groups(m.any(axis=0),10**9)
        if len(raw)>=n and mg: return groups(m.any(axis=0),n)
        x0,x1=raw[0][0],raw[-1][1]; w=(x1-x0)/n; den=m.sum(axis=0); cut=[x0]
        for k in range(1,n):
            c=int(x0+k*w); lo,hi=int(c-w*.2),int(c+w*.2); cut.append(lo+int(np.argmin(den[lo:hi])))
        cut.append(x1); return [[cut[i],cut[i+1]] for i in range(n)]
    for r,(y0,y1) in enumerate(groups(al.any(axis=1),rows)):
        d=dirs[r]
        subs=split2d(a[y0:y1],cols) if mg else [a[y0:y1,x0:x1] for x0,x1 in cells(al[y0:y1],cols)]
        for c,sub in enumerate(subs):
            if pick is not None:
                if c not in pick: continue
                d,idx=pick[c]
            else: idx=c
            m=sub[...,3]>40; ys,xs=np.where(m)
            sub=sub[ys.min():ys.max()+1,xs.min():xs.max()+1]; m=sub[...,3]>40; h,w=m.shape
            low=m[int(h*.93):]; fx=float(np.where(low)[1].mean())   # 발 가운데
            sc=REF/href; im=Image.fromarray(sub,'RGBA').resize((max(1,round(w*sc)),max(1,round(h*sc))),Image.LANCZOS)
            key=f'{name}_{d}{idx}'; im.save(os.path.join(OUT,key+'.webp'),'WEBP',quality=78,method=6)
            man[key]=[im.width,im.height,round(fx*sc,1)]; print(key,im.size)
def legs(al,y):
    xs=np.where(al[y])[0]; segs=[]; s=xs[0]; p=xs[0]
    for x in xs[1:]:
        if x>p+3: segs.append((s,p)); s=x
        p=x
    segs.append((s,p)); segs=sorted(segs,key=lambda t:t[1]-t[0])[-2:]; return sorted(segs)
def feet(key,donor,hs=26,ov=6):
    # 원본에서 발목 아래가 잘린 그림: 같은 묶음의 다른 그림에서 발목·신발을 가져와 다리 끝에 이어 붙인다
    T=np.array(Image.open(os.path.join(OUT,key+'.webp')).convert('RGBA')); D=np.array(Image.open(os.path.join(OUT,donor+'.webp')).convert('RGBA'))
    ta=T[...,3]>40; da=D[...,3]>40; h,w=ta.shape; dh=D.shape[0]
    tl=legs(ta,h-2); dl=legs(da,dh-hs)    # 다리 끝(목표)과 기증 그림의 발목 위치
    H=h+hs-ov; pad=20; out=np.zeros((H,w+2*pad,4),np.uint8); out[:h,pad:pad+w]=T
    for (t0,t1),(d0,d1) in zip(tl,dl):
        # 기증 그림의 그 다리 아래 부분(발목~신발)만 잘라 옮긴다
        mid=(d0+d1)//2; half=max(d1-d0,30)
        x0=max(0,mid-half); x1=min(D.shape[1],mid+half); strip=D[dh-hs:,x0:x1].copy()
        other=[s for s in dl if s!=(d0,d1)][0]; oc=(other[0]+other[1])//2
        if oc<mid: strip[:,:max(0,(oc+d0)//2-x0+4)][...,3]=0
        else: strip[:,max(0,(oc+d1)//2-x0-4):][...,3]=0
        dx=pad+(t0+t1)//2-mid; y=h-ov
        for yy in range(hs):
            for xx in range(x1-x0):
                aa=strip[yy,xx,3]
                if aa<10: continue
                X=dx+x0+xx
                if 0<=X<out.shape[1]: out[y+yy,X]=strip[yy,xx] if yy>=ov or out[y+yy,X,3]<200 else out[y+yy,X]
    al=out[...,3]>40; xs=np.where(al.any(0))[0]; out=out[:,xs.min():xs.max()+1]
    low=al[int(H*.93):,xs.min():xs.max()+1]; fx=float(np.where(low)[1].mean())
    im=Image.fromarray(out,'RGBA'); im.save(os.path.join(OUT,key+'.webp'),'WEBP',quality=78,method=6)
    man[key]=[im.width,im.height,round(fx,1)]; print('feet',key,im.size)
# ---------- 3차: 1차 동작을 2차 그림체로 다시 그린 통합 시트 한 장 (5줄) ----------
GRID_FILE='배드민턴_1-9_통합_스프라이트_시트.png'
GRID=[[('idle','F',1),('idle','B',1),('ready','B',4)],[('over','F',5),('over','B',5)],[('smash','F',5),('lift','F',5)],
      [('lift','B',5),('drive','F',4)],[('drive','B',4)]]
FLIP=['over_B1','over_B3','drive_B0','lift_F0','lift_F1','lift_F2','lift_F3','lift_F4','drive_F1','drive_F2','drive_F3'] # 라켓이 왼손에 그려진 칸: 좌우 뒤집기
HEAD=94   # 3차 그림 머리(머리카락) 너비(게임 그림 픽셀). 줄마다 크기가 달라 머리 너비로 맞춘다. 3차는 몸이 더 짧아 2차 머리(78)보다 조금 크게 해 키를 2차와 비슷하게
def headw(s):
    a=s.astype(int); al=a[...,3]>120; d=al&(a[...,:3].max(2)<75); e=d.copy()
    for dy,dx in ((1,0),(-1,0),(0,1),(0,-1),(2,0),(-2,0),(0,2),(0,-2)): e&=np.roll(np.roll(d,dy,0),dx,1)
    e[int(a.shape[0]*.45):]=False; xs=np.where(e.sum(0)>2)[0]; return xs.max()-xs.min()+1 if len(xs) else 0
def unfx(s):
    # 몸에서 떨어진 흰 효과선 지우기
    m=s[...,3]>40; lab,k=comps(m); area=np.bincount(lab.ravel())[1:]; big=np.argmax(area)+1
    for c in range(1,k+1):
        if c!=big and s[lab==c][:,:3].astype(int).min(1).mean()>165: s[lab==c,3]=0
    return s
def num_fix(s):
    # 뒤집은 뒷모습: 등번호 "1"(노랑 상의 안에 둘러싸인 어두운 덩어리)만 다시 뒤집어 바로 세운다
    a=s.astype(int); al=a[...,3]>120
    yel=al&(a[...,0]>170)&(a[...,1]>110)&(a[...,2]<100)&(a[...,0]-a[...,2]>110)
    lab,k=comps(al&(a[...,:3].max(2)<110)); best=None
    for c in range(1,k+1):
        ys,xs=np.where(lab==c); ar=len(xs)
        if ar<25 or ar>900: continue
        y0,y1,x0,x1=ys.min()-3,ys.max()+3,xs.min()-3,xs.max()+3
        if y0<0 or x0<0 or y1>=s.shape[0] or x1>=s.shape[1]: continue
        ring=np.concatenate([yel[y0,x0:x1+1],yel[y1,x0:x1+1],yel[y0:y1+1,x0],yel[y0:y1+1,x1]])
        if ring.mean()>.75 and (best is None or ar>best[0]): best=(ar,y0,y1,x0,x1)
    if best: _,y0,y1,x0,x1=best; s[y0:y1+1,x0:x1+1]=s[y0:y1+1,x0:x1+1][:,::-1].copy()
    return s
try: gpath=find(GRID_FILE)
except FileNotFoundError: gpath=None
if gpath:
    a=magenta(Image.open(gpath)); al=a[...,3]>40; fr={}
    for (y0,y1),row in zip(groups(al.any(axis=1),len(GRID)),GRID):
        subs=iter(split2d(a[y0:y1],sum(c for _,_,c in row)))
        for nm,d,c in row:
            for j in range(c):
                sub=next(subs); m=sub[...,3]>40; ys,xs=np.where(m); fr[f'{nm}_{d}{j}']=unfx(sub[ys.min():ys.max()+1,xs.min():xs.max()+1].copy())
    for k in FLIP:
        fr[k]=fr[k][:,::-1].copy()
        if '_B' in k and k!='over_B1': fr[k]=num_fix(fr[k])
    # 스플릿 스텝 뒷모습: 왼손에 하나 더 그려진 라켓 지우기 (상의 왼쪽 끝보다 왼쪽, 손 위)
    s2=fr['ready_B1']; t=s2.astype(int); yel=(t[...,3]>120)&(t[...,0]>180)&(t[...,1]>120)&(t[...,2]<90)
    ys,xs=np.where(yel); yy,xx=np.mgrid[:s2.shape[0],:s2.shape[1]]; s2[(xx<xs.min()+8)&(yy<ys.max()-35),3]=0
    for nm in dict.fromkeys(k[:-1] for k in fr):
        ks=[k for k in fr if k[:-1]==nm]; sc=HEAD/float(np.median([headw(fr[k]) for k in ks]))
        for k in ks:
            sub=fr[k]; m=sub[...,3]>40; ys,xs=np.where(m); sub=sub[ys.min():ys.max()+1,xs.min():xs.max()+1]; m=sub[...,3]>40; h,w=m.shape
            fx=float(np.where(m[int(h*.93):])[1].mean())
            im=Image.fromarray(sub,'RGBA').resize((max(1,round(w*sc)),max(1,round(h*sc))),Image.LANCZOS)
            im.save(os.path.join(OUT,k+'.webp'),'WEBP',quality=78,method=6); man[k]=[im.width,im.height,round(fx*sc,1)]; print(k,im.size,round(sc,2))
if 'emo_B0' in man: feet('emo_B0','emo_B2'); feet('emo_F0','emo_F2')
# 백핸드(드라이브·리프트): 3차 포핸드 그림을 좌우로 뒤집어 만든다 (뒷모습은 등번호 "1"만 다시 바로 세움) — 2차 그림을 쓰지 않아 그림체가 한 가지로
if gpath:
    for nm in ('drive','lift'):
        for k in [k for k in list(man) if k.startswith(nm+'_')]:
            d,i=k[len(nm)+1],k[len(nm)+2:]; a=np.array(Image.open(os.path.join(OUT,k+'.webp')).convert('RGBA'))[:,::-1].copy()
            if d=='B': a=num_fix(a)
            nk=f'{nm}bh_{d}{i}'; Image.fromarray(a,'RGBA').save(os.path.join(OUT,nk+'.webp'),'WEBP',quality=78,method=6)
            w,h,fx=man[k]; man[nk]=[w,h,round(w-fx,1)]; print(nk)
js='// sprites.js — tools/make_sprites.py 가 만든 선수 그림 위치표: 이름 → [너비, 높이, 발 가운데 x] (사람 키 '+str(REF)+'px 기준)\nconst SPR_REF='+str(REF)+',SPR='+json.dumps(man,separators=(',',':'))+';\n'
open(os.path.join(ROOT,'js','sprites.js'),'w',encoding='utf-8').write(js)
