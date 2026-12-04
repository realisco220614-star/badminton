// net.js — 방 만들기·들어가기: 서로 다른 기기(휴대폰·태블릿·컴퓨터)끼리 1:1·2:2
// 서버 없이 기기끼리 바로 잇는다 (WebRTC, PeerJS). 처음 만날 때만 PeerJS 공개 연결 도우미(0.peerjs.com)를 거친다.
// 방 번호 4자리 = 방장 기기 이름. 방장 기기가 경기를 모두 계산하고(빈자리 컴퓨터 선수 포함),
// 들어온 기기는 움직임·치기만 보내고, 1초에 30번 받는 경기 상태를 부드럽게 이어 그린다.
// 시험용: 주소에 ?net=local 을 붙이면 같은 브라우저의 탭끼리 BroadcastChannel 로 잇는다 (&lag=밀리초 로 늦게 보내기)
const ONL={role:null,peer:null,busy:false,code:'',members:[],host:null,seat:-1,sfxQ:[],snapT:0,pathRef:null,pathN:0,mv:[0,0],mvT:0,ip:null,rxT:0};
const ROOM_PRE='blockbdm-room-',NET_LOCAL=/[?&]net=local\b/.test(location.search),NET_LAG=+((location.search.match(/[?&]lag=(\d+)/)||[])[1]||0);
const myName=d=>(cfg.name||'').trim().slice(0,8)||d;
// ---------- 같은 브라우저 탭끼리 (시험용, PeerJS 와 같은 모양) ----------
class LocalConn{constructor(pp,peer,cid){this.pp=pp;this.peer=peer;this.cid=cid;this.h={};this.open=false;}
  on(e,f){(this.h[e]=this.h[e]||[]).push(f);return this;} emit(e,...a){(this.h[e]||[]).forEach(f=>f(...a));}
  send(d){if(this.open)this.pp.post({k:'data',to:this.peer,cid:this.cid,d:JSON.parse(JSON.stringify(d))});}
  close(){if(!this.open)return;this.open=false;this.pp.post({k:'close',to:this.peer,cid:this.cid});delete this.pp.conns[this.cid];setTimeout(()=>this.emit('close'),0);}}
class LocalPeer{constructor(id){this.id=id||'p'+Math.random().toString(36).slice(2,9);this.nonce=Math.random().toString(36).slice(2);this.h={};this.conns={};this.dead=false;
    this.bc=new BroadcastChannel('bdnet');this.bc.onmessage=e=>this.got(e.data);this.post({k:'who',to:this.id,n:this.nonce});
    setTimeout(()=>{if(!this.dead)this.emit('open',this.id);},150);}
  on(e,f){(this.h[e]=this.h[e]||[]).push(f);return this;} emit(e,...a){(this.h[e]||[]).forEach(f=>f(...a));}
  post(m){m.from=this.id;const go=()=>{try{this.bc.postMessage(m);}catch(_){}};NET_LAG?setTimeout(go,NET_LAG):go();}
  got(m){if(this.dead)return;
    if(m.k==='who'){if(m.to===this.id&&m.n!==this.nonce)this.post({k:'taken',to:m.n});return;}
    if(m.k==='taken'){if(m.to===this.nonce){this.dead=true;this.emit('error',{type:'unavailable-id'});}return;}
    if(m.to!==this.id)return;let c=this.conns[m.cid];
    if(m.k==='conn'){c=new LocalConn(this,m.from,m.cid);this.conns[m.cid]=c;c.open=true;this.emit('connection',c);this.post({k:'ack',to:m.from,cid:m.cid});setTimeout(()=>c.emit('open'),0);}
    else if(!c)return;else if(m.k==='ack'){c.open=true;clearTimeout(c.tm);c.emit('open');}
    else if(m.k==='data'){if(c.open)c.emit('data',m.d);}
    else if(m.k==='close'){c.open=false;delete this.conns[m.cid];c.emit('close');}}
  connect(to){const cid=Math.random().toString(36).slice(2),c=new LocalConn(this,to,cid);this.conns[cid]=c;this.post({k:'conn',to,cid});
    c.tm=setTimeout(()=>{if(!c.open){delete this.conns[cid];this.emit('error',{type:'peer-unavailable'});}},2500);return c;}
  destroy(){if(this.dead)return;for(const c of Object.values(this.conns))c.close();this.dead=true;this.destroyed=true;setTimeout(()=>this.bc.close(),300);}}
