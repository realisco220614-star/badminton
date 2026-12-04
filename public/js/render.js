// render.js — 체육관·코트·네트·셔틀콕·효과 그리기 (위에서 비스듬히 내려다본 세로 코트, 블록 비치발리볼과 같은 구도)
const cv=$('cv');let cx=cv.getContext('2d');
// (흔들림 shake·섬광 flash·가운데 글 msg·효과 fx 는 main.js)
// ---------- 좌표 변환: 먼 쪽(위)일수록 작게 ----------
const PK=.028,KZ=.64,KH=.62; // 원근: 멀수록 줄어드는 정도, 바닥 길이·높이를 화면 세로로 줄이는 비율
let W=0,H=0,S=30,CX=0,CY=0;    // 화면 크기, 1m 의 화면 크기(px), 네트 가운데 바닥의 화면 위치
const kz=x=>1-x*PK,SX=(x,z)=>CX+z*S*kz(x),SY=(x,h)=>CY-x*S*KZ-(h||0)*S*KH*kz(x);
const gp=(x,z,h)=>[SX(x,z),SY(x,h||0)];
function quad(a,b,c2,d,fill,stroke,lw){cx.beginPath();cx.moveTo(...a);cx.lineTo(...b);cx.lineTo(...c2);cx.lineTo(...d);cx.closePath();if(fill){cx.fillStyle=fill;cx.fill();}if(stroke){cx.strokeStyle=stroke;cx.lineWidth=lw||2;cx.stroke();}}
const WALL=CT+2.1; // 체육관 벽(관중석 아래)이 있는 자리
// 화면 맞추기: 코트 전체 + 위쪽 관중석 + 양옆 깃발이 잘리지 않게. 아래는 터치 버튼·시험 패널 자리를 비운다
function resize(){W=innerWidth;H=innerHeight;let d=Math.min(2,devicePixelRatio||1);if(W*H*d*d>2.4e6)d=Math.max(1,Math.floor(Math.sqrt(2.4e6/(W*H))*2)/2); // 고해상도 화면: 픽셀 수를 약 240만 개까지만(0.5 단위로) — 렉 줄이기
  cv.width=W*d;cv.height=H*d;cx.setTransform(d,0,0,d,0,0);
  const top=state==='menu'?18:58,bot=touchOn?(W<H?150:20):18;
  const head=2.4,foot=1.1,h=CT*2*KZ+head+foot; // 화면 세로에 들어가야 할 길이(m 단위): 먼 끝선 위 선수 머리·이름표, 가까운 끝선 뒤 선수 발
  S=Math.min(W/8.6,(H-top-bot)/h);CX=W/2;CY=top+(CT*KZ+head)*S+Math.max(0,(H-top-bot-h*S)/2);joyHome();}
addEventListener('resize',resize);
// 지금 경기하는 두 학교 (메뉴에서는 고른 학교)
const teamsNow=()=>TM.length?TM:[0,1].map(t=>{const s=SCH[cfg.sch[t]],away=t===1&&cfg.sch[0]===cfg.sch[1];return {s,c:away?s.d:s.c,d:away?s.c:s.d};});

// ---------- 체육관 ----------
// 이어 붙이는 무늬(나무 마루·코트 매트): 크기 sc 로 줄여 화면 가운데(ox)에 맞춘다
const pats={};function pat(n,sc,ox){const p=pats[n]||(pats[n]=cx.createPattern(IMG[n],'repeat'));if(p.setTransform)p.setTransform(new DOMMatrix([sc,0,0,sc,ox,0]));return p;}
// 관중석·벽 그림: 벽 아래가 wy 에 오게. 화면이 넓으면 좌우로 뒤집어 이어 붙인다
// 그림 속 현수막 2장·깃발 2장 자리에는 지금 학교의 색·마크·응원 글을 덧그린다 (그림 좌표: 1600×474)
const GYM_BAN=[[80,272,652,120],[868,272,652,120]],GYM_FLAG=[[68,16,112,156],[1420,16,112,156]];
function gymImg(T,wy){const im=IMG.gym,h=Math.max(wy+S*.08,Math.min(wy*1.35,W/3)),sc=h/im.height,w=im.width*sc,y0=wy+S*.08-h;
  for(let i=-Math.ceil((W/2/w)+.5);i<=Math.ceil(W/2/w+.5);i++){const x0=W/2-w/2+i*w,flip=i%2!==0;if(x0>W||x0+w<0)continue;
    cx.save();if(flip){cx.translate(x0+w,0);cx.scale(-1,1);}else cx.translate(x0,0);cx.drawImage(im,0,y0,w,h);cx.restore();
    const X=(sx,sw)=>flip?x0+w-(sx+sw)*sc:x0+sx*sc;
    GYM_BAN.forEach(([bx,by,bw,bh],j)=>{const t=flip?1-j:j,x=X(bx,bw),y=y0+by*sc,ww=bw*sc,hh=bh*sc,em=IMG['emblem'+SCH.indexOf(T[t].s)];
      cx.fillStyle=T[t].c;cx.strokeStyle='#1a1a2a';cx.lineWidth=Math.max(1,hh*.04);cx.fillRect(x,y,ww,hh);cx.strokeRect(x,y,ww,hh);
      cx.fillStyle='#fff';cx.fillRect(x+hh*.14,y+hh*.14,ww-hh*.28,hh*.72);
      const fs=Math.round(hh*.45);cx.font=fs+'px Jua';cx.textAlign='center';cx.textBaseline='middle';const tx=T[t].s.n+' 화이팅!',tw=cx.measureText(tx).width,eh=hh*.66;
      let cxp=x+ww/2;if(imgOk('emblem0')&&tw+eh<ww*.9){cx.drawImage(em,cxp-(tw+eh*1.05)/2,y+hh*.17,eh*.92,eh);cxp+=eh*.5;}
      cx.fillStyle=T[t].d;cx.fillText(tx,cxp,y+hh*.52);});
    GYM_FLAG.forEach(([fx,fy,fw,fh],j)=>{const t=flip?1-j:j,x=X(fx,fw),y=y0+fy*sc,ww=fw*sc,hh=fh*sc,em='emblem'+SCH.indexOf(T[t].s);
      cx.fillStyle=T[t].d;cx.strokeStyle='#1a1a2a';cx.lineWidth=Math.max(1,ww*.04);cx.beginPath();cx.moveTo(x,y);cx.lineTo(x+ww,y);cx.lineTo(x+ww,y+hh*.8);cx.lineTo(x+ww/2,y+hh);cx.lineTo(x,y+hh*.8);cx.closePath();cx.fill();cx.stroke();
      if(imgOk(em)){const ew=ww*.86;cx.drawImage(IMG[em],x+ww*.07,y+hh*.08,ew,ew*1.09);}});}
  cx.fillStyle='rgba(0,0,0,.18)';cx.fillRect(0,wy+S*.08,W,S*.1);}
