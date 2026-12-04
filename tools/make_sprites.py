# make_sprites.py — 선수 동작 시트를 칸별 그림(public/img/p/*.webp)과 위치표(public/js/sprites.js)로 만든다
# 시트마다 사람 키(그림 픽셀)를 맞춰 모든 칸이 같은 비율이 되게 하고, 발 가운데·바닥을 기준점으로 적는다
#   사용: python3 tools/make_sprites.py <시트 폴더>
import sys, os, json
import numpy as np
from PIL import Image
from collections import deque
SRC=sys.argv[1]; ROOT=os.path.join(os.path.dirname(__file__),'..','public'); OUT=os.path.join(ROOT,'img','p'); os.makedirs(OUT,exist_ok=True)
REF=240   # 게임 그림의 사람 키(픽셀)
# 이름, 파일, 줄 수, 칸 수, 줄별 방향(F 앞모습/B 뒷모습/None 안 씀), 칸별 사용(None 이면 모두), 시트의 사람 키(픽셀, 원본)
SETS=[
 ('idle', 'a_clean_png_style_character_turnaround_on_a_transp.png',1,3,['F'],{0:('F',0),2:('B',0)},709),
 ('over', 'a_clean_anime_style_sprite_sequence_on_a_transpare.png',1,5,['F'],None,512),
 ('over', 'a_clean_transparent_background_sprite_sheet_style.png',1,5,['B'],None,484),
 ('smash','a_clean_png_illustration_sprite_sheet_on_a_transpa.png',1,5,['F'],None,493),
 ('lift', 'a_clean_high_resolution_comic_anime_style_illustr.png',2,5,['F','B'],None,326),
 ('drive','a_clean_png_style_sprite_sheet_on_transparent_chec.png',2,4,['F','B'],None,330),
 ('ready','a_clean_transparent_png_sprite_sheet_with_four_sid.png',1,4,['B'],None,551),
]
def find(n):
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
def groups(mask1d,n):
    segs=[]; s=None
    for i,c in enumerate(list(mask1d)+[False]):
        if c and s is None: s=i
        if not c and s is not None: segs.append([s,i]); s=None
    while len(segs)>n:  # 가장 가까운 두 덩어리를 합친다 (효과선·작은 조각)
        k=min(range(len(segs)-1),key=lambda i:segs[i+1][0]-segs[i][1]); segs[k:k+2]=[[segs[k][0],segs[k+1][1]]]
    return segs
man={}
for name,fn,rows,cols,dirs,pick,href in SETS:
    a=alpha_of(Image.open(find(fn))); al=a[...,3]>40
    for r,(y0,y1) in enumerate(groups(al.any(axis=1),rows)):
        d=dirs[r]
        for c,(x0,x1) in enumerate(groups(al[y0:y1].any(axis=0),cols)):
            if pick is not None:
                if c not in pick: continue
                d,idx=pick[c]
            else: idx=c
            sub=a[y0:y1,x0:x1]; m=sub[...,3]>40; ys,xs=np.where(m)
            sub=sub[ys.min():ys.max()+1,xs.min():xs.max()+1]; m=sub[...,3]>40; h,w=m.shape
            low=m[int(h*.93):]; fx=float(np.where(low)[1].mean())   # 발 가운데
            sc=REF/href; im=Image.fromarray(sub,'RGBA').resize((max(1,round(w*sc)),max(1,round(h*sc))),Image.LANCZOS)
            key=f'{name}_{d}{idx}'; im.save(os.path.join(OUT,key+'.webp'),'WEBP',quality=78,method=6)
            man[key]=[im.width,im.height,round(fx*sc,1)]; print(key,im.size)
js='// sprites.js — tools/make_sprites.py 가 만든 선수 그림 위치표: 이름 → [너비, 높이, 발 가운데 x] (사람 키 '+str(REF)+'px 기준)\nconst SPR_REF='+str(REF)+',SPR='+json.dumps(man,separators=(',',':'))+';\n'
open(os.path.join(ROOT,'js','sprites.js'),'w',encoding='utf-8').write(js)
