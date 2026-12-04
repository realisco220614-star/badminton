// main.js — 한 걸음(선수 움직임·치기)과 게임 반복
// 조작은 이동 + 치기·짧게 버튼. 누르면 0.35초 동안 셔틀콕이 손에 들어오기를 기다렸다가 친다.
let shake=0,flash=0,msg='',msgT=0;const fx=[];
const say=(t,s)=>{msg=t;msgT=s;};
// 사람 서버: 치기 = 롱 서브, 짧게 = 짧은 서브 (오래 안 치면 짧은 서브)
const srvLongOf=p=>{const i=p.intent||{};if(i.short)return false;if(i.long)return true;return !!(p.back||i.back);}; // 화면 버튼: 짧게 = 짧은 서브, 치기 = 롱 서브
function updP(p,dt){let mx=0,mz=0;const spd=pSpd(p);p.fwd=p.back=false;p.rt=0;
  if(p.human){[mx,mz]=humanMove(p);p.fwd=mx*-p.side>.5;p.back=mx*-p.side<-.5;p.rt=mz;} // 네트 쪽·뒤쪽·옆줄 쪽 (치기 방향)
  // 목표로 걷기. 셔틀콕 받을 자리(rcv)는 정확히, 그냥 서 있을 자리는 가까우면 멈춰 기다린다
  // (자리는 셔틀콕 옆 위치에 따라 조금씩 움직여서, 매번 따라가면 제자리에서 꼼지락거린다: 0.2m 안이면 멈추고 0.45m 넘게 벌어지면 다시 간다)
  const steer=g=>{if(!g)return;const dx=g.x-p.x,dz=g.z-p.z,d=Math.hypot(dx,dz),dead=g.rcv?.06:p.park?.45:.2;
    if(d>dead){p.park=false;const k=Math.min(1,d/.3);mx=dx/d*k;mz=dz/d*k;}else if(!g.rcv)p.park=true;};
  if(state==='rally'){
    if(p.human){if(p.assist&&Math.hypot(mx,mz)<.15)steer(goalOf(p));} // 도우미: 손 안 대면 받을 자리·추천 자리로
    else if((p.ai.wait-=dt)<=0)steer(goalOf(p));
    if(!p.ground){mx*=.5;mz*=.5;}
    p.x+=mx*spd*dt;p.z+=mz*spd*dt;p.anim+=dt*Math.hypot(mx,mz)*11;}
  // 그림용 움직임: 속도를 부드럽게 평균 내서 달리기/서기를 정한다 (1.1m/s 넘으면 달리기, 0.5m/s 아래면 서기). 방향도 옆으로 확실히 갈 때만 바꾼다
  // 달리기 그림: 속도를 0.15초 동안 평균 내고, 그림이 바뀌면 0.25초는 그대로 둔다 (제자리에서 그림이 깜빡이지 않게)
  const v=state==='rally'?Math.hypot(mx,mz)*spd:0,sm=1-Math.exp(-dt/.15);p.vs=(p.vs||0)+(v-(p.vs||0))*sm;p.vzs=(p.vzs||0)+((state==='rally'?mz*spd:0)-(p.vzs||0))*sm;
  const want=p.run?p.vs>.5:p.vs>1.1;p.runHold=(p.runHold||0)-dt;if(want!==!!p.run&&p.runHold<=0){p.run=want;p.runHold=.25;}
  if(Math.abs(p.vzs)>.7&&Math.sign(p.vzs)!==p.face&&p.runHold<=0){p.face=Math.sign(p.vzs);p.runHold=.25;}
  p.x=p.side*clamp(p.x*p.side,.3,CT+1.3);p.z=clamp(p.z,-CW_D-1,CW_D+1);
  const w=p.want;p.want={};
  if(w.hit&&p.human){p.act=HIT_WIN;p.intent={fwd:p.fwd,back:p.back,rt:p.rt,short:!!w.short,long:!!w.long};
    const tE=highWait(p);if(tE>0)p.act=Math.max(HIT_WIN,tE+.12);} // 높은 공(클리어·리프트)은 일찍 눌러도 손이 닿는 순간 바로 친다
  // 서브
  // 서브: 치기를 누르면(컴퓨터는 잠깐 뒤) 셔틀콕을 손에서 놓고, 떨어지는 셔틀콕을 허리 아래에서 언더핸드로 친다
  if(state==='serve'&&p===server&&stT<=0){
    if(p.toss>0){p.toss-=dt;if(p.toss<=0){p.toss=0;p.act=0;doServe(p,p.human?srvLongOf(p):p.srvLong);return;}} // 롱/짧은 서브는 치는 순간 방향키로
    else if(p.human?p.act>0:true){p.toss=TOSS;p.act=0;}}
  // 치기
  if(state==='rally'&&sh.live){
    if(p.human){if(p.act>0&&canReach(p)){const i=p.intent||{},o={fwd:p.fwd||i.fwd,back:p.back||i.back,rt:p.rt||i.rt};
        if(i.short){o.fwd=true;o.back=false;}else if(i.long){o.fwd=false;o.back=false;} // 화면 버튼: 짧게 = 네트 쪽 + 치기, 치기 = 조이스틱 방향과 상관없이 그냥 치기
        p.act=0;if(sh.lastTeam===p.team&&!sh.crossed){if(sh.hitter!==p)lab(p,'✋ 짝꿍이 쳤어요');} // 방금 내가 친 셔틀콕에 한 번 더 누른 것은 그냥 넘어간다
        else if(sh.serve&&receiver&&p!==receiver){lab(p,'✋ 리시버만!');point(1-p.team,'서브는 리시버만 받을 수 있어요!');}
        else hit(p,pickShot(p,o),o);}}
    else if(aiWantHit(p))aiShot(p);
    if(p===resp&&!p.human&&p.ai.miss&&sh.y<.5&&sh.vy<0&&!p.ai.said){p.ai.said=true;lab(p,'😵 앗!');p.emo=2;p.emoT=.8;}}
  if(!p.ground){p.vy-=12*dt;p.y+=p.vy*dt;if(p.y<=0){p.y=0;p.vy=0;p.ground=true;}}
  p.act=Math.max(0,p.act-dt);p.split=Math.max(0,p.split-dt);if(p.emoT>0&&p.emoT<1e8)p.emoT-=dt;p.poseT-=dt;if(p.poseT<=0)p.pose=null;p.labelT-=dt;}