// 배경(체육관·나무 바닥·코트·선·학교 마크)은 움직이지 않으니 한 번만 그려 두고 매 프레임 한 장으로 붙인다
// 화면 크기·학교·그림 불러오기가 바뀔 때만 다시 그린다 (매 프레임 화면 전체를 여러 번 칠하던 것이 렉의 원인)
const BG=document.createElement('canvas');let BGkey='';
function scene(){const T=teamsNow(),key=[cv.width,cv.height,S,CX,CY,T.map(t=>t.c+t.d+t.s.n).join(),Object.keys(IMG).filter(imgOk).length,document.fonts?document.fonts.status:''].join('|');
  if(key!==BGkey){BGkey=key;BG.width=cv.width;BG.height=cv.height;const real=cx,b=BG.getContext('2d');b.setTransform(cv.width/W,0,0,cv.height/H,0,0);
    for(const k in pats)delete pats[k];cx=b;try{sceneDraw(T);}finally{cx=real;}for(const k in pats)delete pats[k];}
  cx.drawImage(BG,0,0,W,H);}
function sceneDraw(T){const wy=SY(WALL);
  if(imgOk('wood')){cx.fillStyle=pat('wood',S*4/512,CX);cx.fillRect(0,0,W,H);} // 나무 마루 (그림)
  else{cx.fillStyle='#c98f52';cx.fillRect(0,0,W,H); // 나무 마루
  cx.strokeStyle='rgba(90,50,20,.18)';cx.lineWidth=1;for(let z=-9;z<=9;z+=.45){cx.beginPath();cx.moveTo(...gp(WALL,z));cx.lineTo(...gp(-CT-6,z));cx.stroke();} // 마루 판자 줄
  for(let x=-CT-6;x<WALL;x+=1.7){cx.beginPath();for(let z=-9+((x*7)%1.2);z<=9;z+=2.4){cx.moveTo(...gp(x,z));cx.lineTo(...gp(x,z+.05));}cx.stroke();}}
  // 벽과 관중석
  if(imgOk('gym'))gymImg(T,wy);else{
  let g=cx.createLinearGradient(0,0,0,wy);g.addColorStop(0,'#1d2348');g.addColorStop(1,'#33407a');cx.fillStyle=g;cx.fillRect(0,0,W,wy);
  const rowH=S*.42;for(let r=0;r*rowH<wy-S*.9;r++){const y=wy-S*.75-r*rowH;cx.fillStyle=r%2?'#3d4b8a':'#46559a';cx.fillRect(0,y-rowH*.15,W,rowH*.5); // 계단 줄
    for(let i=0;i*S*.36<W+S;i++){const k=(i*37+r*91)%17;if(k<5)continue;const x=i*S*.36+(r%2)*S*.18,c=T[(i+r)%2].c;
      cx.fillStyle=c;cx.fillRect(x-S*.11,y-rowH*.42,S*.22,rowH*.36);cx.fillStyle=SKIN[k%4];cx.beginPath();cx.arc(x,y-rowH*.55,S*.09,0,7);cx.fill();}} // 응원하는 관중
  cx.fillStyle='#e9e2d0';cx.fillRect(0,wy-S*.3,W,S*.3);cx.fillStyle='rgba(0,0,0,.18)';cx.fillRect(0,wy,W,S*.12); // 벽 아래 띠
  // 학교 현수막 (벽에 두 장)
  for(const t of[0,1]){const bw=Math.min(W*.34,S*3.4),bh=S*.62,bx=W/2+(t?1:-1)*(bw/2+S*.4)-bw/2,by=wy-S*.3-bh-S*.12;
    cx.fillStyle=T[t].c;cx.fillRect(bx,by,bw,bh);cx.fillStyle=T[t].d;cx.fillRect(bx,by+bh*.8,bw,bh*.2);
    cx.font=Math.round(bh*.5)+'px Jua';cx.textAlign='center';cx.textBaseline='middle';cx.fillStyle='#fff';cx.fillText(T[t].s.e+' '+T[t].s.n+' 화이팅!',bx+bw/2,by+bh*.42);}}
  // 학교 깃발 (양쪽 옆줄 밖, 자기 팀 쪽)
  for(const t of[0,1])for(let k=0;k<2;k++){const x=(t?1:-1)*(1.8+k*3.2);for(const s of[-1,1]){const zz=Math.min(CW_D+.8,W/2/(S*kz(x))-.55);if(zz<CW_D+.4)continue;const z=s*zz,a=gp(x,z),h=1.05*S*kz(x),w=S*.8*kz(x),em='emblem'+SCH.indexOf(T[t].s);
    if(imgOk(em)){const ew=w*1.25,eh=ew*1.09;cx.fillStyle='rgba(0,0,0,.2)';cx.beginPath();cx.ellipse(a[0],a[1],ew*.45,ew*.14,0,0,7);cx.fill();cx.drawImage(IMG[em],a[0]-ew/2,a[1]-eh,ew,eh);continue;} // 학교 마크 세움판
    cx.fillStyle='rgba(0,0,0,.15)';cx.fillRect(a[0]-w/2+3,a[1]-h+3,w,h);cx.fillStyle=T[t].c;cx.fillRect(a[0]-w/2,a[1]-h,w,h);cx.fillStyle=T[t].d;cx.fillRect(a[0]-w/2,a[1]-h*.22,w,h*.22);
    cx.font=Math.round(S*.4*kz(x))+'px Jua';cx.textAlign='center';cx.textBaseline='middle';cx.fillStyle='#fff';cx.fillText(T[t].s.e,a[0],a[1]-h*.6);}}
  // 코트: 초록 바닥 + 학교 색 살짝
  const m=.35;quad(gp(-CT-m,-CW_D-m),gp(-CT-m,CW_D+m),gp(CT+m,CW_D+m),gp(CT+m,-CW_D-m),imgOk('mat')?pat('mat',S*1.8/512,CX):'#2f8f5b');
  quad(gp(-CT,-CW_D),gp(-CT,CW_D),gp(0,CW_D),gp(0,-CW_D),T[0].c+'22');quad(gp(0,-CW_D),gp(0,CW_D),gp(CT,CW_D),gp(CT,-CW_D),T[1].c+'22');
  courtLines();
  for(const t of[0,1]){const x=(t?1:-1)*(CT+.75);cx.font=Math.round(S*.55*kz(x))+'px Jua';cx.textAlign='center';cx.textBaseline='middle';cx.fillStyle=T[t].d+'aa';cx.fillText(T[t].s.n,SX(x,0),SY(x));}}
