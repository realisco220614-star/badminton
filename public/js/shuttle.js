// shuttle.js — 셔틀콕 움직임: 공기 저항 비행, 네트 판정, 시험 비행으로 떨어질 자리 맞추기
// 셔틀콕은 깃털 때문에 공기 저항이 커서 처음엔 빠르다가 급하게 느려지고, 끝에서는 거의 수직으로 떨어진다.
const sh={x:0,y:1,z:0,vx:0,vy:0,vz:0,live:false,held:true,land:null,path:[],trail:[],lastTeam:-1,shot:null,cord:false,caught:false,crossed:false,top:0,t:0};

// 한 걸음: 가속도 = 중력 − k × 속도 × |속도| (속도 방향 반대로 속도² 만큼 브레이크)
function shStep(o,dt){const v=Math.hypot(o.vx,o.vy,o.vz),d=KD*v;
  o.vx-=d*o.vx*dt;o.vy-=(G+d*o.vy)*dt;o.vz-=d*o.vz*dt;
  const px=o.x,py=o.y;o.x+=o.vx*dt;o.y+=o.vy*dt;o.z+=o.vz*dt;
  netCheck(o,px,py);}
// 네트: 네트 기둥 사이(복식 옆줄)를 지나갈 때 높이를 본다
//  네트보다 낮으면 걸림(그물에 붙어 떨어진다) · 네트 윗선을 스치면 힘이 빠진 채 넘어간다(경기 계속)
function netCheck(o,px,py){if(o.caught||px===0||Math.sign(px)===Math.sign(o.x)||Math.abs(o.z)>CW_D+.05)return;
  const f=px/(px-o.x),yc=py+(o.y-py)*f;
  if(yc<NET-.03&&yc>NET-NET_D-.1){o.caught=true;o.x=Math.sign(px)*.06;o.vx=0;o.vz*=.2;o.vy=Math.min(o.vy,0)*.3;}
  else if(yc<NET+.05&&yc>=NET-.03){o.cord=true;o.vx*=.3;o.vz*=.5;o.vy=Math.max(o.vy*.3,.6);}}

// 시험 비행: 지금 상태에서 바닥에 떨어질 때까지 계산만 해 본다 (실제 비행과 같은 걸음)
// 돌려주는 값: 떨어진 자리 x·z, 걸린 시간 t, 네트를 지날 때 높이 netY (안 지나면 null), 네트에 걸렸는지 caught, 가장 높은 높이 top
function simulate(x,y,z,vx,vy,vz,maxT){const o={x,y,z,vx,vy,vz,caught:false,cord:false};let t=0,netY=null,top=y;maxT=maxT||8;
  while(o.y>0&&t<maxT){const px=o.x,py=o.y;shStep(o,DT);t+=DT;if(o.y>top)top=o.y;
    if(netY===null&&px!==0&&Math.sign(px)!==Math.sign(o.x))netY=py+(o.y-py)*(px/(px-o.x));}
  return {x:o.x,z:o.z,t,netY,caught:o.caught,cord:o.cord,top};}
// (x,y,z)에서 방향(dx,dz 단위 벡터)으로 처음 속도 s, 처음 각도 a(라디안)로 쳤을 때의 속도
const launchV=(dx,dz,s,a)=>[dx*s*Math.cos(a),s*Math.sin(a),dz*s*Math.cos(a)];

