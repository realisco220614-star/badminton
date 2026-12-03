// render.js — 체육관·코트·네트·셔틀콕·효과 그리기 (위에서 비스듬히 내려다본 세로 코트, 블록 비치발리볼과 같은 구도)
const cv=$('cv');let cx=cv.getContext('2d');
let shake=0,flash=0,msg='',msgT=0;const fx=[];
const say=(t,s)=>{msg=t;msgT=s;};
// ---------- 좌표 변환: 먼 쪽(위)일수록 작게 ----------
const PK=.028,KZ=.82,KH=.62; // 원근: 멀수록 줄어드는 정도, 바닥 길이·높이를 화면 세로로 줄이는 비율
let W=0,H=0,S=30,CX=0,CY=0;    // 화면 크기, 1m 의 화면 크기(px), 네트 가운데 바닥의 화면 위치
const kz=x=>1-x*PK,SX=(x,z)=>CX+z*S*kz(x),SY=(x,h)=>CY-x*S*KZ-(h||0)*S*KH*kz(x);
const gp=(x,z,h)=>[SX(x,z),SY(x,h||0)];
function quad(a,b,c2,d,fill,stroke,lw){cx.beginPath();cx.moveTo(...a);cx.lineTo(...b);cx.lineTo(...c2);cx.lineTo(...d);cx.closePath();if(fill){cx.fillStyle=fill;cx.fill();}if(stroke){cx.strokeStyle=stroke;cx.lineWidth=lw||2;cx.stroke();}}
const WALL=CT+2.1; // 체육관 벽(관중석 아래)이 있는 자리
// 화면 맞추기: 코트 전체 + 위쪽 관중석 + 양옆 깃발이 잘리지 않게. 아래는 터치 버튼·시험 패널 자리를 비운다
function resize(){const d=Math.min(2,devicePixelRatio||1);W=innerWidth;H=innerHeight;cv.width=W*d;cv.height=H*d;cx.setTransform(d,0,0,d,0,0);
  const panel=$('demo'),top=state==='menu'?18:58,bot=panel&&!panel.classList.contains('hide')?panel.offsetHeight+10:touchOn?(W<H?150:20):18;
  const head=2.9,foot=1.2,h=CT*2*KZ+head+foot; // 화면 세로에 들어가야 할 길이(m 단위)
  S=Math.min(W/9.9,(H-top-bot)/h);CX=W/2;CY=top+(CT*KZ+head)*S+Math.max(0,(H-top-bot-h*S)/2);joyHome();}
addEventListener('resize',resize);
// 지금 경기하는 두 학교 (메뉴에서는 고른 학교)
const teamsNow=()=>TM.length?TM:[0,1].map(t=>{const s=SCH[cfg.sch[t]],away=t===1&&cfg.sch[0]===cfg.sch[1];return {s,c:away?s.d:s.c,d:away?s.c:s.d};});

