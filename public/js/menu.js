// menu.js — 시작 화면: 혼자 연습 · 방 만들기 · 방 들어가기, 종목·학교·점수·듀스·실력·도우미, 방 자리표. 멈춤·끝 화면 버튼
document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing()&&!ONL.role)pause('');}); // 온라인 경기는 멈추지 않는다
// ---------- 메뉴 ----------
function changed(){save();lobbySend();menuUI();} // 방장이 설정을 바꾸면 방에 들어온 기기에도 보낸다
function seg(el,opts,get,set){el.innerHTML='';for(const [v,l] of opts){const b=document.createElement('button');b.textContent=l;b.className=get()===v?'on':'';
  b.onclick=()=>{set(v);changed();[...el.children].forEach((x,i)=>x.classList.toggle('on',opts[i][0]===get()));};el.appendChild(b);}}
function renderSchools(){for(const t of[0,1]){const el=$('sch'+t);el.innerHTML='';SCH.forEach((s,i)=>{const b=document.createElement('button');b.className='sch'+(cfg.sch[t]===i?' on':'');b.style.background=s.c;
    b.innerHTML='<b><img class="em" alt=""></b><span></span>';b.querySelector('img').src=emblemSrc(i);b.firstChild.append(s.n);b.lastChild.textContent=s.trait;b.onclick=()=>{cfg.sch[t]=i;renderSchools();changed();};el.appendChild(b);});
  const s=SCH[cfg.sch[t]];$('st'+t).innerHTML=STAT.map(([n,f])=>'<span>'+n+'</span><span class="bar"><i style="width:'+Math.round(clamp(f(s),.15,1)*100)+'%;background:'+s.c+'"></i></span>').join('');}}
seg($('playSeg'),[['solo','🏸 혼자 연습'],['host','🏠 방 만들기'],['join','🚪 방 들어가기']],()=>cfg.play,v=>{cfg.play=v;note('');});
// 종목: 단식(1:1) / 복식(2:2). 방에 3명 넘게 있으면 단식으로 못 바꾼다
seg($('kindSeg'),[['single','🏸 단식 (1:1)'],['double','🏸🏸 복식 (2:2)']],()=>cfg.kind,v=>{
  if(v==='single'&&ONL.role==='host'&&ONL.members.length>2){note('단식은 2명까지예요. 방에 3명 이상 있어서 복식만 할 수 있어요.');return;}
  cfg.kind=v;if(ONL.role==='host')fixSeats();});
seg($('goalSeg'),[[11,'11점'],[15,'15점'],[21,'21점']],()=>cfg.target,v=>{cfg.target=v;deuceUI();});
function deuceUI(){seg($('deuceSeg'),[[false,'끄기'],[true,'켜기 (2점 차, 최대 '+CAP[cfg.target]+'점)']],()=>cfg.deuce,v=>cfg.deuce=v);}
deuceUI();
seg($('lvSeg'),[['easy','쉬움'],['normal','보통'],['hard','어려움']],()=>cfg.lv,v=>cfg.lv=v);
seg($('asSeg'),[[true,'켜기 (셔틀콕 쪽으로 따라가기)'],[false,'끄기']],()=>cfg.assist,v=>{cfg.assist=v;if(ONL.role==='client')netSend({t:'as',v});}); // 도우미는 기기마다 따로
$('nameIn').value=cfg.name;$('nameIn').oninput=()=>{cfg.name=$('nameIn').value.slice(0,8);save();};
$('codeIn').oninput=()=>{$('codeIn').value=$('codeIn').value.replace(/\D/g,'').slice(0,4);};
$('codeIn').onkeydown=e=>{if(e.key==='Enter')$('startBtn').click();};
// 방 자리표: 아래 팀·위 팀 자리마다 사람 이름 또는 컴퓨터. 방장은 이름을 눌러 자리(팀)를 바꿀 수 있다
function renderSeats(){const el=$('plist');el.innerHTML='';const host=ONL.role==='host';
  for(const s of SEATS[cfg.kind]){const team=s<2?0:1,sc=SCH[cfg.sch[team]],m=ONL.members.find(m=>m.seat===s),mine=m&&(host?m.me:s===ONL.seat);
    const row=document.createElement(host&&m?'button':'div');row.className='pl'+(mine?' me':'')+(host&&m?' click':'');
    const tg=document.createElement('span');tg.className='tag';tg.style.background=sc.c;tg.textContent=(team?'⬆ ':'⬇ ')+sc.n;row.appendChild(tg);
    const nm=document.createElement('span');nm.className='pname';nm.textContent=m?(mine?'⭐ ':'🙂 ')+m.name+(mine?' (나)':''):'🤖 컴퓨터';row.appendChild(nm);
    if(host&&m){row.title='눌러서 자리 바꾸기';row.onclick=()=>cycleSeat(m);const ic=document.createElement('span');ic.className='swap';ic.textContent='⇄';row.appendChild(ic);}
    el.appendChild(row);}}
