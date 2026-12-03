# make_assets.py — 챗GPT로 만든 원본 그림을 게임용 그림(public/img/*.webp)으로 바꾼다
# 마젠타·흰 배경 지우기, 칸 나누기, 크기 줄이기.  사용: python3 tools/make_assets.py <원본 폴더>
import sys, os
import numpy as np
from PIL import Image
from collections import deque
SRC=sys.argv[1]; OUT=os.path.join(os.path.dirname(__file__),'..','public','img')
os.makedirs(OUT,exist_ok=True)
def load(n):
    for e in ('webp','png','jpg'):
        p=os.path.join(SRC,f'{n}.{e}')
        if os.path.exists(p): return Image.open(p).convert('RGBA')
    raise FileNotFoundError(n)
def key_magenta(im):
    a=np.array(im).astype(float); r,g,b=a[...,0],a[...,1],a[...,2]
    m=np.minimum(r,b)-g                                  # 마젠타 정도
    al=np.clip(1-(m-40)/(140-40),0,1); al=np.where((r>g)&(b>g),al,1)
    lim=g+(np.minimum(r,b)-g)*al                          # 가장자리 분홍빛 빼기
    a[...,0]=np.where(al<1,np.minimum(r,lim+20),r); a[...,2]=np.where(al<1,np.minimum(b,lim+20),b)
    a[...,3]=a[...,3]*al; return Image.fromarray(a.clip(0,255).astype(np.uint8),'RGBA')
def key_white_border(im,th=232):
    a=np.array(im); bg=(a[...,:3].min(axis=2)>th)|(a[...,3]<20); h,w=bg.shape; m=np.zeros_like(bg); q=deque()
    for x in range(w):
        for y in (0,h-1):
            if bg[y,x] and not m[y,x]: m[y,x]=1; q.append((y,x))
    for y in range(h):
        for x in (0,w-1):
            if bg[y,x] and not m[y,x]: m[y,x]=1; q.append((y,x))
    while q:
        y,x=q.popleft()
        for ny,nx in ((y+1,x),(y-1,x),(y,x+1),(y,x-1)):
            if 0<=ny<h and 0<=nx<w and bg[ny,nx] and not m[ny,nx]: m[ny,nx]=1; q.append((ny,nx))
    a[...,3]=np.where(m,0,a[...,3]); return Image.fromarray(a,'RGBA')
def split(im,minw=40):
    a=np.array(im)[...,3]>16; cols=a.any(axis=0); segs=[]; s=None
    for x,c in enumerate(list(cols)+[False]):
        if c and s is None: s=x
        if not c and s is not None:
            if x-s>=minw: segs.append((s,x))
            s=None
    return [im.crop((s0,0,s1,im.height)).crop(im.crop((s0,0,s1,im.height)).getbbox()) for s0,s1 in segs]
def save(im,name,maxw=None,maxh=None,q=86):
    if maxw and im.width>maxw: im=im.resize((maxw,round(im.height*maxw/im.width)),Image.LANCZOS)
    if maxh and im.height>maxh: im=im.resize((round(im.width*maxh/im.height),maxh),Image.LANCZOS)
    im.save(os.path.join(OUT,name+'.webp'),'WEBP',quality=q,method=6); print(name,im.size)
# 제목 로고
lg=key_magenta(load(5)); save(lg.crop(lg.getbbox()),'logo',maxw=900)
# 학교 마크 4개 (번개고·거목고·날개고·불꽃고 순서)
for i,e in enumerate(split(key_magenta(load(6)))): save(e,f'emblem{i}',maxh=220)
# 체육관 관중석·벽 (아래 나무 바닥 줄은 잘라낸다)
save(load(7).convert('RGB').crop((0,0,2000,592)),'gym',maxw=1600,q=82)
# 나무 바닥·코트 매트 (이어 붙이는 무늬)
save(load(8).convert('RGB'),'wood',maxw=512,q=80); save(load(9).convert('RGB'),'mat',maxw=512,q=80)
# 네트: 바깥 흰 배경 + 그물 칸 사이 흰색을 지운다 (위 흰 띠는 남긴다)
n=key_white_border(load(11)); a=np.array(n); reg=a[190:432,128:1872]; wht=reg[...,:3].min(axis=2)>205; reg[...,3]=np.where(wht,0,reg[...,3]); a[190:432,128:1872]=reg
n=Image.fromarray(a,'RGBA'); print('net bbox',n.getbbox()); save(n,'net',maxw=1000)
# 효과: 그림자·터짐·먼지·속도선·셔틀콕·날아가는 셔틀콕·스매시 임팩트
fx=split(key_white_border(load(3)))
for nm,im in zip(['fx_shadow','fx_burst','fx_dust','fx_lines','shuttle','fx_flyshuttle','fx_impact'],fx): save(im,nm,maxh=200)