// 코트 선 (실제 치수): 바깥 선(복식), 단식 옆선, 앞 서비스 라인, 복식 뒤 서비스 라인, 가운데 선
function courtLines(){cx.strokeStyle='#fff';cx.lineCap='butt';const lw=Math.max(1.6,S*.05),L=(x0,z0,x1,z1)=>{cx.lineWidth=lw*kz((x0+x1)/2);cx.beginPath();cx.moveTo(...gp(x0,z0));cx.lineTo(...gp(x1,z1));cx.stroke();};
  for(const s of[-1,1]){L(-CT,s*CW_D,CT,s*CW_D);L(-CT,s*CW_S,CT,s*CW_S);L(s*CT,-CW_D,s*CT,CW_D);L(s*SSL,-CW_D,s*SSL,CW_D);L(s*(CT-DLS),-CW_D,s*(CT-DLS),CW_D);L(s*SSL,0,s*CT,0);}}
// 네트: 복식 옆선 위 기둥, 그물(윗줄에서 0.76m), 흰 윗줄
// 네트 그림(1000×334): 기둥 가운데 x 43·957, 흰 띠 위 y 70, 기둥 바닥 y 295
function netDraw(){const z0=-CW_D,z1=CW_D;
  cx.fillStyle='rgba(0,0,0,.16)';const g0=gp(-.25,z0),g1=gp(-.25,z1);cx.fillRect(g0[0],g0[1]-S*.06,g1[0]-g0[0],S*.18); // 네트 그림자
  if(imgOk('net')){const a=gp(0,z0,0),b=gp(0,z1,0),t=gp(0,z0,NET),sx=(b[0]-a[0])/914,sy=(a[1]-t[1])/225;cx.drawImage(IMG.net,a[0]-43*sx,a[1]-295*sy,1000*sx,334*sy);return;}
  const t0=gp(0,z0,NET),t1=gp(0,z1,NET),b0=gp(0,z0,NET-NET_D),b1=gp(0,z1,NET-NET_D);
  quad(b0,b1,t1,t0,'rgba(20,20,30,.3)');cx.strokeStyle='rgba(10,10,20,.5)';cx.lineWidth=1;
  for(let z=z0;z<=z1+.01;z+=.22){cx.beginPath();cx.moveTo(...gp(0,z,NET-NET_D));cx.lineTo(...gp(0,z,NET));cx.stroke();}
  for(let y=NET-NET_D;y<=NET;y+=.15){cx.beginPath();cx.moveTo(...gp(0,z0,y));cx.lineTo(...gp(0,z1,y));cx.stroke();}
  cx.fillStyle='#fff';cx.fillRect(t0[0],t0[1]-S*.05,t1[0]-t0[0],S*.1);
  for(const z of[z0,z1]){const a=gp(0,z,0),b=gp(0,z,NET+.05);cx.fillStyle='#5a6070';cx.fillRect(a[0]-S*.07,b[1],S*.14,a[1]-b[1]);cx.fillStyle='#2a2f3a';cx.fillRect(a[0]-S*.16,a[1]-S*.08,S*.32,S*.1);}}

// ---------- 셔틀콕 ----------
// 그림자와 떨어질 자리 ✕ (받을 팀 색)
function drawShadow(){if(state==='menu')return;const k=kz(sh.x),s=Math.max(.35,1-sh.y*.08);
  cx.fillStyle='rgba(0,0,0,.28)';cx.beginPath();cx.ellipse(SX(sh.x,sh.z),SY(sh.x),S*.13*k*s,S*.06*k*s,0,0,7);cx.fill();
  const L=sh.land;if(sh.live&&L&&!L.caught){const t=L.x<0?0:1,m=S*.24*kz(L.x),px=SX(L.x,L.z),py=SY(L.x);cx.lineCap='round';
    cx.strokeStyle='rgba(255,255,255,.85)';cx.lineWidth=6;cx.beginPath();cx.moveTo(px-m,py-m*.55);cx.lineTo(px+m,py+m*.55);cx.moveTo(px+m,py-m*.55);cx.lineTo(px-m,py+m*.55);cx.stroke();
    cx.strokeStyle=teamsNow()[t].d;cx.lineWidth=3;cx.stroke();}}
// 날아간 자국 (스매시는 빨갛게)
function drawTrail(){const tr=sh.trail;if(tr.length<2)return;const red=sh.shot==='smash';
  for(let i=1;i<tr.length;i++){const a=tr[i-1],b=tr[i],f=i/tr.length;cx.strokeStyle=red?'rgba(255,70,50,'+(f*.7)+')':'rgba(255,255,255,'+(f*.5)+')';cx.lineWidth=Math.max(1,S*.07*f*kz(b[0]));cx.lineCap='round';
    cx.beginPath();cx.moveTo(SX(a[0],a[2]),SY(a[0],a[1]));cx.lineTo(SX(b[0],b[2]),SY(b[0],b[1]));cx.stroke();}}
// 셔틀콕: 코르크(빨간 머리)가 날아가는 쪽을 향하고, 흰 깃털 치마가 뒤로 퍼진다. 거의 멈추면 머리가 아래로
function drawShuttle(){if(state==='serve'&&server&&!(server.toss>0)&&sprReady())return; // 서브 기다릴 때는 선수 그림이 셔틀콕을 들고 있다
  const k=kz(sh.x),bx=SX(sh.x,sh.z),by=SY(sh.x,sh.y),r=Math.max(3,S*.09*k*(1+sh.y*.025));
  let ang=Math.PI/2;const sp=Math.hypot(sh.vx,sh.vy,sh.vz);
  if(!sh.held&&sp>.2){const q=.03,ex=SX(sh.x+sh.vx*q,sh.z+sh.vz*q)-bx,ey=SY(sh.x+sh.vx*q,sh.y+sh.vy*q)-by;if(Math.hypot(ex,ey)>.01)ang=Math.atan2(ey,ex);}
  if(imgOk('shuttle')){const sc=r*4.6/200;cx.save();cx.translate(bx,by);cx.rotate(ang-2.11);cx.drawImage(IMG.shuttle,-75*sc,-100*sc,183*sc,200*sc);cx.restore();return;} // 그림: 코르크가 (38,163), 깃털 끝이 (113,37) 쪽
  cx.save();cx.translate(bx,by);cx.rotate(ang); // +x 쪽 = 날아가는 쪽
  cx.fillStyle='#fdfdfb';cx.strokeStyle='rgba(60,60,80,.65)';cx.lineWidth=1;
  cx.beginPath();cx.moveTo(-r*.2,-r*.75);cx.lineTo(-r*3.1,-r*1.7);cx.quadraticCurveTo(-r*3.4,0,-r*3.1,r*1.7);cx.lineTo(-r*.2,r*.75);cx.closePath();cx.fill();cx.stroke();
  cx.strokeStyle='rgba(120,120,140,.55)';for(const f of[-1,-.35,.35,1]){cx.beginPath();cx.moveTo(-r*.3,f*r*.6);cx.lineTo(-r*3.15,f*r*1.55);cx.stroke();} // 깃털 줄
  cx.strokeStyle='#d33';cx.lineWidth=Math.max(1,r*.3);cx.beginPath();cx.moveTo(-r*.55,-r*.8);cx.lineTo(-r*.55,r*.8);cx.stroke(); // 코르크 둘레 띠
  cx.fillStyle='#e8322b';cx.beginPath();cx.arc(0,0,r*.85,-Math.PI/2,Math.PI/2);cx.lineTo(-r*.3,r*.85);cx.lineTo(-r*.3,-r*.85);cx.closePath();cx.fill();
  cx.fillStyle='rgba(255,255,255,.55)';cx.beginPath();cx.arc(r*.2,-r*.3,r*.25,0,7);cx.fill();cx.restore();}

