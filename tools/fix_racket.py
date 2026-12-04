# fix_racket.py — 그림에 함께 그려진 셔틀콕을 지우고, 가려졌던 라켓 머리(타원)를 다시 그린다
import numpy as np,math
from PIL import Image,ImageDraw
def fix(src,dst,box,xmin):
    im=Image.open(src).convert('RGBA'); a=np.array(im).astype(int); h,w=a.shape[:2]; X0,Y0,X1,Y1=box
    yy,xx=np.mgrid[:h,:w]; inb=(xx>=X0)&(xx<X1)&(yy>=Y0)&(yy<Y1)
    lum=a[...,:3].mean(2); al=a[...,3]>120
    dark=al&(lum<95)&(xx>=xmin)&(yy>Y0-45)&(yy<Y1+5)&~inb
    # 바깥쪽 테두리 점만: 투명한 곳과 붙어 있는 어두운 점
    edge=dark&(~np.roll(al,1,0)|~np.roll(al,-1,0)|~np.roll(al,1,1)|~np.roll(al,-1,1))
    Y,X=np.where(edge); X=X.astype(float); Y=Y.astype(float)
    D1=np.stack([X*X,X*Y,Y*Y],1); D2=np.stack([X,Y,np.ones_like(X)],1)
    S1=D1.T@D1;S2=D1.T@D2;S3=D2.T@D2;T=-np.linalg.solve(S3,S2.T);M=S1+S2@T;M=np.array([M[2]/2,-M[1],M[0]/2])
    ev,evec=np.linalg.eig(M);cond=4*evec[0]*evec[2]-evec[1]**2;a1=evec[:,np.where(cond>0)[0][0]].real;A,B,C=a1;Dd,E,F=T@a1
    den=B*B-4*A*C;cx=(2*C*Dd-B*E)/den;cy=(2*A*E-B*Dd)/den
    num=2*(A*E*E+C*Dd*Dd-B*Dd*E+den*F);r=math.sqrt((A-C)**2+B*B)
    ax1=-math.sqrt(num*(A+C+r))/den;ax2=-math.sqrt(num*(A+C-r))/den
    th=0.5*math.atan2(-B,C-A)
    #print('ellipse',round(cx,1),round(cy,1),round(ax1,1),round(ax2,1),round(math.degrees(th),1),len(X))
    fill=a[al&(lum>160)&(xx>=xmin)&(yy>Y0-45)&~inb][:,:3]; gray=tuple(int(v) for v in np.median(fill,0)) if len(fill) else (215,215,220)
    # 크게 그려서 줄이기
    K=6; L=Image.new('RGBA',(w*K,h*K),(0,0,0,0)); d=ImageDraw.Draw(L)
    def pt(t,s=1.0): return (K*(cx+s*ax1*math.cos(t)*math.cos(th)-s*ax2*math.sin(t)*math.sin(th)), K*(cy+s*ax1*math.cos(t)*math.sin(th)+s*ax2*math.sin(t)*math.cos(th)))
    poly=[pt(i/90*2*math.pi) for i in range(90)]
    d.polygon(poly,fill=(50,35,60,255)); d.polygon([pt(i/90*2*math.pi,1-2.3/min(ax1,ax2)) for i in range(90)],fill=gray+(255,))
    M=Image.new('L',L.size,0); md=ImageDraw.Draw(M); md.polygon([pt(i/90*2*math.pi,1-2.6/min(ax1,ax2)) for i in range(90)],fill=255)
    G=Image.new('RGBA',L.size,(0,0,0,0)); gd=ImageDraw.Draw(G)
    for k in range(-60,60): # 줄
        for ang in (th,th+math.pi/2):
            ox,oy=K*(cx+k*2.6*math.cos(ang+math.pi/2)),K*(cy+k*2.6*math.sin(ang+math.pi/2))
            gd.line([(ox-400*math.cos(ang),oy-400*math.sin(ang)),(ox+400*math.cos(ang),oy+400*math.sin(ang))],fill=(150,150,158,255),width=3)
    L.paste(G,(0,0),Image.composite(G,Image.new('RGBA',L.size),M).split()[3])
    L=np.array(L.resize((w,h),Image.LANCZOS)).astype(int)
    out=a.copy()
    out[inb]=np.where(L[inb][:,3:4]>0,L[inb],[0,0,0,0])
    Image.fromarray(out.clip(0,255).astype(np.uint8),'RGBA').save(dst,'WEBP',quality=78,method=6)
