// assets.js — 그림 파일 불러오기 (public/img). 아직 안 불러졌거나 없으면 코드로 그린 그림을 쓴다
// 한 파일로 묶은 버전은 window.ASSET_SRC 에 그림이 data: 주소로 들어 있다
const IMG={};
for(const n of['logo','emblem0','emblem1','emblem2','emblem3','gym','wood','mat','net','shuttle','fx_burst','fx_dust','fx_impact','fx_lines'])
  {const i=new Image();i.src=(window.ASSET_SRC&&ASSET_SRC[n])||'img/'+n+'.webp';IMG[n]=i;}
const imgOk=n=>{const i=IMG[n];return i&&i.complete&&i.naturalWidth>0;};
const emblemSrc=i=>IMG['emblem'+i].src;