// ---------- 효과 ----------
// k: 'label' 기술 이름 · 'swing' 라켓 휘두른 자국 · 'spark' 네트 위 반짝임(헤어핀) · 'mark' 떨어진 자리 (인/아웃)
function drawFx(f){const bx=SX(f.x,f.z),by=SY(f.x,f.y||0),a=clamp(f.t/f.T,0,1);cx.save();cx.globalAlpha=Math.min(1,a*2);
  if(f.k==='label'){const sz=Math.round(S*.5);cx.font=sz+'px Jua';cx.textAlign='center';cx.textBaseline='middle';cx.lineJoin='round';cx.lineWidth=5;cx.strokeStyle='#2a2350';
    const y=by-S*.6-(1-a)*S*.7;cx.strokeText(f.txt,bx,y);cx.fillStyle=f.c||'#fff';cx.fillText(f.txt,bx,y);}
  else if(f.k==='swing'){cx.strokeStyle=f.c;cx.lineWidth=S*.12*a+1;cx.lineCap='round';cx.beginPath();cx.arc(bx,by,S*.55,f.a0,f.a0+2.2*(1-a*.4));cx.stroke();}
  else if(f.k==='spark'){cx.fillStyle='#fff7a0';for(let i=0;i<7;i++){const an=i*.9+f.t*6,rr=S*(.25+.5*(1-a)),x=bx+Math.cos(an)*rr,y=by+Math.sin(an)*rr*.6,s=S*.09;
      cx.beginPath();cx.moveTo(x,y-s*2);cx.lineTo(x+s*.5,y);cx.lineTo(x,y+s*2);cx.lineTo(x-s*.5,y);cx.closePath();cx.fill();cx.beginPath();cx.moveTo(x-s*2,y);cx.lineTo(x,y+s*.5);cx.lineTo(x+s*2,y);cx.lineTo(x,y-s*.5);cx.closePath();cx.fill();}}
  else if(f.k==='img'){const n=f.n;if(!imgOk(n)){cx.restore();return;}const i=IMG[n],g=f.grow?1+(1-a)*f.grow:1,hh=S*f.s*kz(f.x)*g,ww=hh*i.width/i.height;
    cx.globalAlpha=Math.min(1,a*2.2);cx.translate(bx,by);if(f.rot)cx.rotate(f.rot);cx.drawImage(i,-ww/2,-hh*(f.bot?1:.5),ww,hh);}
  else if(f.k==='mark'){const m=S*.3*kz(f.x);cx.lineWidth=5;cx.lineCap='round';cx.strokeStyle=f.c;
    if(f.ok){cx.beginPath();cx.ellipse(bx,by,m*1.2,m*.6,0,0,7);cx.stroke();}else{cx.beginPath();cx.moveTo(bx-m,by-m*.55);cx.lineTo(bx+m,by+m*.55);cx.moveTo(bx+m,by-m*.55);cx.lineTo(bx-m,by+m*.55);cx.stroke();}}
  cx.restore();}

// ---------- 선수 (코드로 그린 캐릭터 + 라켓) ----------
// 라켓: 흰 틀에 검은 줄. (x,y) 손잡이 끝에서 각도 a(0 = 아래, PI = 위, + = 화면 오른쪽) 쪽으로
function racket(x,y,a,u){const dx=Math.sin(a),dy=Math.cos(a),hx=x+dx*u*.62,hy=y+dy*u*.62;
  cx.strokeStyle='#3a3a44';cx.lineWidth=u*.06;cx.lineCap='round';cx.beginPath();cx.moveTo(x,y);cx.lineTo(x+dx*u*.36,y+dy*u*.36);cx.stroke();
  cx.save();cx.translate(hx,hy);cx.rotate(-a);cx.beginPath();cx.ellipse(0,0,u*.19,u*.25,0,0,7);cx.fillStyle='rgba(255,255,255,.25)';cx.fill();
  cx.save();cx.clip();cx.strokeStyle='rgba(20,20,20,.75)';cx.lineWidth=1;for(let i=-3;i<=3;i++){cx.beginPath();cx.moveTo(i*u*.055,-u*.3);cx.lineTo(i*u*.055,u*.3);cx.stroke();cx.beginPath();cx.moveTo(-u*.3,i*u*.07);cx.lineTo(u*.3,i*u*.07);cx.stroke();}cx.restore();
  cx.strokeStyle='#fff';cx.lineWidth=u*.055;cx.beginPath();cx.ellipse(0,0,u*.19,u*.25,0,0,7);cx.stroke();cx.strokeStyle='rgba(40,40,50,.5)';cx.lineWidth=1;cx.stroke();cx.restore();}
// ---------- 배드민턴 동작: 준비(백스윙) → 맞히기 → 팔로스루 → 다시 준비 자세 ----------
// 각도는 "라켓 든 쪽이 +" 기준 (0 = 아래, PI = 위). ru·rf = 오른팔 위·아래, rk = 라켓, lu·lf = 왼팔, ln = 몸 기울기, cr = 무릎 굽힘, lg = 런지(앞발 내딛기)
const K=(ru,rf,rk,lu,lf,ln,cr,lg)=>({ru,rf,rk,lu,lf,ln,cr,lg});
const BASE={idle:K(.4,1.0,2.2,-.35,-.3,0,0,0),            // 쉬는 자세
  ready:K(.9,2.0,2.6,-.7,-1.3,0,.13,0),                    // 랠리 준비: 무릎 굽히고 라켓을 앞에 세운다
  recv:K(1.5,2.6,3.0,-1.1,-1.8,0,.2,.35)};                 // 서브 받기: 한 발 앞, 라켓을 높이
