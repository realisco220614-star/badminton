// rules.js — 경기 상태, 선수 만들기, 서브 자리, 득점·반칙 판정, 경기 끝
// 규칙: 한 번씩 번갈아 친다 · 코트 안 바닥에 떨어지면 그쪽 실점 · 밖이면 마지막에 친 쪽 실점 · 네트에 걸리면 친 쪽 실점
// 서브(실제 규칙): 랠리마다 점수 · 득점한 쪽이 서브 · 서버 점수가 짝수면 오른쪽, 홀수면 왼쪽 서비스 구역에서 대각선으로
//   서버와 리시버는 서브가 맞을 때까지 자기 서비스 구역에 서 있고, 셔틀콕을 1.15m 아래에서 언더핸드로 친다
//   단식 서비스 구역은 길고 좁게(뒤 끝선까지), 복식은 짧고 넓게(뒤 서비스 라인까지) · 선에 맞으면 인 · 복식은 리시버만 받을 수 있다
let P=[],TM=[],state='menu',paused=false,score=[0,0],serveTeam=0,server=null,receiver=null,lastServer=null,stT=0,resp=null,form=['def','def'],parts=[];
const sideOf=t=>t?1:-1;                       // 아래 팀(0)은 x<0, 위 팀(1)은 x>0
const wz=(team,court,m)=>court*m*(team?-1:1);  // court +1 = 그 팀이 보기에 오른쪽, -1 = 왼쪽 → 화면 z
const partnerOf=p=>P.find(q=>q.team===p.team&&q!==p);
function lab(p,t){p.label=t;p.labelT=.9;}
function burst(x,z,y,c,n){for(let i=0;i<n;i++)parts.push({x,z,y,vx:rnd(-2.5,2.5),vz:rnd(-2.5,2.5),vy:rnd(1.5,4.5),t:rnd(.3,.6),c});}
// ROSTER: 사람 선수 목록 [{seat, name, me(이 기기), conn(방장 기기에서: 그 선수의 연결), assist}]. 빈자리는 컴퓨터
let ROSTER=[];
function makePlayers(){let n=0;TM=teamsNow();
  P=SEATS[cfg.kind].map(i=>{const team=i<2?0:1,r=ROSTER.find(r=>r.seat===i),human=!!r,num=human?++n:0,s=TM[team].s;
    return {i,team,side:sideOf(team),human,num,me:!!(r&&r.me),conn:r&&r.conn||null,assist:r?r.assist!==false:true,name:human?r.name:'컴퓨터',skin:SKIN[(i*3+1)%4],s,spd:s.spd,
      reach:REACH*s.reach,top:TOP+(s.reach-1)*.6,jmp:JUMP*s.jump*s.jump, // 손이 닿는 거리·높이 (거목고 길고, 날개고 높다)
      x:0,z:0,y:0,vy:0,ground:true,act:0,intent:null,pose:null,poseT:0,poseD:.5,bh:false,split:0,toss:0,srvLong:false,anim:0,label:'',labelT:0,want:{},ai:{},plan:null,court:i%2?-1:1,fwd:false,back:false,rt:0};});}
