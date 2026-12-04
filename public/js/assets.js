// assets.js — 그림 파일 불러오기 (public/img). 아직 안 불러졌거나 없으면 코드로 그린 그림을 쓴다
// 한 파일로 묶은 버전은 window.ASSET_SRC 에 그림이 data: 주소로 들어 있다
const AV=((document.querySelector('meta[name=v]')||{}).content||''),vq=AV?'?v='+AV:''; // 판 번호: 옛 그림이 캐시에 남아 섞이지 않게
const IMG={};
for(const n of['logo','emblem0','emblem1','emblem2','emblem3','gym','wood','mat','net','shuttle','fx_burst','fx_dust','fx_impact','fx_lines'])
  {const i=new Image();i.src=(window.ASSET_SRC&&ASSET_SRC[n])||'img/'+n+'.webp'+vq;IMG[n]=i;}
const imgOk=n=>{const i=IMG[n];return i&&i.complete&&i.naturalWidth>0;};
const emblemSrc=i=>IMG['emblem'+i].src;
// 선수 그림(img/p): 번개고 노랑·남색으로 그려져 있어 다른 학교는 상의·머리띠(노랑)·반바지(남색)만 학교 색으로 바꿔 쓴다
// 못 받은 그림은 조금 뒤 다시 받는다 (휴대폰·학교 인터넷에서 한두 장이 빠지는 일이 있다)
const SPI={};for(const k in SPR){if(SPR_ALIAS[k])continue;const i=new Image(),src=(window.ASSET_SRC&&ASSET_SRC['p/'+k])||'img/p/'+k+'.webp'+vq;i.tries=0;
  i.onerror=()=>{if(++i.tries<=5&&!src.startsWith('data:'))setTimeout(()=>{i.src=src+(src.includes('?')?'&':'?')+'r='+i.tries;},700*i.tries);};i.src=src;SPI[k]=i;}
// 불러온 그림 수 / 전체 (시작 화면에서 다 받을 때까지 기다린다)
const assetProgress=()=>{const all=[...Object.values(IMG),...Object.values(SPI)];return [all.filter(i=>i.complete).length,all.length];};
let sprAll=false;const sprReady=()=>sprAll||(sprAll=Object.keys(SPI).every(k=>SPI[k].complete&&SPI[k].naturalWidth>0));
const sprOk=k=>{const i=SPI[SPR_ALIAS[k]||k];return !!(i&&i.complete&&i.naturalWidth>0);};
const sprCount=()=>{let n=0;for(const k in SPI)if(SPI[k].complete&&SPI[k].naturalWidth>0)n++;return n;};
const hexRGB=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),TINT={};
function sprTint(k,c,d){k=SPR_ALIAS[k]||k;const i=SPI[k];if(c.toLowerCase()==='#ffb400'&&d.toLowerCase()==='#1f2a5a')return i;const ck=k+c+d;if(TINT[ck])return TINT[ck];
  const cv2=document.createElement('canvas');cv2.width=i.naturalWidth;cv2.height=i.naturalHeight;const g=cv2.getContext('2d');g.drawImage(i,0,0);
  try{const D=g.getImageData(0,0,cv2.width,cv2.height),a=D.data,C=hexRGB(c),E=hexRGB(d);
    for(let j=0;j<a.length;j+=4){if(a[j+3]<8)continue;const r=a[j],gg=a[j+1],b=a[j+2],mx=Math.max(r,gg,b),dl=mx-Math.min(r,gg,b),v=mx/255,s=mx?dl/mx:0;if(s<.2)continue;
      let h=mx===r?60*(((gg-b)/dl)%6):mx===gg?60*((b-r)/dl+2):60*((r-gg)/dl+4);if(h<0)h+=360;
      if(h>=29&&h<=56&&s>.6&&v>.3){const f=v/.93,l=Math.max(0,f-1)*.6;for(let q=0;q<3;q++)a[j+q]=Math.min(255,C[q]*Math.min(f,1)+255*l);} // 상의·머리띠
      else if(h>=205&&h<=258&&v<.45&&v>.06){const f=v/.24;for(let q=0;q<3;q++)a[j+q]=Math.min(255,E[q]*f);}}                         // 반바지
    g.putImageData(D,0,0);}catch(e){return i;}
  return TINT[ck]=cv2;}