// b = 백스윙, c = 맞히는 순간, f = 팔로스루, h = (서브) 셔틀콕을 들고 기다리는 자세. ...B = 백핸드
const STROKE={
 over: {b:K(2.3,.7,.2,-2.8,-3.0,-.12,.05,0),c:K(3.0,3.1,3.1,-1.0,-.6,.02,.02,0),f:K(-.7,-.4,-.5,-.4,-.2,.12,.08,0)},     // 오버헤드: 왼손으로 셔틀콕을 가리키고 라켓을 등 뒤로 떨어뜨렸다가 위로 채찍처럼
 smash:{b:K(2.5,.5,0,-2.9,-3.1,-.25,0,0),c:K(2.9,2.8,2.7,-.9,-.4,.05,0,0),f:K(-.5,-.5,-.6,-.3,-.2,.25,.15,0)},           // 점프 스매시: 몸을 활처럼 젖혔다가 아래로 내리꽂기
 drive:{b:K(1.7,2.5,2.8,-1.2,-1.4,-.06,.1,.2),c:K(1.55,1.6,1.6,-.7,-.6,0,.1,.25),f:K(-.6,-1.5,-1.9,-.4,-.3,.08,.1,.15)}, // 드라이브: 옆으로 납작하게
 driveB:{b:K(-.6,-2.1,-2.7,-.5,-.3,.08,.1,.2),c:K(-1.4,-1.6,-1.6,-.4,-.3,0,.1,.25),f:K(1.6,2.3,2.6,-.9,-1.1,-.06,.1,.15)},
 net:  {b:K(1.0,1.4,1.7,-1.9,-1.7,0,.2,1),c:K(1.15,1.7,2.0,-1.9,-1.8,0,.2,1),f:K(1.25,2.0,2.4,-1.8,-1.7,0,.2,.9)},     // 헤어핀: 깊게 런지, 라켓을 앞에 두고 살짝
 netB: {b:K(-1.0,-1.4,-1.7,-1.6,-1.5,0,.2,1),c:K(-1.15,-1.7,-2.0,-1.6,-1.5,0,.2,1),f:K(-1.25,-2.0,-2.4,-1.5,-1.4,0,.2,.9)},
 lift: {b:K(.5,.1,-.2,-1.8,-1.6,0,.25,1),c:K(1.1,1.7,1.9,-1.7,-1.6,0,.22,1),f:K(2.6,2.9,3.0,-1.0,-.8,-.05,.12,.6)},      // 리프트: 런지해서 아래에서 위로 크게
 liftB:{b:K(-.7,-.3,-.2,-1.5,-1.3,0,.25,1),c:K(-1.2,-1.7,-1.9,-1.4,-1.3,0,.22,1),f:K(-2.4,-2.8,-3.0,-.9,-.8,.05,.12,.6)},
 srvL: {h:K(.6,.4,.8,-.45,-.35,0,.05,.3),b:K(.45,.05,-.3,-.9,-1.1,-.05,.08,.3),c:K(.9,1.3,1.5,-.9,-.7,0,.06,.3),f:K(2.4,2.8,3.0,-.6,-.4,.05,.03,.3)},   // 롱 서브: 포핸드 언더핸드
 srvS: {h:K(-.4,-1.0,-.4,-.45,-.35,0,.08,.3),b:K(-.3,-.7,-.05,-.9,-1.1,0,.08,.3),c:K(-.6,-1.3,-1.1,-.9,-.7,0,.08,.3),f:K(-.8,-1.7,-1.8,-.8,-.6,0,.08,.3)}}; // 짧은 서브: 백핸드로 살짝 밀기
// 칠 기술 → 동작
function famOf(key,bh){const f=key==='smash'?'smash':key==='clear'||key==='drop'?'over':key==='drive'||key==='push'?'drive':key==='hairpin'?'net':key==='lift'?'lift':key==='long'?'srvL':key==='short'?'srvS':'drive';
  return bh&&STROKE[f+'B']?f+'B':f;}
// 받을 셔틀콕을 보고 미리 백스윙 (날아올 자리 높이로 기술 짐작)
function prepFam(p){const q=p.plan,k=heightKind(q.y,q.x),bh=(q.z-p.z)*(p.team?-1:1)<-.15;
  return famOf(k==='high'?(Math.abs(q.x)<SMASH_ZONE?'smash':'clear'):k==='mid'?'drive':Math.abs(q.x)<2.6?'hairpin':'lift',bh);}
// 지금 동작: fam = 기술 동작, ph = -1 기본→백스윙(0)→맞히기(1)→팔로스루(2)→기본(3)
function phaseOf(p){
  if(p.pose){const D=p.poseD||.5,q=clamp(1-p.poseT/D,0,1);return {fam:p.pose,ph:q<.08?.5+q/.08*.5:q<.5?1+(q-.08)/.42:2+(q-.5)/.5};}
  if(state==='serve'&&p===server){const lg=p.human?srvLongOf(p):p.srvLong;return {fam:lg?'srvL':'srvS',ph:p.toss>0?-1+clamp(1-p.toss/TOSS,0,1):-1};}
  if(state==='rally'&&p===resp&&sh.live&&sh.lastTeam!==p.team&&p.plan&&!p.ai.leave&&!p.ai.miss){const tau=p.plan.t-sh.t;
    if(tau<.5&&Math.hypot(p.plan.x-p.x,p.plan.z-p.z)<p.reach+.8)return {fam:prepFam(p),ph:-1+clamp(1-tau/.5,0,1)};}
  return null;}
const ease=t=>t*t*(3-2*t),PI3=Math.PI*3;
function frameOf(p,st,base){if(!st)return base;const S=STROKE[st.fam],seq=[S.h||base,S.b,S.c,S.f,base],ph=clamp(st.ph,-1,3),i=Math.min(3,Math.floor(ph+1)),t=ease(ph+1-i),A=seq[i],B=seq[i+1],o={};
  for(const k in A){let d=B[k]-A[k];if(k[0]==='r'||k[0]==='l'&&k!=='lg'){d=(d+PI3)%(2*Math.PI)-Math.PI;}o[k]=A[k]+d*t;}return o;} // 팔·라켓 각도는 가까운 쪽으로 돈다 (오버헤드 팔로스루는 머리 위를 넘어 반대쪽 아래로)
