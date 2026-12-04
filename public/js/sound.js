// sound.js — 효과음
// ---------- 소리 ----------
let AC=null;function audio(){try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();}catch(_){}}
function sfx(f,d,type,v){if(typeof ONL!=='undefined'&&ONL.role==='host')ONL.sfxQ.push([f,d,type,v]); // 방장 기기의 소리는 방에 들어온 기기에도 보낸다
  if(!AC||AC.state!=='running')return;const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime;o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*.7,t+d);
  g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g);g.connect(AC.destination);o.start(t);o.stop(t+d+.02);}