// ---------- 서브 ----------
function newServe(){const st=serveTeam,par=score[st]%2===0?1:-1,tm=P.filter(p=>p.team===st),rm=P.filter(p=>p.team!==st);
  if(cfg.kind==='double'){
    if(lastServer&&lastServer.team===st){for(const p of tm)p.court=-p.court;server=lastServer;} // 서브권을 지키면 서버와 짝꿍이 좌우를 바꾼다
    else server=tm.find(p=>p.court===par);                                                    // 서브권을 새로 얻으면 점수에 맞는 쪽 선수가 서브
    receiver=rm.find(p=>p.court===par);}
  else{server=tm[0];receiver=rm[0];server.court=receiver.court=par;}
  lastServer=server;
  for(const p of P){const sv=p===server,rc=p===receiver,mine=p.team===st;
    p.x=p.side*(sv?SSL+.55:rc?SSL+1.25:mine?4.4:4.3);p.z=wz(p.team,sv||rc?par:-par,sv?.7:rc?.85:1.15);
    p.y=0;p.vy=0;p.ground=true;p.act=0;p.pose=null;p.poseT=0;p.split=0;p.toss=0;p.intent=null;p.emoT=0;p.vs=p.vzs=0;p.run=false;p.runHold=0;p.park=false;p.want={};p.ai={};p.plan=null;}
  if(cfg.kind==='double')for(const p of P)if(p!==server&&p!==receiver&&p.team===st)p.x=p.side*4.6;
  Object.assign(sh,{held:true,live:false,caught:false,cord:false,crossed:false,lastTeam:-1,shot:null,trail:[],land:null,path:[],vx:0,vy:0,vz:0,serve:false});
  server.srvLong=!server.human&&Math.random()<(cfg.kind==='single'?.45:.2); // 컴퓨터: 롱 서브? (단식은 자주, 복식은 주로 짧게)
  form=['def','def'];resp=null;state='serve';stT=server.human?0:rnd(.9,1.4);
  if(server.human)say(server.name+' 서브! ('+(par>0?'오른쪽':'왼쪽')+')',1.6);}
// 서브가 떨어져야 하는 대각선 서비스 구역 (받는 팀 쪽, 서버 점수의 짝·홀에 맞는 쪽)
function serviceBox(){const rt=1-serveTeam,side=sideOf(rt),par=score[serveTeam]%2===0?1:-1,zs=wz(rt,par,1);
  const back=cfg.kind==='single'?CT:CT-DLS,cw=cwNow();
  return {x0:side*SSL,x1:side*back,z0:0,z1:zs*cw,in:(x,z)=>x*side>=SSL-.02&&x*side<=back+.02&&z*zs>=-.02&&Math.abs(z)<=cw+.02};}
// 서버 왼손 옆 (몸에 안 가리게 조금 앞쪽에 그린다). 서브를 시작하면 손에서 놓아 떨어뜨린다
function holdShuttle(){const p=server;if(!p)return;const t=p.toss>0?TOSS-p.toss:0;Object.assign(sh,{x:p.x-.05,z:p.z+wz(p.team,-1,.45),y:HOLD_Y-G*t*t/2});}
// 서브: long = 롱 서브(뒤쪽 + 치기), 아니면 짧은 서브
function doServe(p,long){const B=serviceBox(),side=-p.side,cw=cwNow(),zs=Math.sign(B.z1),err=p.human?.06:LV[cfg.lv].err*.35;
  const d=long?(cfg.kind==='single'?rnd(CT-.7,CT-.2):rnd(CT-DLS-.6,CT-DLS-.15)):rnd(SSL+.2,SSL+.6);
  const tx=side*(d+rnd(-err,err)),tz=zs*clamp(rnd(.55,cw-.6)+rnd(-err,err),.1,cw+.3);
  sh.y=Math.min(sh.y,SRV_MAX-.05); // 언더핸드: 허리 아래(1.15m 아래)에서 맞힌다
  state='rally';msgT=0;hit(p,long?'long':'short',{tx,tz});}
// ---------- 득점 ----------
function judge(){const lt=sh.lastTeam,x=sh.x,z=sh.z,ok=!sh.caught&&inCourt(x,z);
  if(sh.caught)return point(1-lt,sh.serve?'서비스 폴트! (네트)':'네트에 걸렸어요!');
  if(sh.serve){fx.push({k:'mark',x,z,t:1.6,T:1.6,ok:serviceBox().in(x,z),c:serviceBox().in(x,z)?'#7dff9a':'#ff4d4d'});
    return serviceBox().in(x,z)?point(lt,'서브 득점!'):point(1-lt,'서비스 폴트! (구역 밖)');}
  fx.push({k:'mark',x,z,t:1.6,T:1.6,ok,c:ok?'#7dff9a':'#ff4d4d'});
  if(!ok)return point(1-lt,'아웃!');
  const loser=x<0?0:1;point(1-loser,loser===lt?'우리 코트에 떨어졌어요':'');}
