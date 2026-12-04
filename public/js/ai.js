// ai.js — 누가 받을지, 어디서 받을지, 복식 자리 잡기, 컴퓨터 선수의 기술 고르기
// 컴퓨터는 그냥 놓치는 실수는 거의 없고, 센 스매시·날카로운 드롭은 가끔 못 받는다. 코트 밖으로 나갈 셔틀콕은 받지 않는다.
const pSpd=p=>(p.human?HSPD:LV[cfg.lv].spd)*p.spd;
// 손(라켓)이 셔틀콕에 닿는가: 내 코트 쪽이고, 옆으로 reach 안, 높이는 바닥 조금 위 ~ 점프해서 닿는 높이
function canReach(p,extra){if(!sh.live||sh.noHit>0||sh.x*p.side<-.05)return false;
  return Math.hypot(sh.x-p.x,sh.z-p.z)<p.reach+(extra||0)&&sh.y<=p.top+p.jmp+p.y&&sh.y>=.05;}
// 높은 공이 아직 손보다 높을 때: 손이 닿는 높이로 내려올 때까지 남은 시간(초). 내 쪽으로 오는 높은 공이 아니거나 1초보다 멀면 0
function highWait(p){if(state!=='rally'||!sh.live||sh.lastTeam===p.team||sh.y<=p.top+p.jmp)return 0;
  for(const q of sh.path){if(q.t<=sh.t)continue;if(q.t-sh.t>1)return 0;if(q.y<=p.top+p.jmp&&q.x*p.side>.9)return q.t-sh.t;}return 0;}
// 어디서 받을까: 날아올 길 위에서 "제때 갈 수 있는 가장 이른 점" (높은 공은 높을 때 → 공격 기회)
function planFor(p){const path=sh.path,spd=pSpd(p),react=p.human?.05:LV[cfg.lv].react,cw=cwNow();let first=null;
  for(const q of path){if(q.t<=sh.t||q.x*p.side<.9||Math.abs(q.x)>CT+.8||Math.abs(q.z)>cw+.9||q.y>p.top+p.jmp-.05)continue;
    if(!first)first=q;
    const d=Math.max(0,Math.hypot(q.x-p.x,q.z-p.z)-p.reach*.6);if(d/spd+react<=q.t-sh.t)return {x:q.x,z:q.z,y:q.y,t:q.t,ok:true};}
  const L=path[path.length-1]||{x:sh.x,z:sh.z,y:0,t:sh.t};return {x:L.x,z:L.z,y:Math.max(.2,L.y),t:L.t,ok:false,first};}
// 셔틀콕을 친 뒤: 받을 팀에서 가장 빨리 갈 수 있는 사람이 받는다. 컴퓨터는 이때 못 받을지(센 공), 그냥 둘지(밖으로 나감) 정한다
// 서브는 리시버만 받을 수 있다(복식). 상대가 치는 순간 받을 팀은 스플릿 스텝
function afterHit(hitter,key){const rt=1-hitter.team,Lv=LV[cfg.lv],srv=sh.serve&&receiver&&receiver.team===rt;resp=null;let best=1e9;
  for(const p of P){p.ai.wait=p.human?0:Lv.react*rnd(.6,1.3);if(p.team!==rt){p.plan=null;continue;}
    if(key!=='cord'&&p.ground)p.split=.22;
    p.plan=planFor(p);const c=(p.plan.ok?0:100)+p.plan.t+Math.hypot(p.plan.x-p.x,p.plan.z-p.z)*.05+(srv&&p!==receiver?1e6:0);if(c<best){best=c;resp=p;}}
  if(!resp)return;const L=sh.land,p=resp;
  if(!p.human){const out=L&&!L.caught&&L.x*p.side>0&&!(sh.serve?serviceBox().in(L.x,L.z):inCourt(L.x,L.z));p.ai.leave=out; // 구역 밖으로 나갈 서브·셔틀콕은 그냥 둔다
    const far=Math.hypot(L.x-p.x,L.z-p.z);let m=Lv.slip;
    if(key==='smash')m=Lv.dig*(sh.pow/30)**2*(1+Math.max(0,hitter.s.steep-1));      // 센 스매시 (불꽃고는 더 세다, 날개고는 더 가파르다)
    else if(key==='drop')m=far>2.4?Lv.dig*.55:Lv.dig*.12;                            // 멀리 떨어진 날카로운 드롭
    else if(key==='hairpin')m=Math.abs(p.x)>2.6?Lv.dig*.45:Lv.dig*.1;
    else if(key==='push')m=Lv.dig*.3;else if(key==='drive')m=Lv.dig*.12;
    if(partnerOf(p)&&partnerOf(p).human)m*=.7; // 사람 짝꿍과 하는 컴퓨터는 조금 더 잘 받는다
    p.ai.miss=!out&&Math.random()<m;}}