function drawP(p){const T=TM[p.team],k=kz(p.x),u=S*k*.86,bx=SX(p.x,p.z),gy=SY(p.x,0),back=p.team===0,PI=Math.PI,rs=back?1:-1;
  const moving=!!p.run; // 달리기 그림 (main.js 에서 속도를 평균 내 정한다)
  const base=state==='rally'?BASE.ready:state==='serve'?(p===receiver?BASE.recv:p===server?BASE.idle:BASE.ready):BASE.idle;
  const st=phaseOf(p),F=frameOf(p,st,base),fam=st?st.fam:'',ph=st?st.ph:-1;
  const hop=p.split>0?Math.sin(PI*(1-p.split/.22))*.12:0,by=gy-p.y*S*KH*k-hop*u; // 스플릿 스텝: 상대가 치는 순간 살짝 뛴다
  const X=dx=>bx+dx*u,Y=dy=>by-dy*u,OL='rgba(40,25,30,.55)';
  const seg=(x0,y0,x1,y1,w,c)=>{cx.strokeStyle=c;cx.lineWidth=w*u;cx.lineCap='round';cx.beginPath();cx.moveTo(x0,y0);cx.lineTo(x1,y1);cx.stroke();};
  const arm=(sx,sy,a1,a2)=>{const x0=X(sx),y0=Y(sy),x1=x0+Math.sin(a1)*.3*u,y1=y0+Math.cos(a1)*.3*u;return [x0,y0,x1,y1,x1+Math.sin(a2)*.27*u,y1+Math.cos(a2)*.27*u];};
  const limb=(a,w,c1,c2)=>{seg(a[0],a[1],a[2],a[3],w+.06,OL);seg(a[2],a[3],a[4],a[5],w*.85+.06,OL);seg(a[0],a[1],a[2],a[3],w,c1);seg(a[2],a[3],a[4],a[5],w*.85,c2);cx.fillStyle=p.skin;cx.beginPath();cx.arc(a[4],a[5],.07*u,0,7);cx.fill();};
  // 그림자 + 칠 수 있을 때 발밑 고리 (사람 선수만: "지금!")
  cx.fillStyle='rgba(0,0,0,.22)';cx.beginPath();cx.ellipse(bx,gy,u*(.42+F.lg*.12),u*.16,0,0,7);cx.fill();
  if(p.human&&state==='rally'&&sh.lastTeam!==p.team&&!(sh.serve&&receiver&&p!==receiver)&&(canReach(p,.15)||highWait(p)>0&&highWait(p)<.25&&Math.hypot(sh.x-p.x,sh.z-p.z)<p.reach+.4)){cx.strokeStyle='#ffd23f';cx.lineWidth=3;cx.beginPath();cx.ellipse(bx,gy,u*.62,u*.24,0,0,7);cx.stroke();}
  if(sprReady()){drawSpr(p,T,st,fam,ph,bx,by,u,k,back,moving);drawTag(p,T,bx,by-2.55*u,u);return;}
  // 다리: 무릎 굽힘·런지(라켓 쪽 발을 네트 쪽으로 크게)·달리기·점프(스매시는 공중에서 다리 바꾸기)
  const run=Math.sin(p.anim),hip=.74-F.cr-F.lg*.1+(hop?.0:0),sh2=hip+.6,hc=sh2+.36,fw=back?.26:-.16,sc=clamp(ph-.5,0,1);
  for(const s of[-1,1]){const rl=s===rs;let lift=!p.ground?(fam==='smash'?(rl?.3-.24*sc:.06+.24*sc):(s<0?.22:.1)):moving?Math.max(0,run*s)*.16:0;
    let fx2=s*(.15+F.cr*.25+hop*.4),fy=lift;if(p.ground){fx2+=rl?F.lg*.16*rs:-F.lg*.05*rs;fy+=rl?F.lg*fw:-F.lg*fw*.3;}
    const top=[X(s*.12),Y(hip)],ft=[X(fx2),Y(fy)],kn=[(top[0]+ft[0])/2+s*u*(.03+F.cr*.25),(top[1]+ft[1])/2-u*.02];
    seg(top[0],top[1],kn[0],kn[1],.22,OL);seg(kn[0],kn[1],ft[0],ft[1],.19,OL);seg(top[0],top[1],kn[0],kn[1],.17,T.d);seg(kn[0],kn[1],ft[0],ft[1],.14,p.skin);
    cx.fillStyle='#f4f4f4';cx.strokeStyle=OL;cx.lineWidth=1.5;cx.beginPath();cx.ellipse(ft[0]+s*u*.03,ft[1],u*.11,u*.06,0,0,7);cx.fill();cx.stroke();} // 실내화
  // 윗몸: 엉덩이를 축으로 기울인다 (스매시 전 뒤로 젖히고, 친 뒤 앞으로)
  cx.save();cx.translate(bx,Y(hip));cx.rotate(-F.ln*rs);cx.translate(-bx,-Y(hip));
  const rr=(x,y,w,h,r,c)=>{cx.fillStyle=c;cx.strokeStyle=OL;cx.lineWidth=2;cx.beginPath();if(cx.roundRect)cx.roundRect(X(x),Y(y+h),w*u,h*u,r*u);else cx.rect(X(x),Y(y+h),w*u,h*u);cx.fill();cx.stroke();};
  rr(-.28,hip-.12,.56,.25,.08,T.d);rr(-.3,hip+.05,.6,sh2-hip+.02,.14,T.c); // 반바지·상의
  cx.fillStyle='rgba(255,255,255,.85)';cx.fillRect(X(-.3),Y(hip+.22),.6*u,.05*u);
  if(back){cx.font=Math.round(u*.34)+'px Jua';cx.textAlign='center';cx.textBaseline='middle';cx.lineWidth=3;cx.strokeStyle='rgba(255,255,255,.9)';cx.strokeText(p.human?p.num:'★',bx,Y(hip+.38));cx.fillStyle=T.d;cx.fillText(p.human?p.num:'★',bx,Y(hip+.38));}
  // 오른팔 + 라켓. 휘두르는 동안 지나간 라켓 자리를 흐리게 남긴다
  const ra=f=>arm(.28*rs,sh2-.06,f.ru*rs,f.rf*rs),R0=ra(F),up=Math.abs(F.ru)>2.1;
  const drawRight=()=>{if(st&&ph>.55&&ph<2.1)for(const [d,al] of[[.32,.12],[.16,.25]]){const G2=frameOf(p,{fam,ph:ph-d},base),g=ra(G2);cx.globalAlpha=al;racket(g[4],g[5],G2.rk*rs,u);cx.globalAlpha=1;}
    limb(R0,.13,T.c,p.skin);racket(R0[4],R0[5],F.rk*rs,u);};
  if(!up)drawRight();limb(arm(-.28*rs,sh2-.06,F.lu*rs,F.lf*rs),.13,T.c,p.skin);
  // 머리
  const hx=bx,hy=Y(hc),R=.33*u;cx.fillStyle=OL;cx.beginPath();cx.arc(hx,hy,R+2,0,7);cx.fill();cx.fillStyle=p.skin;cx.beginPath();cx.arc(hx,hy,R,0,7);cx.fill();
  cx.fillStyle=T.s.hair;if(back){cx.beginPath();cx.arc(hx,hy,R,PI*.95,PI*2.05);cx.lineTo(hx+R*.9,hy+R*.4);cx.lineTo(hx-R*.9,hy+R*.4);cx.closePath();cx.fill();}
  else{cx.beginPath();cx.arc(hx,hy,R,PI*1.02,PI*1.98);cx.lineTo(hx+R,hy-R*.05);cx.lineTo(hx-R,hy-R*.05);cx.closePath();cx.fill();
    cx.fillStyle='#2a1a1a';for(const s of[-1,1]){cx.beginPath();cx.ellipse(hx+s*R*.36,hy+R*.24,R*.09,R*.14,0,0,7);cx.fill();}
    cx.strokeStyle='#8a3030';cx.lineWidth=1.8;cx.beginPath();if(fam==='smash'&&ph>.5)cx.arc(hx,hy+R*.56,R*.14,0,PI);else{cx.moveTo(hx-R*.12,hy+R*.56);cx.lineTo(hx+R*.12,hy+R*.53);}cx.stroke();}
  cx.strokeStyle=T.c;cx.lineWidth=R*.2;cx.beginPath();cx.arc(hx,hy,R*.98,PI*1.12,PI*1.88);cx.stroke(); // 학교 색 머리띠
  if(up)drawRight();
  if(fam==='smash'&&ph>.6&&ph<1.7){cx.strokeStyle='rgba(255,90,60,'+(.85*(1.7-ph))+')';cx.lineWidth=u*.1;cx.beginPath();cx.arc(X(.1*rs),Y(sh2),u*.9,rs>0?PI*1.2:PI*1.8,rs>0?PI*1.95:PI*1.05,rs<0);cx.stroke();}
  cx.restore();
  drawTag(p,T,bx,by-(hc+.62+(up?.5:0))*u,u);}
