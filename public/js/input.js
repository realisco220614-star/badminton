// input.js — 키보드, 터치 조이스틱, 마이크로비트 (블록 비치발리볼과 같은 조작·같은 마이크로비트 형식)
// 버튼은 '치기' 하나뿐. 마이크로비트는 A·B·로고·휘두르기 모두 치기이고, 휘두른 세기(mg)를 기억해 기술을 바꾼다 (살짝 = 드롭·헤어핀, 세게 = 클리어·스매시)
// ---------- 사람 입력 (화면 기준: ↑ = 화면 위쪽) ----------
const keys={},joy={x:0,y:0,on:false,id:null,cx:0,cy:0};
const humanBy=n=>P.find(p=>p.human&&p.num===n);
function humanMove(p){const m=cfg.inp[p.num];let up=0,rt=0;
  if(m==='arrows'){rt=(keys.ArrowRight?1:0)-(keys.ArrowLeft?1:0);up=(keys.ArrowUp?1:0)-(keys.ArrowDown?1:0);if(joy.on){rt=joy.x;up=-joy.y;}}
  else if(m==='wasd'){rt=(keys.KeyD?1:0)-(keys.KeyA?1:0);up=(keys.KeyW?1:0)-(keys.KeyS?1:0);}
  else{const c=MB[p.num];if(c&&c.on){rt=c.tx;up=-c.ty*(cfg.flip[p.num]?-1:1)*(p.team?-1:1);}} // 마이크로비트: 앞으로 기울이면 네트 쪽 (위 팀은 화면 아래가 네트)
  const l=Math.hypot(up,rt);return l>1?[up/l,rt/l]:[up,rt];} // [x 방향, z 방향]
function press(m,what){for(const p of P)if(p.human&&cfg.inp[p.num]===m){p.want.hit=true;if(what!=='hit')p.want[what]=true;}} // what: hit(키보드) · short(짧게 버튼 = 네트 쪽 + 치기) · long(치기 버튼 = 그냥 치기)
const KEYMAP={BracketLeft:['arrows','long'],Enter:['arrows','long'],BracketRight:['arrows','short'],Quote:['arrows','short'],Space:['wasd','long'],KeyV:['wasd','short'],KeyC:['wasd','short']}; // 화면 버튼과 같게 — 1P: [·엔터 = 치기, ] = 짧게 · 2P: 스페이스 = 치기, V = 짧게
addEventListener('keydown',e=>{const playing=state==='serve'||state==='rally'||state==='point';if(playing&&(/^Arrow/.test(e.code)||e.code==='Space'))e.preventDefault();
  if(e.repeat)return;keys[e.code]=true;const k=KEYMAP[e.code];if(k)press(k[0],k[1]);if(e.code==='Escape'&&playing)pause('');});
addEventListener('keyup',e=>{keys[e.code]=false;});
addEventListener('blur',()=>{for(const k in keys)keys[k]=false;});
const tbind=(id,what)=>{const b=$(id);b.addEventListener('pointerdown',e=>{e.preventDefault();b.classList.add('down');press('arrows',what);});
  for(const ev of['pointerup','pointercancel','pointerleave'])b.addEventListener(ev,()=>b.classList.remove('down'));};
tbind('tH','long');tbind('tS','short'); // 화면 버튼: 치기(그냥 치기 · 서브는 롱) / 짧게(드롭·푸시·헤어핀 · 서브는 짧게)
const jz=$('joy'),jb=$('joyB'),jk=$('joyK'),JR=50;
function joyHome(){jb.style.left='22px';jb.style.top=(innerHeight-150)+'px';jk.style.transform='';}
jz.addEventListener('pointerdown',e=>{e.preventDefault();if(joy.on)return;joy.on=true;joy.id=e.pointerId;joy.cx=e.clientX;joy.cy=e.clientY;jb.style.left=(e.clientX-58)+'px';jb.style.top=(e.clientY-58)+'px';try{jz.setPointerCapture(e.pointerId);}catch(_){}});
jz.addEventListener('pointermove',e=>{if(!joy.on||e.pointerId!==joy.id)return;let dx=e.clientX-joy.cx,dy=e.clientY-joy.cy;const l=Math.hypot(dx,dy);if(l>JR){dx*=JR/l;dy*=JR/l;}jk.style.transform='translate('+dx+'px,'+dy+'px)';joy.x=dx/JR;joy.y=dy/JR;});
const joyEnd=e=>{if(e.pointerId!==joy.id)return;joy.on=false;joy.x=joy.y=0;joyHome();};jz.addEventListener('pointerup',joyEnd);jz.addEventListener('pointercancel',joyEnd);
let touchOn=false;
function touchUI(){const coarse=matchMedia('(pointer:coarse)').matches;touchOn=coarse&&(state==='serve'||state==='rally'||state==='point'||state==='end')&&P.some(p=>p.human&&cfg.inp[p.num]==='arrows');
  $('touch').classList.toggle('hide',!touchOn||paused||state==='end');if(touchOn)joyHome();}