// PeerJS 는 방을 만들거나 들어갈 때만 불러온다 (게임 폴더의 파일 → 안 되면 CDN)
let peerLib=null;
function loadPeer(){if(NET_LOCAL)return Promise.resolve(LocalPeer);if(window.Peer)return Promise.resolve(window.Peer);
  return peerLib=peerLib||new Promise((ok,no)=>{const add=(src,next)=>{const s=document.createElement('script');s.src=src;s.onload=()=>window.Peer?ok(window.Peer):next();s.onerror=next;document.head.appendChild(s);};
    add('js/vendor/peerjs.min.js'+vq,()=>add('https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js',()=>{peerLib=null;no(new Error('peerjs'));}));});}
function netReset(){const pr=ONL.peer;ONL.peer=null;try{pr&&pr.destroy();}catch(_){}
  Object.assign(ONL,{role:null,busy:false,code:'',members:[],host:null,seat:-1,sfxQ:[],ip:null,pathRef:null});ROSTER=[];}
function netErr(e){const t=e&&e.type,m=t==='peer-unavailable'?'그 번호의 방이 없어요. 방 번호를 다시 확인해 주세요.'
  :t==='browser-incompatible'?'이 브라우저는 방 놀이가 안 돼요. 크롬·사파리·엣지 최신판으로 열어 주세요.'
  :t==='timeout'?'방에 닿지 않아요. 두 기기 모두 인터넷이 되는지 확인해 주세요. (학교·회사 인터넷은 기기끼리 잇기를 막을 수도 있어요)'
  :t==='lib'?'방 놀이 프로그램을 불러오지 못했어요. 인터넷을 확인해 주세요.'
  :'연결 도우미 서버에 닿지 않아요. 인터넷을 확인해 주세요. (학교 인터넷이 막을 수도 있어요)';
  netReset();if(state!=='menu')home();menuUI();note(m);}
function netLost(m){netReset();home();note(m);}
addEventListener('pagehide',()=>{try{ONL.peer&&ONL.peer.destroy();}catch(_){}});
const R3=v=>typeof v==='number'?Math.round(v*1000)/1000:v,R2=v=>Math.round(v*100)/100;
const rObj=o=>{if(!o||typeof o!=='object')return o;const r={};for(const k in o){const v=o[k];if(typeof v!=='object'||v===null)r[k]=R3(v);}return r;};
// ================= 방장 기기 =================
async function hostRoom(){netReset();ONL.busy=true;menuUI();note('방을 만드는 중…');let Lib;
  try{Lib=await loadPeer();}catch(_){return netErr({type:'lib'});}
  const tryCode=n=>{const code=String(1000+Math.floor(Math.random()*9000)),pr=new Lib(ROOM_PRE+code,{debug:0});ONL.peer=pr;
    pr.on('open',()=>{if(ONL.peer!==pr)return;ONL.role='host';ONL.busy=false;ONL.code=code;ONL.members=[{me:true,name:myName('방장'),seat:SEATS[cfg.kind][0]}];note('');menuUI();$('roomBox').scrollIntoView({block:'start'});});
    pr.on('error',e=>{if(ONL.peer!==pr)return;if(e.type==='unavailable-id'&&n<6){try{pr.destroy();}catch(_){}tryCode(n+1);return;}
      if(ONL.role==='host'&&(e.type==='peer-unavailable'||e.type==='webrtc'))return;netErr(e);});
    pr.on('connection',c=>{c.on('data',d=>hostData(c,d));c.on('close',()=>hostDrop(c));c.on('error',()=>hostDrop(c));});
    pr.on('disconnected',()=>{if(ONL.peer===pr&&!pr.destroyed)try{pr.reconnect();}catch(_){}});}; // 도우미 서버와 끊겨도 이미 이어진 기기는 계속된다. 새 기기가 들어올 수 있게 다시 잇는다
  tryCode(0);}
const seatOrder=()=>cfg.kind==='single'?[0,2]:[0,2,1,3]; // 들어오는 순서대로: 상대 팀 → 우리 팀 → 상대 팀
function freeSeat(){for(const s of seatOrder())if(!ONL.members.some(m=>m.seat===s))return s;return null;}
function hostData(c,d){if(!d||typeof d!=='object')return;
  if(d.t==='hello'){if(ONL.members.some(m=>m.conn===c))return;const no=why=>{c.send({t:'no',why});setTimeout(()=>{try{c.close();}catch(_){}},600);};
    if(state!=='menu')return no('busy');const seat=freeSeat();if(seat==null)return no('full');
    let nm=String(d.name||'').trim().slice(0,8)||'친구';if(ONL.members.some(m=>m.name===nm))for(let k=2;;k++)if(!ONL.members.some(m=>m.name===nm+k)){nm+=k;break;} // 이름이 같으면 번호를 붙인다
    ONL.members.push({conn:c,name:nm,seat,assist:d.assist!==false});lobbySend();menuUI();sfx(660,.12,'triangle',.2);return;}
  const m=ONL.members.find(m=>m.conn===c);if(!m)return;const p=P.find(p=>p.conn===c&&p.human);
  if(d.t==='as'){m.assist=!!d.v;if(p)p.assist=m.assist;return;}
  if(!p)return;
  if(d.t==='mv')p.netMv=[clamp(+d.u||0,-1,1),clamp(+d.r||0,-1,1)];
  else if(d.t==='hit'&&playing()){p.want.hit=true;p.want[d.w==='short'?'short':'long']=true;}}