function step(dt){msgT=Math.max(0,msgT-dt);shake=Math.max(0,shake-dt);flash=Math.max(0,flash-dt);
  for(let i=fx.length-1;i>=0;i--){fx[i].t-=dt;if(fx[i].t<=0)fx.splice(i,1);}
  for(let i=parts.length-1;i>=0;i--){const q=parts[i];q.t-=dt;q.vy-=G*dt;q.x+=q.vx*dt;q.z+=q.vz*dt;q.y+=q.vy*dt;if(q.t<=0||q.y<0)parts.splice(i,1);}
  if(state==='serve'){stT-=dt;holdShuttle();if(server.human&&stT<-8&&!server.toss)server.toss=TOSS;} // 오래 안 치면 짧은 서브
  for(const p of P)updP(p,dt);
  if(state==='rally'&&sh.live){sh.noHit-=dt;const ev=shTick(dt);
    if(ev==='cross'&&sh.shot==='hairpin')fx.push({k:'spark',x:0,z:sh.z,y:NET+.25,t:.6,T:.6}); // 헤어핀: 네트 위 반짝임
    if(ev==='cord'){say('네트 맞고 넘어가요!',1);sfx(300,.1,'sine',.2);afterHit(sh.hitter,'cord');}
    if(ev==='land'){burst(sh.x,sh.z,0,'#f4e3c0',8);fx.push({k:'img',n:'fx_dust',x:sh.x,z:sh.z,y:0,t:.7,T:.7,s:.6,grow:.6,bot:1});judge();}}
  else if(state==='point'){stT-=dt;if(stT<=0){if(won(0)||won(1))endMatch();else newServe();}}}
// ---------- 반복 (계산은 늘 DT 걸음: 시험 비행과 실제 비행이 똑같다) ----------
let last=performance.now(),acc=0;
function loop(now){const dt=Math.min(.05,(now-last)/1000);last=now;
  if(ONL.role==='client')netClientFrame(now);                       // 방에 들어간 기기: 계산은 방장 기기가 하고, 받은 화면을 그린다
  else if((!paused||ONL.role==='host')&&playing()){acc+=dt;while(acc>=DT){step(DT);acc-=DT;}}else acc=0; // 온라인 경기는 멈추지 않는다
  if(ONL.role==='host')netHostFrame(now);
  if(state!=='menu')pretint();draw();requestAnimationFrame(loop);}
window.__bd={ONL,get state(){return state},get score(){return score},get P(){return P},sh,step,startMatch,cfg,get resp(){return resp}};
resize();requestAnimationFrame(loop);
