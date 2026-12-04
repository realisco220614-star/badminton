// input.js — 키보드, 터치 조이스틱. 한 기기에 사람 선수는 한 명 (같이 하려면 방을 만든다)
// 버튼은 둘: 치기(그냥 치기 · 롱 서브) / 짧게(네트 쪽 + 치기 · 짧은 서브)
// ---------- 사람 입력 (화면 기준: ↑ = 화면 위쪽) ----------
const keys={},joy={x:0,y:0,on:false,id:null,cx:0,cy:0};
let keySet='arrows'; // 마지막으로 쓴 이동 키 (안내 글에 맞는 치기 키를 보여 준다)
const meP=()=>P.find(p=>p.me);
// 이 기기의 선수: 방향키·WASD·조이스틱 / 다른 기기의 선수(방장 기기에서): 받은 움직임
function humanMove(p){let up=0,rt=0;
  if(p.me){rt=(keys.ArrowRight||keys.KeyD?1:0)-(keys.ArrowLeft||keys.KeyA?1:0);up=(keys.ArrowUp||keys.KeyW?1:0)-(keys.ArrowDown||keys.KeyS?1:0);if(joy.on){rt=joy.x;up=-joy.y;}}
  else if(p.netMv){[up,rt]=p.netMv;}
  const l=Math.hypot(up,rt);return l>1?[up/l,rt/l]:[up,rt];} // [x 방향, z 방향]
// what: short(짧게 = 네트 쪽 + 치기) · long(치기 = 그냥 치기). 방에 들어간 기기는 방장에게 보낸다
function press(what){if(!playing())return;if(ONL.role==='client'){netSend({t:'hit',w:what});return;}
  const p=meP();if(p){p.want.hit=true;p.want[what]=true;}}
const KEYMAP={BracketLeft:'long',Enter:'long',Space:'long',BracketRight:'short',Quote:'short',KeyV:'short',KeyC:'short'}; // [·엔터·스페이스 = 치기, ]·V = 짧게
const typing=e=>/^(INPUT|TEXTAREA)$/.test((e.target&&e.target.tagName)||'');
addEventListener('keydown',e=>{if(typing(e))return;const pl=playing();if(pl&&(/^Arrow/.test(e.code)||e.code==='Space'))e.preventDefault();
  if(/^Arrow/.test(e.code))keySet='arrows';else if(/^Key[WASD]$/.test(e.code))keySet='wasd';
  if(e.repeat)return;keys[e.code]=true;const k=KEYMAP[e.code];if(k)press(k);if(e.code==='Escape'&&pl)pause('');});
addEventListener('keyup',e=>{keys[e.code]=false;});
addEventListener('blur',()=>{for(const k in keys)keys[k]=false;});
const tbind=(id,what)=>{const b=$(id);b.addEventListener('pointerdown',e=>{e.preventDefault();b.classList.add('down');press(what);});
  for(const ev of['pointerup','pointercancel','pointerleave'])b.addEventListener(ev,()=>b.classList.remove('down'));};
tbind('tH','long');tbind('tS','short'); // 화면 버튼: 치기(그냥 치기 · 서브는 롱) / 짧게(드롭·푸시·헤어핀 · 서브는 짧게)
const jz=$('joy'),jb=$('joyB'),jk=$('joyK'),JR=50;
function joyHome(){jb.style.left='22px';jb.style.top=(innerHeight-150)+'px';jk.style.transform='';}
jz.addEventListener('pointerdown',e=>{e.preventDefault();if(joy.on)return;joy.on=true;joy.id=e.pointerId;joy.cx=e.clientX;joy.cy=e.clientY;jb.style.left=(e.clientX-58)+'px';jb.style.top=(e.clientY-58)+'px';try{jz.setPointerCapture(e.pointerId);}catch(_){}});
jz.addEventListener('pointermove',e=>{if(!joy.on||e.pointerId!==joy.id)return;let dx=e.clientX-joy.cx,dy=e.clientY-joy.cy;const l=Math.hypot(dx,dy);if(l>JR){dx*=JR/l;dy*=JR/l;}jk.style.transform='translate('+dx+'px,'+dy+'px)';joy.x=dx/JR;joy.y=dy/JR;});
const joyEnd=e=>{if(e.pointerId!==joy.id)return;joy.on=false;joy.x=joy.y=0;joyHome();};jz.addEventListener('pointerup',joyEnd);jz.addEventListener('pointercancel',joyEnd);
let touchOn=false;
function touchUI(){const coarse=matchMedia('(pointer:coarse)').matches;touchOn=coarse&&(playing()||state==='end')&&!!meP();
  $('touch').classList.toggle('hide',!touchOn||(paused&&!ONL.role)||state==='end');if(touchOn)joyHome();}
const note=t=>{$('note').textContent=t||'';};
function playing(){return state==='serve'||state==='rally'||state==='point';}