// 나간 기기: 경기 중이면 그 자리를 컴퓨터가 이어서 맡는다
function hostDrop(c){const i=ONL.members.findIndex(m=>m.conn===c);if(i<0)return;const m=ONL.members.splice(i,1)[0],p=P.find(p=>p.conn===c);
  if(p&&state!=='menu'){Object.assign(p,{human:false,conn:null,name:'컴퓨터',netMv:null,assist:true,ai:{wait:0}});say(m.name+' 나갔어요 · 컴퓨터가 대신해요',2.2);}
  lobbySend();menuUI();}
// 다른 사람 자리 바꾸기 (방장이 이름을 누르면 다음 빈자리로)
function cycleSeat(m){const ss=SEATS[cfg.kind],i=ss.indexOf(m.seat);for(let k=1;k<ss.length;k++){const s=ss[(i+k)%ss.length];if(!ONL.members.some(o=>o.seat===s)){m.seat=s;break;}}lobbySend();menuUI();}
function fixSeats(){for(const m of ONL.members)if(!SEATS[cfg.kind].includes(m.seat))m.seat=-1;for(const m of ONL.members)if(m.seat<0)m.seat=freeSeat();}
const netCfg=()=>({kind:cfg.kind,sch:cfg.sch.slice(),target:cfg.target,deuce:cfg.deuce,lv:cfg.lv});
function lobbySend(){if(ONL.role!=='host')return;const mem=ONL.members.map(m=>({name:m.name,seat:m.seat}));
  for(const m of ONL.members)if(m.conn&&m.conn.open)m.conn.send({t:'lobby',cfg:netCfg(),mem,you:m.seat});}
function netStart(){ONL.pathRef=null;ONL.snapT=0;ONL.sfxQ.length=0;const ros=ROSTER.map(r=>({seat:r.seat,name:r.name}));
  for(const m of ONL.members)if(m.conn&&m.conn.open){m.pathN=-1;m.conn.send({t:'start',cfg:netCfg(),ros,you:m.seat});}}
const SNAP_P=['x','z','y','ground','act','pose','poseT','poseD','bh','split','toss','srvLong','anim','label','labelT','emo','emoT','run','face','vs','court','fwd','back','rt','human','name','park'];
const SNAP_S=['x','y','z','vx','vy','vz','live','held','lastTeam','shot','cord','caught','crossed','top','t','serve','noHit','pow'];
function snapP(p){const o={};for(const k of SNAP_P)o[k]=R3(p[k]);o.intent=rObj(p.intent);o.plan=rObj(p.plan);o.ai={leave:!!p.ai.leave,miss:!!p.ai.miss};return o;}
// 1초에 30번(경기가 끝나면 4번) 경기 상태를 보낸다. 날아갈 길(path)은 셔틀콕을 칠 때만 바뀌므로 바뀐 뒤 한 번만
function netHostFrame(now){const q=ONL.sfxQ.splice(0);if(!(playing()||state==='end')||!P.length)return;
  if(now-ONL.snapT<(state==='end'?250:33)){ONL.sfxQ.unshift(...q);return;}ONL.snapT=now;
  if(sh.path!==ONL.pathRef){ONL.pathRef=sh.path;ONL.pathN++;}
  const s={};for(const k of SNAP_S)s[k]=R3(sh[k]);s.land=rObj(sh.land);s.trail=sh.trail.map(a=>a.map(R2));
  const snap={t:'s',st:state,sc:score,sv:P.indexOf(server),rc:P.indexOf(receiver),rs:P.indexOf(resp),stT:R3(stT),form,msg,msgT:R3(msgT),shake:R3(shake),flash:R3(flash),
    p:P.map(snapP),sh:s,fx:fx.map(rObj),parts:parts.slice(-40).map(rObj),sfx:q};
  let path=null;
  for(const m of ONL.members){const c=m.conn;if(!c||!c.open)continue;const dc=c.dataChannel;if(dc&&dc.bufferedAmount>2e5)continue; // 늦은 기기에는 쌓이지 않게 건너뛴다
    try{if(m.pathN!==ONL.pathN){path=path||sh.path.map(rObj);m.pathN=ONL.pathN;c.send({...snap,path});}else c.send(snap);}catch(_){}}}