let loadPct=null; // 그림 불러오기 (선수 그림을 다 받기 전에 시작하면 예전 그림으로 보였다)
// 지금 고른 놀이와 방 상태에 맞게 메뉴를 보여 준다
function menuUI(){const play=cfg.play,host=ONL.role==='host',cl=ONL.role==='client',room=host||cl,busy=ONL.busy,show=(id,v)=>$(id).classList.toggle('hide',!v);
  show('playRow',!room&&!busy);show('joinRow',play==='join'&&!room);show('nameRow',play!=='solo'&&!room);
  show('setBox',play==='solo'||play==='host'&&!cl);show('roomBox',room);show('roomInfo',cl);
  $('lvLab').textContent=play==='solo'?'컴퓨터':'빈자리 컴퓨터';
  if(room){$('roomCode').textContent=ONL.code;
    $('roomTip').textContent=host?'친구에게 방 번호를 알려 주세요! 친구는 "방 들어가기"에서 번호를 넣어요. 이름을 누르면 자리(팀)를 바꿔요. 빈자리는 컴퓨터가 맡아요.':'방장이 경기를 시작하면 바로 시작돼요.';
    renderSeats();}
  if(cl){const a=SCH[cfg.sch[0]],b=SCH[cfg.sch[1]];$('roomInfo').textContent=(cfg.kind==='single'?'단식 (1:1)':'복식 (2:2)')+' · '+a.n+' 대 '+b.n+' · '+cfg.target+'점'+(cfg.deuce?' · 듀스':'');}
  renderSchools();
  const b=$('startBtn');let lab=play==='solo'?'▶ 경기 시작':play==='host'?(host?'▶ 경기 시작':'🏠 방 만들기'):'🚪 들어가기',dis=false;
  if(cl){lab='방장이 시작하기를 기다려요…';dis=true;}else if(busy){lab='연결하는 중…';dis=true;}
  else if(loadPct!=null&&(play==='solo'||host)){lab='그림 불러오는 중 '+loadPct+'%';dis=true;}
  b.textContent=lab;b.disabled=dis;show('leaveBtn',room||busy);$('leaveBtn').textContent=busy?'취소':'방 나가기';}
{const t0=performance.now();const tick=()=>{const [n,all]=assetProgress();
  if(n>=all||performance.now()-t0>15000){loadPct=null;menuUI();return;}
  loadPct=Math.round(n/all*100);menuUI();setTimeout(tick,150);};tick();}
$('startBtn').onclick=()=>{note('');const play=cfg.play;
  if(play==='solo'){ROSTER=[{seat:SEATS[cfg.kind][0],name:myName('나'),me:true,assist:cfg.assist}];startMatch();}
  else if(play==='host'){if(ONL.role!=='host'){hostRoom();return;}
    ROSTER=ONL.members.map(m=>({seat:m.seat,name:m.name,me:!!m.me,conn:m.conn||null,assist:m.me?cfg.assist:m.assist}));startMatch();}
  else if(!ONL.role)joinRoom($('codeIn').value);};
$('leaveBtn').onclick=()=>{netReset();note('');menuUI();};
function pause(m){if(state==='end'||state==='menu')return;paused=true;$('pauseMsg').textContent=m||(ONL.role?'온라인 경기는 멈추지 않아요! 빨리 돌아가요.':'');
  $('quitBtn').textContent=ONL.role==='host'?'방으로 돌아가기':ONL.role==='client'?'방 나가기':'처음으로';$('pauseOv').classList.remove('hide');touchUI();}
$('pauseBtn').onclick=()=>pause('');
$('resumeBtn').onclick=()=>{paused=false;$('pauseOv').classList.add('hide');touchUI();last=performance.now();};
function home(){state='menu';paused=false;P=[];TM=[];sh.live=false;sh.held=true;['pauseOv','endOv','hud','pauseBtn'].forEach(id=>$(id).classList.add('hide'));$('menu').classList.remove('hide');menuUI();touchUI();resize();}
// 처음으로: 방장은 모두 방(자리표)으로 돌아가고, 들어온 기기는 방에서 나간다
const back=()=>{if(ONL.role==='client'){netReset();home();return;}home();lobbySend();};
$('quitBtn').onclick=back;$('homeBtn').onclick=back;$('againBtn').onclick=()=>{if(ONL.role!=='client')startMatch();};
document.addEventListener('contextmenu',e=>e.preventDefault());
menuUI();