// 이름표 + 머리 위 글: 기술 이름(친 직후) 또는 안내
function drawTag(p,T,bx,ty,u){
  const lb=p.human?p.name:'🤖';cx.font=Math.round(u*(p.human?.36:.3))+'px Jua';cx.textAlign='center';cx.textBaseline='middle';const wd=cx.measureText(lb).width+u*.3;
  cx.fillStyle=p.human?T.d:'rgba(30,25,70,.5)';cx.beginPath();if(cx.roundRect)cx.roundRect(bx-wd/2,ty-u*.22,wd,u*.44,u*.2);else cx.rect(bx-wd/2,ty-u*.22,wd,u*.44);cx.fill();cx.fillStyle='#fff';cx.fillText(lb,bx,ty);
  let txt='',col='#ffd23f';if(p.labelT>0){txt=p.label;col='#fff';}else if(p.human)txt=hint(p);
  if(txt){const b=p.labelT>0?(.9-p.labelT)*.5*u:Math.abs(Math.sin(performance.now()/160))*.1*u,fs=Math.round(Math.max(12,u*(p.labelT>0?.46:.32)));
    cx.font=fs+'px Jua';const w=cx.measureText(txt).width,tx2=clamp(bx,w/2+6,W-w/2-6);cx.lineWidth=4;cx.lineJoin='round';cx.strokeStyle='#2a2350';
    cx.strokeText(txt,tx2,ty-u*.5-b);cx.fillStyle=col;cx.fillText(txt,tx2,ty-u*.5-b);}}
// ---------- 선수 그림(스프라이트) ----------
// 동작 → 그림 묶음과 칸. 앞모습(F, 위 팀)·뒷모습(B, 아래 팀). 없는 그림은 비슷한 그림으로 대신한다
//   백핸드 리프트·헤어핀은 포핸드를 좌우로 뒤집는다 · 점수가 나면 기쁨/아쉬움, 놓치면 깜짝 (감정 표현)
//   단계 ph: -1 기본 → 0 백스윙 → 1 맞히기 → 2 팔로스루 → 3 기본. 칸이 바뀌는 ph 경계
const SPR_STEP={over:[-.5,0,.6,1.4,2.2,2.85],smash:[-.6,-.2,.4,.95,1.7,2.7],lift:[-.5,0,.6,1.4,2.2,2.85],drive:[-.5,.3,.85,1.6,2.6],drivebh:[-.5,.3,.85,1.6,2.6],
  net:[-.6,0,.9,1.8,2.7],srvL:[-1.01,-.4,.6,1.4,2.6],srvS:[-1.01,-.4,.6,1.4,2.6]};
const SPR_SET={over:'over',smash:'smash',drive:'drive',driveB:'drivebh',net:'net',netB:'net',lift:'lift',liftB:'lift',srvL:'srvL',srvS:'srvS'}; // 동작 → 그림 묶음 (netB·liftB 는 뒤집기)
function sprBase(p,back,moving){const v=back?'B':'F';
  if(p.emoT>0)return ['emo_'+v+p.emo,false];
  if(state==='rally'){if(p.split>.11)return ['ready_'+v+'1',false];if(p.split>0)return ['ready_'+v+'2',false];
    if(moving)return ['ready_'+v+'3',p.face<0];return ['ready_'+v+'0',false];}
  if(state==='serve')return ['ready_'+v+'0',false]; // 서브 기다리기: 모두 준비 자세
  return ['idle_'+v+'0',false];}
function sprPick(p,st,fam,ph,back,moving){const v=back?'B':'F',set=SPR_SET[fam],steps=SPR_STEP[set],flip=fam==='netB'||fam==='liftB';
  if(st&&steps&&ph>=steps[0]&&ph<steps[steps.length-1]){let i=0;while(i<steps.length-2&&ph>=steps[i+1])i++;return [set+'_'+v+i,flip];}
  return sprBase(p,back,moving);}