// ================= 들어온 기기 =================
async function joinRoom(code){code=String(code||'').replace(/\D/g,'');if(code.length!==4){note('방 번호 4자리를 넣어 주세요.');return;}
  netReset();ONL.busy=true;ONL.code=code;menuUI();note('방에 들어가는 중…');let Lib;
  try{Lib=await loadPeer();}catch(_){return netErr({type:'lib'});}
  const pr=new Lib(undefined,{debug:0});ONL.peer=pr;
  pr.on('error',e=>{if(ONL.peer===pr)netErr(e);});
  pr.on('disconnected',()=>{if(ONL.peer===pr&&!pr.destroyed)try{pr.reconnect();}catch(_){}});
  pr.on('open',()=>{if(ONL.peer!==pr)return;const c=pr.connect(ROOM_PRE+code,{serialization:'json',reliable:true});ONL.host=c;
    const tm=setTimeout(()=>{if(ONL.host===c&&!ONL.role)netErr({type:'timeout'});},15000);
    c.on('open',()=>{c.send({t:'hello',name:myName('친구'),assist:cfg.assist});});
    c.on('data',d=>{clearTimeout(tm);if(ONL.host===c)clientData(d);});
    c.on('close',()=>{if(ONL.host===c)netLost(ONL.role?'방장이 방을 닫았어요.':'방에 들어가지 못했어요.');});});}
function netSend(d){const c=ONL.host;if(c&&c.open)try{c.send(d);}catch(_){}}
function clientData(d){if(!d||typeof d!=='object')return;
  if(d.t==='no'){const c=ONL.host;ONL.host=null;netLost(d.why==='full'?'방이 꽉 찼어요.':'지금 경기 중인 방이에요. 경기가 끝나면 다시 들어와 주세요.');return;}
  if(d.t==='lobby'){const first=!ONL.role;ONL.role='client';ONL.busy=false;Object.assign(cfg,d.cfg);ONL.members=d.mem;ONL.seat=d.you;
    if(state!=='menu')home();else{TM=[];menuUI();}if(first){note('');$('roomBox').scrollIntoView({block:'start'});}return;}
  if(d.t==='start'){Object.assign(cfg,d.cfg);ONL.seat=d.you;ROSTER=d.ros.map(r=>({seat:r.seat,name:r.name,me:r.seat===d.you}));
    makePlayers();score=[0,0];fx.length=0;parts=[];state='serve';server=receiver=resp=null;ONL.ip=null;ONL.mvT=0;matchUI();return;}
  if(d.t==='s')applySnap(d);}
function applySnap(d){if(!P.length||state==='menu')return;const now=performance.now(),prev=state;state=d.st;
  if(d.sc[0]!==score[0]||d.sc[1]!==score[1]){score=d.sc;$('s0').textContent=score[0];$('s1').textContent=score[1];}
  server=P[d.sv]||null;receiver=P[d.rc]||null;resp=P[d.rs]||null;stT=d.stT;form=d.form;msg=d.msg;msgT=d.msgT;shake=d.shake;flash=d.flash;
  const dur=ONL.rxT?clamp(now-ONL.rxT,15,120):33,list=[];ONL.rxT=now;
  const move=(o,q)=>{const f=[o.x,o.y,o.z],t=[q.x,q.y,q.z];list.push([o,Math.hypot(t[0]-f[0],t[1]-f[1],t[2]-f[2])>1.5||!ONL.ip?t:f,t]);};
  d.p.forEach((q,i)=>{const p=P[i];if(!p)return;move(p,q);Object.assign(p,q);});
  move(sh,d.sh);Object.assign(sh,d.sh);if(d.path)sh.path=d.path;
  for(const [o,f] of list){o.x=f[0];o.y=f[1];o.z=f[2];}ONL.ip={t:now,dur,list};
  fx.length=0;fx.push(...d.fx);parts=d.parts;for(const a of d.sfx||[])sfx(...a);
  if(state==='end'&&prev!=='end')endUI();if(state!==prev)touchUI();}
// 매 화면: 받은 두 상태 사이를 이어 그리고, 내 움직임을 보낸다 (바뀌었을 때 + 0.2초마다)
function netClientFrame(now){const ip=ONL.ip;
  if(ip){const a=clamp((now-ip.t)/ip.dur,0,1);for(const [o,f,t] of ip.list){o.x=f[0]+(t[0]-f[0])*a;o.y=f[1]+(t[1]-f[1])*a;o.z=f[2]+(t[2]-f[2])*a;}}
  const me=meP();if(me&&playing()){const mv=humanMove(me);
    if(Math.abs(mv[0]-ONL.mv[0])+Math.abs(mv[1]-ONL.mv[1])>.04||now-ONL.mvT>200){ONL.mv=mv;ONL.mvT=now;netSend({t:'mv',u:R2(mv[0]),r:R2(mv[1])});}}}
