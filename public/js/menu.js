// menu.js — 시작 화면 메뉴(종목·학교·2P·점수·듀스·실력·도우미·조작 방식·마이크로비트), 멈춤·끝 화면 버튼
document.addEventListener('visibilitychange',()=>{if(document.hidden&&(state==='serve'||state==='rally'))pause('');});
// ---------- 메뉴 ----------
function seg(el,opts,get,set){el.innerHTML='';for(const [v,l] of opts){const b=document.createElement('button');b.textContent=l;b.className=get()===v?'on':'';
  b.onclick=()=>{set(v);save();[...el.children].forEach((x,i)=>x.classList.toggle('on',opts[i][0]===get()));};el.appendChild(b);}}
function renderSchools(){for(const t of[0,1]){const el=$('sch'+t);el.innerHTML='';SCH.forEach((s,i)=>{const b=document.createElement('button');b.className='sch'+(cfg.sch[t]===i?' on':'');b.style.background=s.c;
    b.innerHTML='<b><img class="em" alt=""></b><span></span>';b.querySelector('img').src=emblemSrc(i);b.firstChild.append(s.n);b.lastChild.textContent=s.trait;b.onclick=()=>{cfg.sch[t]=i;save();renderSchools();renderPlayers();};el.appendChild(b);});
  const s=SCH[cfg.sch[t]];$('st'+t).innerHTML=STAT.map(([n,f])=>'<span>'+n+'</span><span class="bar"><i style="width:'+Math.round(clamp(f(s),.15,1)*100)+'%;background:'+s.c+'"></i></span>').join('');}}
// 종목: 단식(1:1) / 복식(2:2). 단식에는 협동·4P 가 없다
function kindUI(){seg($('kindSeg'),[['single','🏸 단식 (1:1)'],['double','🏸🏸 복식 (2:2)']],()=>cfg.kind,v=>{cfg.kind=v;if(!HUMANS[v][cfg.mode])cfg.mode='vs';save();modeUI();renderPlayers();});}
// 2P 켜기/끄기 → 경기 방식(1P 혼자, 2P 대결, 2P 협동, 4P 팀전)
function modeUI(){const dbl=cfg.kind==='double',opts=[[false,'끄기 (1P 혼자)'],[true,dbl?'켜기 (2P 함께)':'켜기 (1P 대 2P)']];if(dbl)opts.push(['four','4P 모두']);
  seg($('p2Seg'),opts,()=>cfg.mode==='team'?'four':cfg.mode!=='solo',v=>{
    cfg.mode=v==='four'?'team':v?(dbl&&cfg.p2side==='coop'?'coop':'vs'):'solo';save();modeUI();renderPlayers();});
  seg($('sideSeg'),[['vs','상대 팀 (대결)'],['coop','우리 팀 (협동)']],()=>cfg.mode==='coop'?'coop':'vs',v=>{cfg.p2side=v;cfg.mode=v;save();modeUI();renderPlayers();});
  $('p2SideRow').classList.toggle('hide',!(dbl&&(cfg.mode==='vs'||cfg.mode==='coop')));}
kindUI();modeUI();
seg($('goalSeg'),[[11,'11점'],[15,'15점'],[21,'21점']],()=>cfg.target,v=>{cfg.target=v;deuceUI();});
function deuceUI(){seg($('deuceSeg'),[[false,'끄기'],[true,'켜기 (2점 차, 최대 '+CAP[cfg.target]+'점)']],()=>cfg.deuce,v=>cfg.deuce=v);}
deuceUI();
seg($('lvSeg'),[['easy','쉬움'],['normal','보통'],['hard','어려움']],()=>cfg.lv,v=>cfg.lv=v);
seg($('asSeg'),[[true,'켜기 (셔틀콕 쪽으로 따라가기)'],[false,'끄기']],()=>cfg.assist,v=>cfg.assist=v);
// 사람 선수마다: 조작 방식, 마이크로비트 연결·앞뒤 반대·연결 확인
function renderPlayers(){const el=$('plist');el.innerHTML='';let n=0;const hs=HUMANS[cfg.kind][cfg.mode];
  for(const s of hs){const num=++n,team=s<2?0:1,sc=SCH[cfg.sch[team]],row=document.createElement('div');row.className='pl';
    const tg=document.createElement('span');tg.className='tag';tg.style.background=sc.c;tg.textContent=(team?'⬆ ':'⬇ ')+sc.n+' '+num+'P';row.appendChild(tg);
    const sg=document.createElement('span');sg.className='seg';row.appendChild(sg);seg(sg,INPUTS,()=>cfg.inp[num],v=>{cfg.inp[num]=v;renderPlayers();});
    if(cfg.inp[num]==='mb'){const c=MB[num],b=document.createElement('button');b.className='cbtn'+(c&&c.on?' ok':'');
      b.textContent=c&&c.busy?'연결하는 중…':c&&c.on?'✅ 연결됨 (누르면 끊기)':'🎮 연결하기';b.onclick=()=>mbConnect(num);row.appendChild(b);
      const f=document.createElement('button');f.className='cbtn flat';f.textContent=cfg.flip[num]?'↕ 앞뒤 반대 ✔':'↕ 앞뒤 반대';f.onclick=()=>{cfg.flip[num]=!cfg.flip[num];save();renderPlayers();};row.appendChild(f);
      if(c&&c.on){const lv=document.createElement('span');lv.className='mblive';lv.id='mbLive'+num;lv.title='기울이면 화살표가 바뀌어요';lv.textContent='●';row.appendChild(lv);}}
    el.appendChild(row);}
  const ai=SEATS[cfg.kind].length-hs.length;if(ai){const d=document.createElement('div');d.className='sub';d.style.margin='0';d.textContent='나머지 '+ai+'자리는 🤖 컴퓨터가 맡아요';el.appendChild(d);}}
renderSchools();renderPlayers();
{const b=$('startBtn'),t0=performance.now(),lab=b.textContent;const tick=()=>{const [n,all]=assetProgress();
  if(n>=all||performance.now()-t0>15000){b.disabled=false;b.textContent=lab;return;}
  b.disabled=true;b.textContent='그림 불러오는 중 '+Math.round(n/all*100)+'%';setTimeout(tick,150);};tick();} // 선수 그림을 다 받기 전에 시작하면 예전 그림으로 보였다
$('startBtn').onclick=()=>{const need=[];let n=0;for(const s of HUMANS[cfg.kind][cfg.mode]){n++;if(cfg.inp[n]==='mb'&&!(MB[n]&&MB[n].on))need.push(n+'P');}
  if(need.length){note(need.join(', ')+' 마이크로비트를 먼저 연결하거나 키보드로 바꿔 주세요.');return;}
  note('');startMatch();};
function pause(m){if(state==='end'||state==='menu')return;paused=true;$('pauseMsg').textContent=m||'';$('pauseOv').classList.remove('hide');pauseMB();touchUI();}
$('pauseBtn').onclick=()=>pause('');
$('resumeBtn').onclick=()=>{paused=false;$('pauseOv').classList.add('hide');touchUI();last=performance.now();};
const home=()=>{state='menu';paused=false;P=[];TM=[];sh.live=false;sh.held=true;['pauseOv','endOv','hud','pauseBtn'].forEach(id=>$(id).classList.add('hide'));$('menu').classList.remove('hide');renderPlayers();touchUI();resize();};
$('quitBtn').onclick=home;$('homeBtn').onclick=home;$('againBtn').onclick=startMatch;
document.addEventListener('contextmenu',e=>e.preventDefault());
