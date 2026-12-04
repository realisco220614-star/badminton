// shots.js — 치기: 버튼 하나로 기술 고르기, 떨어질 자리 정하기, 셔틀콕 날리기
// 기술은 "치는 순간 셔틀콕 높이" + "누르는 방향"으로 정해진다 (o.fwd = 네트 쪽, o.back = 뒤쪽, o.rt = 옆줄 쪽)
//   높은 공(2m 위) : 그냥 = 스매시(코트 앞·가운데) / 클리어(코트 뒤) · 뒤쪽 = 클리어 · 네트 쪽 = 드롭
//   중간 공        : 그냥 = 드라이브 · 뒤쪽 = 깊은 드라이브 · 네트 쪽 = 푸시
//   낮은 공(0.9m 아래): 그냥 = 리프트 · 뒤쪽 = 깊은 리프트 · 네트 쪽 = 헤어핀
// 마이크로비트를 휘두르면: 살짝(2600mg 아래) = 네트 쪽과 같음(드롭·푸시·헤어핀), 세게 = 그냥 치기와 같음(스매시·클리어·드라이브·리프트)
const cwNow=()=>cfg.kind==='single'?CW_S:CW_D;
// 네트 가까이(2.3m 안)에서 네트보다 낮은 셔틀콕은 낮은 공으로 본다 (드라이브로는 네트를 넘기 어렵다)
const heightKind=(h,x)=>h>=HIGH?'high':h>=LOW&&!(x!=null&&Math.abs(x)<2.3&&h<NET+.05)?'mid':'low';
function pickShot(p,o){const deep=Math.abs(p.x)>SMASH_ZONE,k=heightKind(sh.y,sh.x);
  if(k==='high')return o.fwd?'drop':o.back||deep?'clear':'smash';
  if(k==='mid')return o.fwd?'push':'drive';
  return o.fwd?'hairpin':'lift';}
// 떨어질 자리 (상대 코트). o.tz 가 있으면 그 옆 위치(컴퓨터가 빈자리를 노릴 때), o.rt 로 옆줄 쪽
function shotTarget(p,key,o){const s=SHOT[key],cw=cwNow(),net=key==='hairpin'||key==='push'||key==='drop';
  const err=(p.human?.1:LV[cfg.lv].err)/(net?p.s.net:1);
  let d=rnd(...(o.back&&s.deep||s.tx));
  if(key==='smash')d=Math.max(2.2,d/p.s.steep**.8); // 날개고: 점프 스매시가 가팔라 더 앞에 꽂힌다
  let tz=Math.abs(o.rt||0)>.4?Math.sign(o.rt)*rnd(cw-.75,cw-.3):o.tz!=null?o.tz:rnd(-cw*.4,cw*.4);
  return [-p.side*(d+rnd(-err,err)),clamp(tz+rnd(-err,err),-cw-.4,cw+.4)];}
// 친다. key = 기술, o = 방향 등. 같은 편이 두 번 치면(셔틀콕이 아직 네트를 안 넘었는데 또 치면) 반칙
function hit(p,key,o){o=o||{};const t=p.team,s=SHOT[key];
  if(!sh.held&&sh.lastTeam===t&&!sh.crossed){lab(p,'✋ 두 번!');point(1-t,'같은 편이 두 번 쳤어요!');return;}
  const [tx,tz]=o.tx!=null?[o.tx,o.tz]:shotTarget(p,key,o);
  const spec=s.spd?{...s,spd:s.spd*(key==='smash'?p.s.smash:p.s.drive)}:s; // 불꽃고 스매시 · 번개고 드라이브·푸시가 더 빠르다
  const y=Math.max(.15,sh.y);let a=aim(sh.x,y,sh.z,tx,tz,spec);
  // 세기가 정해진 기술(스매시·드라이브·푸시)이 네트 가까이에서는 너무 세서 밖으로 나갈 수 있다 → 세기를 줄여 다시 겨눈다
  for(let i=0;i<5&&spec.spd&&inCourt(tx,tz)&&!a.land.caught&&!inCourt(a.land.x,a.land.z);i++){spec.spd*=.85;a=aim(sh.x,y,sh.z,tx,tz,spec);}
  if(sh.y>p.top){p.y=sh.y-p.top;p.ground=false;p.vy=1.2;} // 서서 안 닿는 높은 공은 뛰어서 쳤다
  launch(sh.x,y,sh.z,a.v,t,key);sh.serve=!!s.serve;sh.hitter=p;sh.noHit=.15;sh.pow=Math.hypot(...a.v);
  // 자세·글자·효과
  const right=(p.team?-1:1),bh=(sh.z-p.z)*right<-.15; // 라켓 든 손(오른손) 반대쪽이면 백핸드
  p.pose=famOf(key,bh);p.bh=bh;p.poseD=p.poseT=key==='smash'?.6:.5; // 동작: 맞힌 뒤 팔로스루 → 준비 자세 (render.js)
  if(key==='smash'&&p.ground){p.vy=3.6*p.s.jump;p.ground=false;}
  lab(p,s.n);const T=TM[t];
  fx.push({k:'swing',x:sh.x,z:sh.z,y,t:.3,T:.3,c:key==='smash'?'#ff5a3c':T.c,a0:key==='smash'?-2.4:y<LOW?.6:-1.2});
  if(key==='smash'){flash=.3;shake=.16*p.s.smash;sfx(150,.2,'sawtooth',.28);burst(sh.x,sh.z,y,'#ff7a5a',10);fx.push({k:'img',n:'fx_impact',x:sh.x,z:sh.z,y,t:.35,T:.35,s:.7,grow:.5});}
  else if(key==='clear'||key==='drive'||key==='lift'||key==='long')fx.push({k:'img',n:'fx_burst',x:sh.x,z:sh.z,y,t:.22,T:.22,s:.55,grow:.6}); // 맞는 순간 팡!
  else sfx(key==='drop'||key==='hairpin'||key==='short'?880:key==='push'||key==='drive'?640:520,.07,'triangle',.25);
  // 복식 자리 잡기: 공격하면 앞뒤, 수비하면 좌우. 상대가 공격하면 우리는 수비 자리
  form[t]=s.kind;if(s.kind==='atk'&&key!=='short')form[1-t]='def';
  afterHit(p,key);}
