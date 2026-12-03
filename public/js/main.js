// main.js — 게임 반복
// 2단계: 선수가 아직 없어서 "셔틀콕 시험 비행"으로 코트와 셔틀콕만 확인한다.
//  기술 버튼 = 아래 팀 자리에서 그 기술로 쳐 보기 · 자동 랠리 = 두 팀이 번갈아 받아 치기 (밖으로 나갈 셔틀콕은 안 받는다)
const demo={auto:true,next:null,recv:-1,wait:0,server:0,first:0};
const sideOf=t=>t?1:-1; // 아래 팀(0)은 x<0, 위 팀(1)은 x>0
// team 이 (x,y,z)에서 key 기술로 친다
function hitShot(team,key,x,y,z){const s=SHOT[key],side=sideOf(team),cw=(cfg.kind==='single'?CW_S:CW_D)-.3;
  const tx=-side*rnd(...s.tx),tz=s.serve?-Math.sign(z||1)*rnd(.6,cw*.85):rnd(-cw,cw); // 서브는 대각선 쪽으로
  const a=aim(x,y,z,tx,tz,s);launch(x,y,z,a.v,team,key);demo.first=Math.hypot(...a.v);
  const T=teamsNow()[team];fx.push({k:'label',txt:s.n,x,z,y,t:1,T:1,c:key==='smash'?'#ff5a3c':'#fff'});
  fx.push({k:'swing',x,z,y,t:.3,T:.3,c:T.c,a0:key==='smash'?-2.4:y<1?.6:-1.2});
  if(key==='smash'){flash=.35;shake=.18;sfx(150,.2,'sawtooth',.28);}else sfx(key==='drop'||key==='hairpin'||key==='short'?820:560,.07,'triangle',.25);
  demo.recv=1-team;demo.next=pickNext();}
// 받을 팀이 다음에 칠 기술: 네트 앞에 떨어질 공 → 헤어핀·리프트, 높은 공 → 클리어·드롭·스매시, 낮고 빠른 공 → 드라이브·리프트
// 시험용으로 센 공은 가끔 못 받게 해서 랠리가 끝나게 한다 (진짜 컴퓨터 선수 실력은 6단계)
const MISS={smash:.35,drop:.2,hairpin:.2,drive:.08,clear:.04,lift:.04,short:.03,long:.03};
function pickNext(){const L=sh.land;if(!L||L.caught||!inCourt(L.x,L.z))return null; // 밖으로 나갈 셔틀콕은 받지 않는다
  if(Math.random()<MISS[sh.shot])return null;
  const r=Math.random();if(Math.abs(L.x)<2.6)return r<.5?'hairpin':'lift';
  if(L.top>3.2)return r<.35?'smash':r<.65?'drop':'clear';return r<.6?'drive':'lift';}
function serve(team){const key=Math.random()<.5?'short':'long',s=SHOT[key],side=sideOf(team),z=(team?-1:1)*(Math.random()<.5?1:-1)*rnd(.5,1.1);
  hitShot(team,key,-side*s.x,s.y,z);}
function tick(dt){shake=Math.max(0,shake-dt);flash=Math.max(0,flash-dt);msgT=Math.max(0,msgT-dt);
  for(let i=fx.length-1;i>=0;i--){fx[i].t-=dt;if(fx[i].t<=0)fx.splice(i,1);}
  if(sh.live){const px=sh.x,cord=sh.cord,r=shTick(dt);
    if(px*sh.x<0&&sh.shot==='hairpin')fx.push({k:'spark',x:0,z:sh.z,y:NET+.25,t:.6,T:.6}); // 헤어핀: 네트 위 반짝임
    if(sh.cord&&!cord)say('네트 맞고 넘어가요!',1);
    const n=demo.next;if(n&&demo.auto&&sh.live&&!sh.caught&&sideOf(demo.recv)*sh.x>.15&&sh.vy<0&&sh.y<=SHOT[n].h){demo.next=null;hitShot(demo.recv,n,sh.x,sh.y,sh.z);return;}
    if(r==='land'){const ok=!sh.caught&&inCourt(sh.x,sh.z),lt=sh.lastTeam,win=sh.caught?1-lt:ok?lt:1-lt;
      fx.push({k:'mark',x:sh.x,z:sh.z,t:1.6,T:1.6,ok,c:ok?'#7dff9a':'#ff4d4d'});
      say(sh.caught?'네트에 걸렸어요!':ok?'인! 코트 안':'아웃! 코트 밖',1.4);sfx(ok?660:200,.15,'square',.2);
      demo.wait=1.7;demo.server=win;demo.next=null;}}
  else if(demo.wait>0){demo.wait-=dt;if(demo.wait<=0&&demo.auto)serve(demo.server);}}
// ---------- 시험 패널 ----------
function demoUI(){const el=$('demoBtns');el.innerHTML='';
  for(const k of Object.keys(SHOT)){const b=document.createElement('button');b.textContent=SHOT[k].n;b.onclick=()=>{audio();demo.wait=0;const s=SHOT[k];hitShot(0,k,s.x,s.y,s.serve?.8:rnd(-1,1));};el.appendChild(b);}
  const a=document.createElement('button');a.className='auto'+(demo.auto?' on':'');a.textContent=demo.auto?'🔁 자동 랠리 켜짐':'🔁 자동 랠리 꺼짐';
  a.onclick=()=>{demo.auto=!demo.auto;if(demo.auto&&!sh.live)demo.wait=.3;demoUI();};el.appendChild(a);}
function startDemo(){TM=teamsNow();state='demo';paused=false;['menu','endOv','pauseOv'].forEach(id=>$(id).classList.add('hide'));
  $('demo').classList.remove('hide');$('pauseBtn').classList.remove('hide');fx.length=0;audio();demoUI();resize();demo.wait=0;serve(0);}
// ---------- 반복 (계산은 늘 DT 걸음으로: 시험 비행과 실제 비행이 똑같이 움직인다) ----------
let last=performance.now(),acc=0;
function loop(now){const dt=Math.min(.05,(now-last)/1000);last=now;
  if(state==='demo'&&!paused){acc+=dt;while(acc>=DT){tick(DT);acc-=DT;}
    const sp=Math.hypot(sh.vx,sh.vy,sh.vz);$('demoInfo').textContent=sh.live?'처음 '+demo.first.toFixed(0)+' → 지금 '+sp.toFixed(1)+' m/s · 높이 '+sh.y.toFixed(1)+' m':'';}
  draw();requestAnimationFrame(loop);}
window.__bd={get state(){return state},sh,demo,tick,startDemo,hitShot,cfg};
resize();requestAnimationFrame(loop);
