// config.js — 공통 도우미, 코트 크기, 학교 능력치, 컴퓨터 실력 표, 설정(bd1.cfg) 불러오기·저장
const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>v<a?a:v>b?b:v,rnd=(a,b)=>a+Math.random()*(b-a);
// ---------- 좌표: x = 코트 길이(아래 팀 x<0, 위 팀 x>0, 네트 x=0), z = 코트 폭(화면 좌우), y = 높이 (m) ----------
// 실제 배드민턴 코트: 길이 13.4, 복식 폭 6.1, 단식 폭 5.18, 네트 1.55
const CT=6.7,CW_D=3.05,CW_S=2.59,NET=1.55,SSL=1.98,DLS=.76; // 반 길이, 복식·단식 반 폭, 네트 높이, 앞 서비스 라인(네트에서), 복식 뒤 서비스 라인(끝선에서)
const NET_D=.76; // 네트 그물 세로 길이 (윗줄에서 아래로)
// ---------- 셔틀콕 ----------
// 가속도 = 중력 − k × 속도 × |속도|. k 는 끝 속도(떨어질 때 더 빨라지지 않는 속도)가 VT 가 되게 정한다 (k = g / VT²)
const G=9.81,VT=6.8,KD=G/(VT*VT);
const DT=1/240; // 계산 한 걸음(초). 시험 비행과 실제 비행이 같은 걸음으로 계산돼 떨어지는 자리가 딱 맞는다
// 기술마다 치는 방법 (아래 팀이 위로 친다고 보고 쓴 값. 위 팀은 x 를 뒤집는다)
// x·y = 시험 비행 버튼으로 칠 때의 자리·높이, ang = 처음 각도(도, 위로 +), spd = 처음 속도(m/s, 스매시처럼 세기가 정해진 기술),
// tx = 떨어질 자리 (네트에서 상대 쪽으로 m), h = 자동 랠리에서 이 높이까지 내려온 셔틀콕을 친다
const SHOT={
 clear:  {n:'🚀 클리어', x:-5.3,y:2.5,ang:36,tx:[5.7,6.4],h:2.5},
 drop:   {n:'🪶 드롭',   x:-5.3,y:2.5,ang:6, tx:[.9,1.9],h:2.5},
 smash:  {n:'💥 스매시!',x:-4.6,y:2.9,spd:32,tx:[3.2,5.6],h:2.9},
 drive:  {n:'⚡ 드라이브',x:-3.6,y:1.3,ang:4, tx:[4.4,6.1],h:1.3},
 hairpin:{n:'🌙 헤어핀', x:-.8, y:.5, ang:58,tx:[.25,.8],h:.5},
 lift:   {n:'⬆ 리프트', x:-1.4,y:.45,ang:52,tx:[5.4,6.4],h:.45},
 short:  {n:'짧은 서브',x:-2.4,y:1.0,ang:16,tx:[2.1,2.7],serve:1},
 long:   {n:'롱 서브',  x:-2.4,y:1.0,ang:56,tx:[5.6,6.3],serve:1}};
// 학교 4곳: 비치발리볼과 같은 이름·색, 배드민턴에서의 효과만 다르다
// spd = 이동 속도, jump = 점프, reach = 손이 닿는 거리, drive = 드라이브·푸시 속도, net = 네트 앞(헤어핀·푸시) 정확도, smash = 스매시 속도, steep = 점프 스매시 각도
const SCH=[
 {n:'번개고',e:'⚡',c:'#ffb400',d:'#1f2a5a',hair:'#2a1a10',trait:'빠른 발 · 드라이브',spd:1.22,jump:1,reach:1,drive:1.18,net:1,smash:1,steep:1},
 {n:'거목고',e:'🌲',c:'#2e9e5b',d:'#123d24',hair:'#3a2a1a',trait:'긴 팔 · 네트 앞 강자',spd:.97,jump:.97,reach:1.3,drive:1,net:1.5,smash:1.03,steep:1},
 {n:'날개고',e:'🪽',c:'#4fb8ff',d:'#1d3f7a',hair:'#1a1a1a',trait:'높은 점프 · 점프 스매시',spd:1.05,jump:1.25,reach:1.05,drive:1,net:1,smash:1.05,steep:1.35},
 {n:'불꽃고',e:'🔥',c:'#ff4d2e',d:'#4a0f0a',hair:'#1a0f0a',trait:'대포 스매시',spd:1,jump:1,reach:1,drive:1,net:1,smash:1.3,steep:1}];
const STAT=[['속도',s=>s.spd/1.25],['점프',s=>s.jump/1.28],['손 길이',s=>s.reach/1.32],['파워',s=>s.smash/1.32]];
const SKIN=['#ffd9b0','#f1c27d','#e0ac69','#c68642'];
// 컴퓨터 실력 (2단계 이후에 숫자를 맞춘다): spd = 이동 속도, err = 노리는 곳 흔들림, dig = 센 스매시·날카로운 드롭을 못 받는 정도
const LV={easy:{spd:3.6,err:.7,dig:.45},normal:{spd:4.3,err:.35,dig:.3},hard:{spd:5,err:.15,dig:.2}};
// 경기 방식: 자리 0·1 = 아래 팀, 2·3 = 위 팀. 단식은 0 과 2 만 쓴다
const HUMANS={single:{solo:[0],vs:[0,2]},double:{solo:[0],vs:[0,2],coop:[0,1],team:[0,1,2,3]}};
const SEATS={single:[0,2],double:[0,1,2,3]};
const INPUTS=[['arrows','⌨ 방향키·터치'],['wasd','⌨ WASD'],['mb','🎮 마이크로비트']];
// 설정: 종목, 학교, 2P, 점수, 듀스, 실력, 도우미, 조작 방식, 마이크로비트 앞뒤 반대 (비치발리볼과 다른 키 bd1.cfg)
const cfg={kind:'single',mode:'solo',target:21,deuce:true,lv:'normal',assist:true,sch:[0,3],inp:{1:'arrows',2:'wasd',3:'mb',4:'mb'},flip:{}};
try{const s=JSON.parse(localStorage.getItem('bd1.cfg')||'null');if(s){if(HUMANS[s.kind])cfg.kind=s.kind;if(HUMANS[cfg.kind][s.mode])cfg.mode=s.mode;
  if([11,15,21].includes(s.target))cfg.target=s.target;cfg.deuce=s.deuce!==false;if(LV[s.lv])cfg.lv=s.lv;cfg.assist=s.assist!==false;
  if(Array.isArray(s.sch))cfg.sch=s.sch.slice(0,2).map(v=>clamp(v|0,0,3));
  if(s.inp)for(const k of[1,2,3,4])if(INPUTS.some(o=>o[0]===s.inp[k]))cfg.inp[k]=s.inp[k];if(s.flip&&typeof s.flip==='object')cfg.flip=s.flip;}}catch(_){}
const save=()=>{try{localStorage.setItem('bd1.cfg',JSON.stringify(cfg));}catch(_){}};
// 듀스: 켜면 2점 차가 날 때까지, 최대 점수(21점 경기 → 30점). 끄면 정한 점수에 먼저 닿는 쪽이 이김
const CAP={11:15,15:21,21:30};