// 겨누기: (x,y,z)에서 쳐서 (tx,tz)에 떨어지게 하는 처음 속도를 시험 비행을 여러 번 해서 찾는다 (반씩 좁혀 가기)
//  o.ang 가 있으면 각도를 정해 두고 세기를 찾고, o.spd 가 있으면 세기를 정해 두고 각도를 찾는다 (스매시)
//  네트에 걸리거나 아슬아슬하면 각도를 조금 올리거나(o.ang) 조금 더 깊게(o.spd) 다시 찾는다
function aim(x,y,z,tx,tz,o){let v,r;
  for(let tries=0;tries<12;tries++){const dx0=tx-x,dz0=tz-z,dist=Math.hypot(dx0,dz0),dx=dx0/dist,dz=dz0/dist;
    const far=(vv)=>{const q=simulate(x,y,z,...vv);return [(q.x-x)*dx+(q.z-z)*dz,q];}; // 겨눈 방향으로 얼마나 갔나
    if(o.spd){let lo=-80*Math.PI/180,hi=35*Math.PI/180; // 각도가 클수록(덜 꽂을수록) 멀리 간다
      for(let i=0;i<22;i++){const m=(lo+hi)/2,[d]=far(launchV(dx,dz,o.spd,m));if(d<dist)lo=m;else hi=m;}
      v=launchV(dx,dz,o.spd,(lo+hi)/2);}
    else{const a=(o.ang+tries*4)*Math.PI/180;let lo=.5,hi=90; // 세게 칠수록 멀리 간다
      for(let i=0;i<24;i++){const m=(lo+hi)/2,[d]=far(launchV(dx,dz,m,a));if(d<dist)lo=m;else hi=m;}
      v=launchV(dx,dz,(lo+hi)/2,a);}
    r=simulate(x,y,z,...v);
    const safe=!r.caught&&(r.netY===null||r.netY>NET+(o.margin??.12)); // 네트에 걸리면 넘는 높이가 기록되지 않으니 걸림부터 본다
    if(safe)break;
    if(o.spd)tx=x+(tx-x)*1.06;} // 세기가 정해진 기술이 네트에 걸리면 조금 더 깊게 (옆 위치는 그대로)
  return {v,land:r};}

// 앞으로 날아갈 길을 미리 계산해 둔다 (1/60초마다 한 점). 컴퓨터 선수와 도우미가 어디서 받을지 고를 때 쓴다
function pathFrom(o,t0){const q={x:o.x,y:o.y,z:o.z,vx:o.vx,vy:o.vy,vz:o.vz,caught:o.caught,cord:o.cord},pts=[];let t=0,i=0;
  while(q.y>0&&t<8){shStep(q,DT);t+=DT;if(++i%4===0||q.y<=0)pts.push({t:t+(t0||0),x:q.x,y:Math.max(0,q.y),z:q.z});}
  return pts;}
// 셔틀콕을 친다: 위치·속도를 정하고 떨어질 자리와 날아갈 길을 미리 계산해 둔다 (그림자 ✕ 표시, 컴퓨터 선수)
function launch(x,y,z,v,team,shot){Object.assign(sh,{x,y,z,vx:v[0],vy:v[1],vz:v[2],live:true,held:false,lastTeam:team,shot,cord:false,caught:false,crossed:false,top:y,t:0});
  sh.land=simulate(x,y,z,...v);sh.path=pathFrom(sh);sh.trail=[];}
// 한 걸음 움직이고, 무슨 일이 있었는지 돌려준다: 'land' 바닥에 떨어짐 · 'cord' 네트 윗선 맞음 · 'cross' 네트를 넘어감
function shTick(dt){if(!sh.live)return;const px=sh.x,cord=sh.cord;shStep(sh,dt);sh.t+=dt;if(sh.y>sh.top)sh.top=sh.y;
  sh.trail.push([sh.x,sh.y,sh.z]);if(sh.trail.length>40)sh.trail.shift();
  if(sh.y<=0){sh.y=0;sh.live=false;return 'land';}
  if(sh.cord&&!cord){sh.land=simulate(sh.x,sh.y,sh.z,sh.vx,sh.vy,sh.vz);sh.path=pathFrom(sh,sh.t);return 'cord';}
  if(px*sh.x<0&&!sh.caught){sh.crossed=true;return 'cross';}}
// 떨어진 자리가 코트 안인지 (단식은 단식 옆선, 끝선은 둘 다 바깥 끝선)
const inCourt=(x,z)=>Math.abs(x)<=CT+.02&&Math.abs(z)<=(cfg.kind==='single'?CW_S:CW_D)+.02;