// ---------- 마이크로비트 (블루투스 UART: x,y,A,B,로고 또는 힘) ----------
const MB={},UART='6e400001-b5a3-f393-e0a9-e50e24dcca9e',TXC='6e400002-b5a3-f393-e0a9-e50e24dcca9e',RXC='6e400003-b5a3-f393-e0a9-e50e24dcca9e';
const note=t=>{$('note').textContent=t||'';};
const playing=()=>state==='serve'||state==='rally'||state==='point';
async function mbConnect(n){const old=MB[n];if(old&&old.on){old.manual=true;try{old.dev.gatt.disconnect();}catch(_){}return;}
  if(!navigator.bluetooth){note('이 브라우저는 블루투스 연결이 안 돼요. 컴퓨터·안드로이드는 크롬, 아이폰·아이패드는 Bluefy 앱으로 열어 주세요.');return;}
  const c={on:false,busy:true,tx:0,ty:0,a:0,b:0,s:0,swT:0,sw:null,buf:'',dev:null,hitT:0};MB[n]=c;renderPlayers();note('');
  try{const dev=await navigator.bluetooth.requestDevice({filters:[{namePrefix:'BBC micro:bit'}],optionalServices:[UART]});c.dev=dev;
    dev.addEventListener('gattserverdisconnected',()=>{c.on=false;c.tx=c.ty=0;renderPlayers();
      if(playing()&&!c.manual)pause(n+'P 마이크로비트 연결이 끊겼어요. 아래 버튼으로 다시 연결해 주세요.');c.manual=false;});
    await mbLink(n,c);note(n+'P 마이크로비트 연결 완료!');}
  catch(e){c.on=false;if(!e||e.name!=='NotFoundError')note('연결 실패! 마이크로비트 프로그램과 블루투스를 확인해 주세요. (Claude 화면 안에서는 막힐 수 있어요)');}
  c.busy=false;renderPlayers();}
// 이미 고른 마이크로비트에 연결 (처음 연결과 다시 연결에 같이 쓴다)
async function mbLink(n,c){const svc=await (await c.dev.gatt.connect()).getPrimaryService(UART),tx=await svc.getCharacteristic(TXC);
  c.buf='';if(!c.listening){tx.addEventListener('characteristicvaluechanged',e=>mbData(n,new TextDecoder().decode(e.target.value)));c.listening=tx;}
  else if(c.listening!==tx)tx.addEventListener('characteristicvaluechanged',e=>mbData(n,new TextDecoder().decode(e.target.value)));
  await tx.startNotifications();
  try{const rx=await svc.getCharacteristic(RXC);await rx.writeValue(new TextEncoder().encode(n+'\n'));}catch(_){} // 마이크로비트 화면에 선수 번호
  c.on=true;}
// 멈춤 화면의 '다시 연결': 같은 마이크로비트라 기기 고르는 창 없이 바로 연결한다
async function mbReconnect(n){const c=MB[n];if(!c||!c.dev||c.busy)return;c.busy=true;pauseMB();
  try{await mbLink(n,c);$('pauseMsg').textContent=n+'P 다시 연결됐어요! ▶ 이어 하기를 눌러 주세요.';}
  catch(e){$('pauseMsg').textContent=n+'P 다시 연결 실패. 마이크로비트 전원과 프로그램을 확인하고 한 번 더 눌러 주세요.';}
  c.busy=false;renderPlayers();pauseMB();}
// 멈춤 화면에 끊긴 마이크로비트마다 '다시 연결' 버튼
function pauseMB(){const el=$('pauseMB');el.innerHTML='';if(state==='menu'||!P.length)return;
  for(const p of P){if(!p.human||cfg.inp[p.num]!=='mb')continue;const c=MB[p.num];if(!c||c.on||!c.dev)continue;
    const b=document.createElement('button');b.className='cbtn';b.textContent=c.busy?p.num+'P 연결하는 중…':'🎮 '+p.num+'P 다시 연결';b.onclick=()=>mbReconnect(p.num);el.appendChild(b);}}
function mbData(n,s){const c=MB[n];c.buf+=s;let k;const dz=v=>{v=clamp(v/450,-1,1);return Math.abs(v)<.2?0:v;};
  while((k=c.buf.indexOf('\n'))>=0){const v=c.buf.slice(0,k).trim().split(',').map(Number);c.buf=c.buf.slice(k+1);if(v.length<5||v.some(isNaN))continue;
    c.tx=dz(v[0]);c.ty=dz(v[1]);const p=humanBy(n),me=p&&cfg.inp[n]==='mb',now=performance.now();
    const btn=v[2]&&!c.a||v[3]&&!c.b||v[4]===1&&c.s!==1,swing=v[4]>1900&&c.s<1500&&now-c.swT>350;
    if(swing){c.swT=now;c.sw={t:now,peak:v[4]};}else if(c.sw&&now-c.sw.t<250&&v[4]>c.sw.peak)c.sw.peak=v[4]; // 휘두르는 동안 가장 센 값
    if(me&&(btn||swing)){p.want.hit=true;p.want.swing=swing?c.sw:null;} // 버튼은 세기 없음(보통 치기)
    if(btn||swing)c.hitT=now;
    c.a=v[2];c.b=v[3];c.s=v[4];}
  if(c.buf.length>200)c.buf='';mbLive(n);}
// 시작 화면의 연결 확인: 기울인 방향(앞뒤 반대 적용)과 치기·점프가 들어오는지 보여 준다
function mbLive(n){const el=$('mbLive'+n),c=MB[n];if(!el||!c)return;const now=performance.now(),up=-c.ty*(cfg.flip[n]?-1:1),rt=c.tx;
  const dir=Math.abs(up)<.05&&Math.abs(rt)<.05?'●':Math.abs(up)>Math.abs(rt)?(up>0?'⬆':'⬇'):(rt>0?'➡':'⬅');
  el.textContent=dir+(now-c.hitT<400?(c.sw&&now-c.sw.t<400?(c.sw.peak>=2600?' 세게!':' 살짝!'):' 치기!'):'');}