function drawSpr(p,T,st,fam,ph,bx,by,u,k,back,moving){const [key,flip]=sprPick(p,st,fam,ph,back,moving),m=SPR[key],im=sprTint(key,T.c,T.d),sc=1.85*S*k/SPR_REF,w=m[0]*sc,h=m[1]*sc,ax=m[2]*sc;
  cx.save();if(flip){cx.translate(bx,0);cx.scale(-1,1);cx.translate(-bx,0);}cx.drawImage(im,bx-ax,by-h,w,h);cx.restore();
  if(fam==='smash'&&ph>.6&&ph<1.5){cx.strokeStyle='rgba(255,90,60,'+(.8*(1.5-ph))+')';cx.lineWidth=u*.1;cx.lineCap='round';cx.beginPath();cx.arc(bx,by-1.9*u,u*1.1,Math.PI*1.15,Math.PI*1.85);cx.stroke();}}

// 사람 선수 머리 위 안내: 서브 방법, 셔틀콕이 오면 높이에 따라 칠 수 있는 기술
function hint(p){const m=cfg.inp[p.num],mb=m==='mb',tc=touchOn&&m==='arrows',ar=tc?['짧게','']:m==='wasd'?(p.team?['S','W']:['W','S']):p.team?['↓','↑']:['↑','↓']; // [네트 쪽, 뒤쪽] (화면 버튼이면 '짧게' 버튼)
  if(state==='serve'&&p===server&&tc)return '▼ 서브(허리 아래)! 짧게 = 짧은 서브 · 치기 = 롱 서브';
  if(state==='serve'&&p===server)return mb?'▼ 서브(허리 아래)! 살짝 = 짧게 · 세게 = 길게':'▼ 서브(허리 아래)! 치기 = 짧게 · '+ar[1]+'+치기 = 길게';
  if(state==='serve'&&p===receiver)return '▼ 받을 준비! 서브가 오면 쳐요';
  if(state==='rally'&&sh.serve&&receiver&&p!==receiver&&p.team===receiver.team)return '✋ 서브는 '+receiver.name+'가 받아요';
  if(state!=='rally'||p!==resp||!sh.live||sh.lastTeam===p.team||!p.plan)return '';
  const k=heightKind(p.plan.y,p.plan.x),deep=Math.abs(p.plan.x)>SMASH_ZONE;
  if(k==='high')return mb?(deep?'▼ 높은 공: 세게 = 클리어 · 살짝 = 드롭':'▼ 높은 공: 세게 = 스매시 · 살짝 = 드롭'):deep?'▼ 높은 공: 치기 = 클리어 · '+ar[0]+' = 드롭':'▼ 높은 공: 치기 = 스매시 · '+ar[0]+' = 드롭';
  if(k==='mid')return mb?'▼ 세게 = 드라이브 · 살짝 = 푸시':'▼ 치기 = 드라이브 · '+ar[0]+' = 푸시';
  return mb?'▼ 낮은 공: 세게 = 리프트 · 살짝 = 헤어핀':'▼ 낮은 공: 치기 = 리프트 · '+ar[0]+' = 헤어핀';}
// 사람 선수의 추천 자리: 바닥에 반투명 발자국 (복식에서 받을 사람이 아닐 때)
function footprints(){if(state!=='rally')return;for(const p of P){if(!p.human||p===resp||!partnerOf(p))continue;const g=spotFor(p);if(Math.hypot(g.x-p.x,g.z-p.z)<.5)continue;
  const k=kz(g.x),c=TM[p.team].c;cx.save();cx.globalAlpha=.45+.2*Math.sin(performance.now()/250);cx.fillStyle=c;
  for(const s of[-1,1]){const fx2=SX(g.x,g.z+s*.12),fy=SY(g.x+(s>0?.08:-.08));cx.beginPath();cx.ellipse(fx2,fy,S*.07*k,S*.13*k*KZ,0,0,7);cx.fill();}
  cx.font=Math.round(S*.26*k)+'px Jua';cx.textAlign='center';cx.fillStyle='#fff';cx.fillText(p.name+' 자리',SX(g.x,g.z),SY(g.x)+S*.32*k);cx.restore();}}
// 서브 때: 서버가 선 서비스 구역과 넣어야 할 대각선 서비스 구역을 표시
function serveGuide(){if(state!=='serve'||!server)return;const B=serviceBox(),a=.25+.15*Math.sin(performance.now()/200);
  quad(gp(B.x0,B.z0),gp(B.x0,B.z1),gp(B.x1,B.z1),gp(B.x1,B.z0),'rgba(255,230,80,'+a+')','#ffd23f',2);
  const p=server,bx=SX(p.x,p.z),by=SY(p.x,0)-S*kz(p.x)*2.9,b=Math.abs(Math.sin(performance.now()/180))*S*.15; // 서버 위 화살표
  cx.fillStyle='#ffd23f';cx.strokeStyle='#2a2350';cx.lineWidth=2;cx.beginPath();cx.moveTo(bx,by+b);cx.lineTo(bx-S*.18,by-S*.22+b);cx.lineTo(bx+S*.18,by-S*.22+b);cx.closePath();cx.fill();cx.stroke();}
function draw(){cx.save();if(shake>0)cx.translate(rnd(-1,1)*shake*30,rnd(-1,1)*shake*30);cx.clearRect(-50,-50,W+100,H+100);scene();
  if(state==='menu'){netDraw();cx.restore();return;}
  serveGuide();footprints();drawShadow();
  for(const f of fx)if(f.k==='mark')drawFx(f);
  // 먼 쪽(위)부터 그린다. 네트는 x=0 자리에
  const items=P.map(p=>({x:p.x,d:()=>drawP(p)}));items.push({x:sh.x-.001,d:()=>{drawTrail();drawShuttle();}});
  for(const q of parts)items.push({x:q.x,d:()=>{cx.fillStyle=q.c;cx.fillRect(SX(q.x,q.z)-3,SY(q.x,q.y)-3,6,6);}});
  items.sort((a,b)=>b.x-a.x);let netDone=false;for(const o of items){if(!netDone&&o.x<0){netDraw();netDone=true;}o.d();}if(!netDone)netDraw();
  for(const f of fx)if(f.k!=='mark')drawFx(f);
  if(flash>0){cx.fillStyle='rgba(255,40,30,'+(flash*.75)+')';cx.fillRect(-50,-50,W+100,H+100);} // 스매시 빨간 섬광
  if(msgT>0&&msg){cx.font=Math.round(Math.min(S*.8,W/13))+'px Jua';cx.textAlign='center';cx.textBaseline='middle';cx.lineJoin='round';cx.lineWidth=7;
    cx.globalAlpha=Math.min(1,msgT*3);cx.strokeStyle='#2a2350';cx.strokeText(msg,W/2,SY(0,4.6));cx.fillStyle='#fff';cx.fillText(msg,W/2,SY(0,4.6));cx.globalAlpha=1;}
  cx.restore();}