// 복식 자리: 우리가 공격(스매시·드롭 등)하면 앞뒤로, 수비(클리어·리프트)하면 좌우로 나란히. 단식은 가운데
function spotFor(p){const q=partnerOf(p),side=p.side,sz=clamp(sh.z,-2,2);
  if(!q)return {x:side*3.6,z:sz*.3};
  if(form[p.team]==='atk'){const front=Math.abs(p.x)<Math.abs(q.x)||Math.abs(p.x)===Math.abs(q.x)&&p.i<q.i;
    return front?{x:side*2.1,z:sz*.45}:{x:side*4.7,z:sz*.35};}
  const left=p.z<q.z||p.z===q.z&&p.i<q.i;return {x:side*3.7,z:left?-1.45:1.45};}
// 이 선수가 지금 갈 곳: 받을 사람이면 받을 자리, 아니면 자리 잡기
function goalOf(p){if(state!=='rally')return null;if(p===resp&&sh.live&&!p.ai.leave&&sh.lastTeam!==p.team&&p.plan)return {x:p.plan.x-p.side*.15,z:p.plan.z,rcv:true};const g=spotFor(p),r=resp; // 받을 짝꿍이 가는 자리와 겹치면 옆으로 비켜 선다
  if(r&&r!==p&&r.team===p.team&&r.plan&&sh.lastTeam!==p.team&&Math.hypot(g.x-r.plan.x,g.z-r.plan.z)<1.1){const s=g.z>=r.plan.z?1:-1,cw=cwNow();g.z=clamp(r.plan.z+s*1.3,-cw,cw);if(Math.abs(g.z-r.plan.z)<1.1)g.z=clamp(r.plan.z-s*1.3,-cw,cw);}
  return g;}
// 컴퓨터가 칠 때: 높은 공 → 스매시(앞) / 상대가 뒤에 있으면 드롭, 앞에 있으면 클리어 · 중간 → 드라이브·푸시 · 낮은 공 → 헤어핀(상대가 뒤에) / 리프트
function aiShot(p){const Lv=LV[cfg.lv],opp=P.filter(q=>q.team!==p.team),k=heightKind(sh.y,sh.x),deep=Math.abs(p.x)>SMASH_ZONE,r=Math.random();
  const oppFront=opp.some(q=>Math.abs(q.x)<2.7),oppBack=opp.every(q=>Math.abs(q.x)>3.3);let key,back=false;
  if(k==='high'){if(!deep&&r<Lv.smash)key='smash';else if(oppBack)key=r<.75?'drop':'clear';else if(oppFront){key='clear';back=Math.random()<.5;}else key=r<.5?'clear':'drop';}
  else if(k==='mid')key=oppBack&&r<.45?'push':'drive';
  else{key=Math.abs(p.x)<2.8&&(oppBack||r<.35)?'hairpin':'lift';back=key==='lift'&&oppFront&&Math.random()<.5;}
  // 빈자리 노리기: 상대가 없는 옆쪽
  const cw=cwNow();let tz=0,bd=-1;for(const c of[-cw*.68,0,cw*.68]){const d=Math.min(...opp.map(q=>Math.abs(q.z-c)))+rnd(0,.5);if(d>bd){bd=d;tz=c;}}
  hit(p,key,{tz,back});}
// 컴퓨터가 지금 칠까: 받을 사람이고, 닿고, 계획한 높이까지 내려왔거나 더 기다리면 놓칠 때
function aiWantHit(p){if(p!==resp||p.ai.miss||p.ai.leave||sh.lastTeam===p.team||!canReach(p))return false;
  return !p.plan||sh.y<=p.plan.y+.12||sh.vy<0&&sh.y<.45||Math.hypot(sh.x-p.x,sh.z-p.z)>p.reach*.85&&sh.vy<0;}
// 복식 랠리 중(서브 받기 말고)에는 누가 받아도 된다: 0.1초마다 짝꿍이 더 빨리 닿을 수 있으면(0.15초 넘게) 받을 사람을 바꾼다
// 사람은 받을 사람이 아니어도 닿으면 칠 수 있다 → 둘 다 가면 먼저 닿아 친 사람이 친다
let respT=0;
function reResp(dt){if(state!=='rally'||!sh.live||sh.serve||!resp||sh.lastTeam===resp.team||(respT-=dt)>0)return;respT=.1;
  const q=partnerOf(resp);if(!q)return;const a=planFor(resp),b=planFor(q);
  if(!b.ok||a.ok&&b.t>a.t-.15||Math.hypot(q.x-resp.x,q.z-resp.z)<.8)return; // 둘이 붙어 있으면 그대로 (서로 부딪히지 않게)
  Object.assign(q.ai,{leave:!!resp.ai.leave,miss:!q.human&&!!resp.ai.miss,said:false,wait:0});q.plan=b;resp.plan=a;resp=q;} // 센 공을 못 받는지(miss)는 그 공에 한 번 정한 그대로