function won(t){const a=score[t],b=score[1-t];if(a<cfg.target)return false;if(!cfg.deuce)return true;return a-b>=2||a>=CAP[cfg.target];}
function point(win,why){if(state!=='rally')return;score[win]++;state='point';stT=1.9;resp=null;$('s0').textContent=score[0];$('s1').textContent=score[1];
  const T=TM[win],deuce=cfg.deuce&&score[0]>=cfg.target-1&&score[1]>=cfg.target-1&&!won(win);
  say((why?why+' ':'')+T.s.e+' '+T.s.n+' 득점!'+(deuce?' (듀스)':''),1.8);sfx(880,.12,'square',.2);setTimeout(()=>sfx(660,.2,'square',.2),130);
  for(const p of P){if(p.human&&p.team===win)lab(p,'😆 좋아!');p.emo=p.team===win?0:1;p.emoT=2.2;} // 감정 표현: 이긴 쪽 기쁨, 진 쪽 아쉬움
  serveTeam=win;}
// 경기 시작 (혼자 연습·방장 기기). 방에 들어간 기기는 matchUI 만 부르고 화면은 방장에게서 받는다
function startMatch(){makePlayers();score=[0,0];serveTeam=0;lastServer=null;fx.length=0;parts.length=0;newServe();matchUI();if(ONL.role==='host')netStart();}
function matchUI(){$('s0').textContent=score[0];$('s1').textContent=score[1];
  $('goal').textContent=cfg.target+'점'+(cfg.deuce?' · 듀스':'');
  for(const t of[0,1]){$('n'+t).innerHTML='<img class="hudem" alt="">';$('n'+t).firstChild.src=emblemSrc(SCH.indexOf(TM[t].s));$('n'+t).append(TM[t].s.n);$('s'+t).style.background=TM[t].c;}
  ['menu','endOv','pauseOv'].forEach(id=>$(id).classList.add('hide'));$('hud').classList.remove('hide');$('pauseBtn').classList.remove('hide');
  paused=false;audio();
  pretint(); // 학교 색 선수 그림을 미리 만들어 둔다 (경기 중 멈칫 없게)
  touchUI();resize();}
function endMatch(){state='end';const w=score[0]>score[1]?0:1;for(const p of P){p.emo=p.team===w?0:1;p.emoT=1e9;}endUI();}
function endUI(){const w=score[0]>score[1]?0:1,hs=P.filter(p=>p.human&&p.team===w),me=meP(),cl=ONL.role==='client';
  $('endTitle').textContent=TM[w].s.e+' '+TM[w].s.n+' 우승!';$('endTitle').style.color=TM[w].c;
  $('endSub').textContent=score[0]+' : '+score[1]+(me?(me.team===w?' · 이겼어요! 최고!':' · 다음엔 이길 수 있어요!'):hs.length?' · '+hs.map(p=>p.name).join(', ')+' 최고!':'')+(cl?' · 방장이 다음 경기를 시작할 수 있어요':'');
  $('againBtn').classList.toggle('hide',cl);$('homeBtn').textContent=ONL.role==='host'?'방으로 돌아가기':cl?'방 나가기':'처음으로';
  $('endOv').classList.remove('hide');touchUI();}

// 학교 색 선수 그림 미리 만들기: 받아진 그림만 만들고, 그림이 더 받아지면 main.js 가 다시 부른다
let tinted='';function pretint(){if(!TM.length)return;const key=TM.map(t=>t.c+t.d).join()+sprCount();if(tinted===key)return;tinted=key;for(const k in SPR)if(!SPR_ALIAS[k]&&sprOk(k))for(const t of TM)sprTint(k,t.c,t.d);}