// ---------- 체육관 ----------
function scene(){const T=teamsNow(),wy=SY(WALL);
  cx.fillStyle='#c98f52';cx.fillRect(0,0,W,H); // 나무 마루
  cx.strokeStyle='rgba(90,50,20,.18)';cx.lineWidth=1;for(let z=-9;z<=9;z+=.45){cx.beginPath();cx.moveTo(...gp(WALL,z));cx.lineTo(...gp(-CT-6,z));cx.stroke();} // 마루 판자 줄
  for(let x=-CT-6;x<WALL;x+=1.7){cx.beginPath();for(let z=-9+((x*7)%1.2);z<=9;z+=2.4){cx.moveTo(...gp(x,z));cx.lineTo(...gp(x,z+.05));}cx.stroke();}
  // 벽과 관중석
  let g=cx.createLinearGradient(0,0,0,wy);g.addColorStop(0,'#1d2348');g.addColorStop(1,'#33407a');cx.fillStyle=g;cx.fillRect(0,0,W,wy);
  const rowH=S*.42;for(let r=0;r*rowH<wy-S*.9;r++){const y=wy-S*.75-r*rowH;cx.fillStyle=r%2?'#3d4b8a':'#46559a';cx.fillRect(0,y-rowH*.15,W,rowH*.5); // 계단 줄
    for(let i=0;i*S*.36<W+S;i++){const k=(i*37+r*91)%17;if(k<5)continue;const x=i*S*.36+(r%2)*S*.18,c=T[(i+r)%2].c;
      cx.fillStyle=c;cx.fillRect(x-S*.11,y-rowH*.42,S*.22,rowH*.36);cx.fillStyle=SKIN[k%4];cx.beginPath();cx.arc(x,y-rowH*.55,S*.09,0,7);cx.fill();}} // 응원하는 관중
  cx.fillStyle='#e9e2d0';cx.fillRect(0,wy-S*.3,W,S*.3);cx.fillStyle='rgba(0,0,0,.18)';cx.fillRect(0,wy,W,S*.12); // 벽 아래 띠
  // 학교 현수막 (벽에 두 장)
  for(const t of[0,1]){const bw=Math.min(W*.34,S*3.4),bh=S*.62,bx=W/2+(t?1:-1)*(bw/2+S*.4)-bw/2,by=wy-S*.3-bh-S*.12;
    cx.fillStyle=T[t].c;cx.fillRect(bx,by,bw,bh);cx.fillStyle=T[t].d;cx.fillRect(bx,by+bh*.8,bw,bh*.2);
    cx.font=Math.round(bh*.5)+'px Jua';cx.textAlign='center';cx.textBaseline='middle';cx.fillStyle='#fff';cx.fillText(T[t].s.e+' '+T[t].s.n+' 화이팅!',bx+bw/2,by+bh*.42);}
  // 학교 깃발 (양쪽 옆줄 밖, 자기 팀 쪽)
  for(const t of[0,1])for(let k=0;k<2;k++){const x=(t?1:-1)*(1.8+k*3.2);for(const s of[-1,1]){const z=s*(CW_D+.8),a=gp(x,z),h=1.05*S*kz(x),w=S*.8*kz(x);
    cx.fillStyle='rgba(0,0,0,.15)';cx.fillRect(a[0]-w/2+3,a[1]-h+3,w,h);cx.fillStyle=T[t].c;cx.fillRect(a[0]-w/2,a[1]-h,w,h);cx.fillStyle=T[t].d;cx.fillRect(a[0]-w/2,a[1]-h*.22,w,h*.22);
    cx.font=Math.round(S*.4*kz(x))+'px Jua';cx.textAlign='center';cx.textBaseline='middle';cx.fillStyle='#fff';cx.fillText(T[t].s.e,a[0],a[1]-h*.6);}}
  // 코트: 초록 바닥 + 학교 색 살짝
  const m=.35;quad(gp(-CT-m,-CW_D-m),gp(-CT-m,CW_D+m),gp(CT+m,CW_D+m),gp(CT+m,-CW_D-m),'#2f8f5b');
  quad(gp(-CT,-CW_D),gp(-CT,CW_D),gp(0,CW_D),gp(0,-CW_D),T[0].c+'22');quad(gp(0,-CW_D),gp(0,CW_D),gp(CT,CW_D),gp(CT,-CW_D),T[1].c+'22');
  courtLines();
  for(const t of[0,1]){const x=(t?1:-1)*(CT+.75);cx.font=Math.round(S*.55*kz(x))+'px Jua';cx.textAlign='center';cx.textBaseline='middle';cx.fillStyle=T[t].d+'aa';cx.fillText(T[t].s.n,SX(x,0),SY(x));}}
// 코트 선 (실제 치수): 바깥 선(복식), 단식 옆선, 앞 서비스 라인, 복식 뒤 서비스 라인, 가운데 선
function courtLines(){cx.strokeStyle='#fff';cx.lineCap='butt';const lw=Math.max(1.6,S*.05),L=(x0,z0,x1,z1)=>{cx.lineWidth=lw*kz((x0+x1)/2);cx.beginPath();cx.moveTo(...gp(x0,z0));cx.lineTo(...gp(x1,z1));cx.stroke();};
  for(const s of[-1,1]){L(-CT,s*CW_D,CT,s*CW_D);L(-CT,s*CW_S,CT,s*CW_S);L(s*CT,-CW_D,s*CT,CW_D);L(s*SSL,-CW_D,s*SSL,CW_D);L(s*(CT-DLS),-CW_D,s*(CT-DLS),CW_D);L(s*SSL,0,s*CT,0);}}
// 네트: 복식 옆선 위 기둥, 그물(윗줄에서 0.76m), 흰 윗줄
function netDraw(){const z0=-CW_D,z1=CW_D;
  cx.fillStyle='rgba(0,0,0,.16)';const g0=gp(-.25,z0),g1=gp(-.25,z1);cx.fillRect(g0[0],g0[1]-S*.06,g1[0]-g0[0],S*.18); // 네트 그림자
  const t0=gp(0,z0,NET),t1=gp(0,z1,NET),b0=gp(0,z0,NET-NET_D),b1=gp(0,z1,NET-NET_D);
  quad(b0,b1,t1,t0,'rgba(20,20,30,.3)');cx.strokeStyle='rgba(10,10,20,.5)';cx.lineWidth=1;
  for(let z=z0;z<=z1+.01;z+=.22){cx.beginPath();cx.moveTo(...gp(0,z,NET-NET_D));cx.lineTo(...gp(0,z,NET));cx.stroke();}
  for(let y=NET-NET_D;y<=NET;y+=.15){cx.beginPath();cx.moveTo(...gp(0,z0,y));cx.lineTo(...gp(0,z1,y));cx.stroke();}
  cx.fillStyle='#fff';cx.fillRect(t0[0],t0[1]-S*.05,t1[0]-t0[0],S*.1);
  for(const z of[z0,z1]){const a=gp(0,z,0),b=gp(0,z,NET+.05);cx.fillStyle='#5a6070';cx.fillRect(a[0]-S*.07,b[1],S*.14,a[1]-b[1]);cx.fillStyle='#2a2f3a';cx.fillRect(a[0]-S*.16,a[1]-S*.08,S*.32,S*.1);}}

