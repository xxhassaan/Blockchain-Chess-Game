export function createChessAudio(getPreferences){
  let context,master,busy=false;
  const Context=window.AudioContext||window.webkitAudioContext;
  async function unlock(){
    if(!Context||busy)return;busy=true;
    try{context??=new Context();if(!master){master=context.createGain();master.connect(context.destination);}if(context.state==='suspended')await context.resume();update();}
    catch{}finally{busy=false;}
  }
  function update(){if(!master)return;const p=getPreferences();master.gain.setTargetAtTime(document.hidden||!p.sound?0:Math.max(0,Math.min(1,p.volume)),context.currentTime,.1);}
  function tone(frequency,at,duration,volume,type='sine'){
    const osc=context.createOscillator(),env=context.createGain();
    osc.type=type;osc.frequency.value=frequency;env.gain.setValueAtTime(0,at);env.gain.linearRampToValueAtTime(volume,at+.015);env.gain.exponentialRampToValueAtTime(.001,at+duration);
    osc.connect(env);env.connect(master);osc.start(at);osc.stop(at+duration+.05);osc.onended=()=>{osc.disconnect();env.disconnect();};
  }
  const patterns={move:[[330,0,.09,.16,'triangle']],capture:[[220,0,.07,.22,'square'],[165,.05,.1,.16,'triangle']],check:[[520,0,.1,.18],[660,.1,.14,.18]],castle:[[330,0,.08,.15,'triangle'],[392,.09,.08,.15,'triangle']],win:[[392,0,.16,.2],[494,.14,.16,.2],[587,.28,.16,.2],[784,.42,.34,.22]],lose:[[330,0,.2,.18],[262,.18,.2,.18],[196,.36,.36,.2]],claim:[[523,0,.12,.2],[659,.1,.12,.2],[784,.2,.12,.2],[1047,.3,.3,.2]],click:[[440,0,.05,.1]],warn:[[300,0,.12,.18,'square']]};
  function play(kind){
    const p=getPreferences();if(!context||context.state!=='running'||document.hidden||!p.sound||!p.effects)return;
    const at=context.currentTime;for(const [f,d,len,v,type] of patterns[kind]||[])tone(f,at+d,len,v,type);
  }
  document.addEventListener('pointerdown',unlock,{passive:true});document.addEventListener('keydown',unlock);document.addEventListener('visibilitychange',update);
  return {play,update,unlock};
}
