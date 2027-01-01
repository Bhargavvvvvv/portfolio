export const soundFX=(()=>{
  const button=document.querySelector('#sound-switch');
  const Audio=window.AudioContext||window.webkitAudioContext;
  if(!Audio){button.hidden=true;return ()=>{}}
  const assets=["groove", "turn", "drop", "flip", "tail", "lake", "scratch", "lift", "tick", "bell", "slip", "needle"];
  const clips={}, voices=new Map();
  let context,bus,loading,enabled=false,step=0;
  function refresh(){
    button.setAttribute('aria-pressed',String(enabled));
    button.title=enabled?'Mute sound':'Enable sound';
    button.setAttribute('aria-label',button.title);
  }
  async function load(){
    await Promise.all(assets.map(async name=>{
      const response=await fetch('sounds/'+name+'.mp3');
      if(!response.ok)throw new Error('Sample unavailable');
      const clip=await context.decodeAudioData(await response.arrayBuffer());
      if(name==='lake'){
        // Blend across the decoded loop boundary, including any codec padding.
        const n=Math.round(clip.sampleRate*.35);
        for(let i=0;i<clip.numberOfChannels;i++){
          const a=clip.getChannelData(i);
          for(let j=0;j<n;j++){
            const t=j/n*Math.PI/2;
            a[a.length-n+j]=a[a.length-n+j]*Math.cos(t)+a[j]*Math.sin(t);
          }
        }
      }
      clips[name]=clip;
    }));
  }
  function stop(key,fade=.025){
    const v=voices.get(key);if(!v)return;
    const t=context.currentTime;
    v.level.gain.cancelScheduledValues(t);
    v.level.gain.setTargetAtTime(0,t,fade/4);
    v.src.stop(t+fade);
    voices.delete(key);
  }
  function play(key,volume=1,pitch=1,pan=0,delay=0){
    if(!enabled||document.hidden||!clips[key]||context.state!=='running')return;
    if(key!=='drop')stop(key);
    const src=context.createBufferSource(), level=context.createGain();
    src.buffer=clips[key];src.playbackRate.value=pitch;
    const time=context.currentTime+delay;
    level.gain.value=volume;
    if(key==='lake'){
      src.loop=true;src.loopStart=.35;
      level.gain.setValueAtTime(0,time);
      level.gain.linearRampToValueAtTime(volume,time+.68);
    }
    src.connect(level);
    if(pan&&context.createStereoPanner){
      const p=context.createStereoPanner();p.pan.value=Math.max(-1,Math.min(1,pan));
      level.connect(p).connect(bus);
    }else level.connect(bus);
    const id=key==='drop'?key+(step%3):key;
    if(voices.has(id))stop(id);
    voices.set(id,{src,level});
    src.onended=()=>{if(voices.get(id)?.src===src)voices.delete(id)};
    src.start(time);
  }
  function silence(){
    for(const key of voices.keys())stop(key,.055);
  }
  button.onclick=async()=>{
    enabled=!enabled;refresh();
    if(!enabled){silence();return}
    try{
      if(!context){
        context=new Audio();
        bus=context.createGain();
        bus.gain.value=1.48;
        bus.connect(context.destination);
      }
      await context.resume();
      loading??=load();
      await loading;
      if(!enabled||document.hidden)return;
      play('lake');play('tick',.63);
    }catch{
      enabled=false;refresh();silence();loading=null;
      document.querySelector('#discovery').textContent='Sound is unavailable. Try enabling it again.';
    }
  };
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)silence();
    else if(enabled)play('lake');
  });
  window.addEventListener('pagehide',silence);
  refresh();
  return function cueSound(action,arg=0){
    if(!enabled||document.hidden)return;
    switch(action){
      case 'turn':
        play('flip',arg?1:.63,arg?1:1.16,-.21);
        play('turn',.7,arg?1.46:1.73,.11);
        break;
      case 'ripple':
        play('drop',.9,[1.09,.92,1.23][step++%3],arg*.7);
        break;
      case 'lanterns':
        play('bell',1,.83,-.13,.17);
        play('tail',.21,.85,.25,.24);
        break;
      case 'release':
        for(const key of ['groove','needle','lift','slip','tail','scratch'])stop(key,.09);
        if(arg!=null){
          play('lift',.9,.98,arg);
          play('tail',.72,.92,arg*.5,1.08);
        }
        break;
      case 'return':play('slip',.72,1,arg,.65);break;
      case 'seat':
        play('needle');
        if(!document.querySelector('.lunar-control.paused'))play('groove',.95,1,0,.2);
        break;
      case 'pause':stop('groove',.09);play('tick',.7,.88);break;
      case 'spin':play('tick',.57);play('groove',.57,1,0,.03);break;
      case 'scratch':stop('groove',.05);play('scratch',.82,.97);break;
      case 'gold':play('bell',.9,.69);break;
      case 'track':play('tick',.56,1.15);break;
    }
  }
})();