// ---------- 셔틀콕 ----------
// 그림자와 떨어질 자리 ✕ (받을 팀 색)
function drawShadow(){if(sh.held&&!sh.live&&state==='menu')return;const k=kz(sh.x),s=Math.max(.35,1-sh.y*.08);
  cx.fillStyle='rgba(0,0,0,.28)';cx.beginPath();cx.ellipse(SX(sh.x,sh.z),SY(sh.x),S*.13*k*s,S*.06*k*s,0,0,7);cx.fill();
  const L=sh.land;if(sh.live&&L&&!L.caught){const t=L.x<0?0:1,m=S*.24*kz(L.x),px=SX(L.x,L.z),py=SY(L.x);cx.lineCap='round';
    cx.strokeStyle='rgba(255,255,255,.85)';cx.lineWidth=6;cx.beginPath();cx.moveTo(px-m,py-m*.55);cx.lineTo(px+m,py+m*.55);cx.moveTo(px+m,py-m*.55);cx.lineTo(px-m,py+m*.55);cx.stroke();
    cx.strokeStyle=teamsNow()[t].d;cx.lineWidth=3;cx.stroke();}}
// 날아간 자국 (스매시는 빨갛게)
function drawTrail(){const tr=sh.trail;if(tr.length<2)return;const red=sh.shot==='smash';
  for(let i=1;i<tr.length;i++){const a=tr[i-1],b=tr[i],f=i/tr.length;cx.strokeStyle=red?'rgba(255,70,50,'+(f*.7)+')':'rgba(255,255,255,'+(f*.5)+')';cx.lineWidth=Math.max(1,S*.07*f*kz(b[0]));cx.lineCap='round';
    cx.beginPath();cx.moveTo(SX(a[0],a[2]),SY(a[0],a[1]));cx.lineTo(SX(b[0],b[2]),SY(b[0],b[1]));cx.stroke();}}
// 셔틀콕: 코르크(빨간 머리)가 날아가는 쪽을 향하고, 흰 깃털 치마가 뒤로 퍼진다. 거의 멈추면 머리가 아래로
function drawShuttle(){const k=kz(sh.x),bx=SX(sh.x,sh.z),by=SY(sh.x,sh.y),r=Math.max(3,S*.09*k*(1+sh.y*.025));
  let ang=Math.PI/2;const sp=Math.hypot(sh.vx,sh.vy,sh.vz);
  if(!sh.held&&sp>.2){const q=.03,ex=SX(sh.x+sh.vx*q,sh.z+sh.vz*q)-bx,ey=SY(sh.x+sh.vx*q,sh.y+sh.vy*q)-by;if(Math.hypot(ex,ey)>.01)ang=Math.atan2(ey,ex);}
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
  else if(f.k==='mark'){const m=S*.3*kz(f.x);cx.lineWidth=5;cx.lineCap='round';cx.strokeStyle=f.c;
    if(f.ok){cx.beginPath();cx.ellipse(bx,by,m*1.2,m*.6,0,0,7);cx.stroke();}else{cx.beginPath();cx.moveTo(bx-m,by-m*.55);cx.lineTo(bx+m,by+m*.55);cx.moveTo(bx+m,by-m*.55);cx.lineTo(bx-m,by+m*.55);cx.stroke();}}
  cx.restore();}

function draw(){cx.save();if(shake>0)cx.translate(rnd(-1,1)*shake*30,rnd(-1,1)*shake*30);cx.clearRect(-50,-50,W+100,H+100);scene();
  if(state==='menu'){netDraw();cx.restore();return;}
  drawShadow();
  for(const f of fx)if(f.k==='mark')drawFx(f);
  const far=sh.x>0; // 셔틀콕이 네트 너머(위)에 있으면 네트보다 먼저 그린다
  if(far){drawTrail();drawShuttle();}netDraw();if(!far){drawTrail();drawShuttle();}
  for(const f of fx)if(f.k!=='mark')drawFx(f);
  if(flash>0){cx.fillStyle='rgba(255,40,30,'+(flash*1.2)+')';cx.fillRect(-50,-50,W+100,H+100);} // 스매시 빨간 섬광
  if(msgT>0&&msg){cx.font=Math.round(Math.min(S*.95,W/12))+'px Jua';cx.textAlign='center';cx.textBaseline='middle';cx.lineJoin='round';cx.lineWidth=7;
    cx.globalAlpha=Math.min(1,msgT*3);cx.strokeStyle='#2a2350';cx.strokeText(msg,W/2,SY(0,4.4));cx.fillStyle='#fff';cx.fillText(msg,W/2,SY(0,4.4));cx.globalAlpha=1;}
  cx.restore();}
