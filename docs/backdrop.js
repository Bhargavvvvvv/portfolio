const root=document.documentElement;
const inks=['--base','--shadow','--mid','--saffron','--light'];
function paletteFor(era){
  if(era)root.dataset.era=era;
  else delete root.dataset.era;
  for(const key of inks)root.style.removeProperty(key);
  const style=getComputedStyle(root);
  return inks.map(key=>style.getPropertyValue(key).trim());
}

function colorRamp(from,to){
  const channels=[1,3,5].map(i=>[parseInt(from.slice(i,i+2),16),parseInt(to.slice(i,i+2),16)]);
  return t=>'#'+channels.map(([a,b])=>Math.round(a+(b-a)*t).toString(16).padStart(2,'0')).join('');
}

// Scene coordinates are shared by the animation, the hit target and the reflection.
const moon = {
  x:792, y:0, size:0, rotation:0, disc:null, opacity:0,
  light:1, colors:paletteFor(null),
  spin:true,
  relight(){}, redraw(){}
};

export function startScene(createShore,range,weather){
  const scene=document.querySelector('.harbour');
  const width=1536, height=1024;
  let shore, pan=0, aim=0, pitch=0, tilt=0;
  const canvas=scene.querySelector('canvas'), g=canvas.getContext('2d');
  if(!g)throw new Error('No 2D context');
  const toggle=document.querySelector('#harbour-motion');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const palette=getComputedStyle(scene);
  let ink=palette.getPropertyValue('--base').trim();
  const cream=palette.getPropertyValue('--pearl').trim();
  let gold=palette.getPropertyValue('--saffron').trim();
  const orbit=document.querySelector('.lunar-orbit');
  const spin=document.querySelector('.lunar-control');
  const {sin,cos,PI}=Math;
  const tau=PI*2, revolutionSeconds=22;
  const body=document.body;
  // The text and covers respond to the viewer. Distant objects shift in
  // the other direction. Keep the scene and all its hit areas in register.
  function depth(step){
    const damping=1-Math.exp(-step*5);
    const x=reduce.matches?0:aim, y=reduce.matches?0:tilt;
    pan+=(x-pan)*damping;
    pitch+=(y-pitch)*damping;
    const set=(name,value)=>{
      if(body.style.getPropertyValue(name)!==value)body.style.setProperty(name,value);
    };
    set('--view-x',(-pan).toFixed(3));
    set('--view-y',(-pitch).toFixed(3));
    const offset=reduce.matches?0:Math.min(innerWidth*.025,Math.max(0,scrollY)*.14);
    set('--lake-offset',(offset+pitch*4).toFixed(2)+'px');
  }
  function line(color,width){
    g.strokeStyle=color;g.lineWidth=width;g.stroke();
  }
  function shape(path,color,weight=0){
    const p=new Path2D(path);
    g.fillStyle=color;g.fill(p);
    if(weight){g.lineWidth=weight;g.strokeStyle=ink;g.stroke(p)}
  }

  const controls=document.querySelector('.harbour-controls');
  const sail=controls.querySelector('.sail-control');
  const waterButton=controls.querySelector('.water-control');
  const clamp=x=>Math.min(1,Math.max(0,x));
  const ease=x=>x*x*(3-2*x);
  let paused=false, throttle=1, distance=0, hover=false;
  let unit=1, scale=1, close=0, hint=true, cueAge=10;
  try { hint=localStorage.getItem('harbour-sail-hint')!=='seen' } catch {}
  function dismissHint(){
    if(!hint)return;
    hint=false;
    try { localStorage.setItem('harbour-sail-hint','seen') } catch {}
  }
  // The moon, the record and its interactive area share one moving circle.
  function positionMoon(time){
    moon.x=792+3*pan;
    moon.y=438-46*close+2*sin(time*.095);
    orbit.style.left='calc(50% + '+(moon.x/width-.5)*100+'vw)';
    orbit.style.top='calc('+moon.y/width*100+'vw - var(--shore))';
  }
  function sizeScene(){
    const cssWidth=scene.getBoundingClientRect().width;
    if(!cssWidth)return;
    unit=width/cssWidth;
    close=clamp((680-cssWidth)/290);
    moon.size=218+close*54;
    orbit.style.width=moon.size/width*100+'vw';
    positionMoon(elapsed);
    if(!g)return;
    const density=Math.min(1.75,Math.max(.625,Math.ceil(cssWidth*devicePixelRatio/192)/8));
    if(canvas.width!==width*density){
      canvas.width=width*density;
      canvas.height=height*density;
    }
    g.setTransform(density,0,0,density,0,0);
    if(!frame)sync();
    scale=Math.min(1.6,Math.max(1,unit*.39));
  }

  // The hull stays within reach even on phones. A cosine turn at each bank
  // lets the bow come around without jumping to the opposite shore.
  function sailingPosition(){
    const bank=Math.max(82,unit*30), leg=width-2*bank;
    const turn=82, travel=leg+turn*(PI-2);
    const progress=(distance+width-bank-953+turn*(PI/2-1))%(travel*2);
    const returning=progress>=travel;
    const along=returning?progress-travel:progress;
    const lead=Math.min(along,travel-along);
    const angle=Math.min(PI/2,lead/turn);
    const offset=lead<turn*PI/2?turn*(1-cos(angle)):lead-turn*(PI/2-1);
    const x=(along<travel/2)!==returning?width-bank-offset:bank+offset;
    return {x,heading:sin(angle)*(returning?-1:1)};
  }
  function boat(t,dt){
    throttle=clamp(throttle+dt*(paused?-1/.58:1/.85));
    const speed=ease(throttle);
    distance+=speed*dt*29;
    const {x,heading}=sailingPosition();
    const y=610+2*sin(t*2.35)+.6*sin(t*4.2)+4*sin(distance/310);
    const moving=speed*heading;
    // Keep room for the play cue, leaving the record centre tappable on phones.
    const top=Math.max(y-81*scale-31*Math.max(1,unit*.82),moon.y+moon.size*.2);
    sail.style.left=x/1536*100+'%';
    sail.style.top=(top-578)/1536*100+'vw';
    sail.style.height=(y+11*scale-top)/1536*100+'vw';

    // Broken ink lines trace the wake and settle as the boat slows.
    for(let i=0;i<10;i++){
      const u=(t*.84+i*.1)%1;
      const start=x+moving*(26+103*u);
      g.globalAlpha=(1-u)*.52*Math.abs(moving);
      g.beginPath();g.moveTo(start,y+3+13*u);
      g.lineTo(start+moving*(19+8*sin(i)),y+4+16*u);
      line(i%3?gold:cream,1.8*scale);
    }
    g.globalAlpha=1;
    shore.sailboat(x,y,scale,heading,t);
    cueAge+=dt;
    boatHint(x,y,t);
  }
  const hand=new Path2D('M4 1 H13 V4 Q16 6 15 10 V11 Q15 14 12 13 Q11 15 9 14 V17 C9 20 5.5 20 5.5 17 V10 L4 11 C1 13 -1 10 1.5 8 L4 5 Z');
  function boatHint(x,y,t){
    const showHand=hint&&t>.7&&t<3.1&&!hover&&!reduce.matches;
    if(t>=3.1)dismissHint();
    if(!showHand&&!hover&&cueAge>1.1&&!sail.matches(':focus-visible'))return;
    g.save();
    const size=Math.max(1,unit*.82);
    g.translate(x,y-81*scale-16*size);
    g.scale(size,size);
    if(showHand){
      const age=t-.7;
      g.globalAlpha=clamp(age/.35)*clamp((2.4-age)/.5);
      g.translate(-7,-15+8*Math.exp(-((age-1)**2)/.05));
      g.fillStyle=cream;g.strokeStyle=ink;g.lineWidth=1.25;g.lineJoin='round';
      g.fill(hand);g.stroke(hand);
      g.stroke(new Path2D('M4 4H13M9 14V10M12 13V10'));
    }else{
      // Show the action on hover, and the resulting state after a tap.
      const showPlay=hover||sail.matches(':focus-visible')?paused:!paused;
      g.beginPath();g.arc(0,0,13,0,tau);g.fillStyle=ink;g.fill();line(gold,1.15);
      shape(showPlay?'M-3 -6L6 0L-3 6Z':'M-4 -5H-1V5H-4ZM1 -5H4V5H1Z',cream);
    }
    g.restore();
  }

  function gulls(t){
    g.fillStyle=ink;
    // Each gull banks, flaps and glides at its own pace.
    for(let i=0;i<3;i++){
      const u=(t/34+.275+i*.036)%1;
      const x=1536-1536*u;
      const y=406-51*close+17*sin(10*u)+[0,-28,11][i]+6*cos(t*.84+i*3);
      const flap=sin(t*4.65+i*2.1)*(.5+.5*cos(t*1.24+i))**2;
      g.save();g.translate(x,y);g.rotate(.15*sin(t*.81+i));
      g.globalAlpha=.95*Math.min(1,u*7,(1-u)*7);
      g.scale(.76,.76);
      const span=15+i-4*flap**2;
      for(const side of [-1,1]){
        const end=-7-11*flap;
        g.beginPath();g.moveTo(-side,1);
        g.quadraticCurveTo(side*6,-10-5*flap,side*span,end);
        g.quadraticCurveTo(side*8,-7-5*flap,side,2);
        g.fill();
      }
      g.restore();
    }
  }

  // The water is a separate hit area, so brushing it cannot toggle the boat.
  const rings=[];
  let previousSplash=0;
  function splash(event,tap){
    if(!tap&&(!playing||reduce.matches||performance.now()-previousSplash<75))return;
    if(!tap)previousSplash=performance.now();
    const box=canvas.getBoundingClientRect();
    const keyboard=tap&&!event.detail;
    const x=keyboard?768:(event.clientX-box.left)*unit;
    const y=keyboard?619:Math.max(581,(event.clientY-box.top)*unit);
    if(rings.length>=24)rings.shift();
    rings.push({x,y,age:0,tap});
    if(!frame)sync();
  }
  function ripples(dt){
    g.save();
    g.beginPath();g.rect(0,578,1536,446);g.clip();
    for(let i=rings.length-1;i>=0;i--){
      const r=rings[i];
      r.age+=dt/(r.tap?1.42:.88);
      if(r.age>=1){rings.splice(i,1);continue}
      const span=(r.tap?95:48)*Math.sqrt(unit);
      for(let j=0;j<(r.tap?3:1);j++){
        const u=r.age-j*.14;
        if(u<=0)continue;
        const radius=span*(1-(1-u)**2);
        g.globalAlpha=(1-r.age)**1.5*(r.tap?1:.72);
        g.beginPath();g.ellipse(r.x,r.y,radius,radius*.19,0,0,tau);
        line(j===1?cream:gold,Math.max(1.35,unit));
      }
      if(r.tap&&r.age<.45){
        const u=r.age/.45;
        for(let n=0;n<9;n++){
          g.fillStyle=n%3?gold:cream;
          g.beginPath();g.arc(r.x+span*.43*u*sin(n*3.6),r.y-span*(.18+.08*cos(n))*4*u*(1-u),2*scale*(1-u),0,tau);g.fill();
        }
      }
    }
    g.restore();
  }

  // The lake and the record have independent pause controls.
  let playing=true, frame=0, last=0, elapsed=0;
  // Paint thin, drifting slices of mirrored type under the three real links.
  // Cache the lettering, so only the water has to be redrawn each frame.
  const echoes=[];
  for(const link of document.querySelectorAll('.lake-links a')){
    const label=link.querySelector('span'), text=label.textContent;
    const source=document.createElement('canvas'), reflection=document.createElement('canvas');
    const brush=source.getContext('2d'), ctx=reflection.getContext('2d');
    if(!brush||!ctx)continue;
    reflection.setAttribute('aria-hidden','true');
    label.append(reflection);
    const echo={ctx,source,active:false};
    echoes.push(echo);
    function typeset(){
      const style=getComputedStyle(label), em=parseFloat(style.fontSize);
      const w=Math.ceil((label.offsetWidth+.6*em)*2), h=Math.ceil(em*2);
      source.width=reflection.width=w;
      source.height=h;reflection.height=Math.round(h*.76);
      brush.font='italic '+h+'px '+style.fontFamily;
      brush.textAlign='center';brush.fillStyle=cream;
      brush.fillText(text,w/2,h*.75);
      if(!frame)sync();
    }
    new ResizeObserver(typeset).observe(label);
    document.fonts.ready.then(typeset);
    const wake=()=>{
      echo.active=true;
      const pos=label.getBoundingClientRect();
      splash({clientX:pos.x+pos.width/2,clientY:pos.bottom+3},false);
    };
    link.addEventListener('pointerenter',wake);
    link.addEventListener('focus',wake);
    link.addEventListener('pointerleave',()=>echo.active=false);
    link.addEventListener('blur',()=>echo.active=false);
  }
  function reflect(time){
    const t=reduce.matches?0:time;
    for(const {ctx,source,active} of echoes){
      const {width:w,height:h}=ctx.canvas;
      ctx.clearRect(0,0,w,h);
      for(let y=0;y<h;y+=2){
        const u=y/h, phase=y*2.35+w*.7+t*2;
        const drift=(1+6*u)*(sin(phase)+sin(y*.42+t*3.1));
        ctx.globalAlpha=(1-u)*(.64+.32*cos(phase))*(active?1:.76);
        ctx.drawImage(source,0,Math.floor((1-u)*source.height)-2,w,3,drift,y,w,1.8);
      }
    }
  }

  function fallback(){
    cancelAnimationFrame(frame);
    frame=0;
    shore=null;
    toggle.hidden=controls.hidden=true;
    root.dataset.scene='still';
  }
  function paint(now){
    try{drawFrame(now)}catch{fallback()}
  }
  function drawFrame(now){
    if(!last||now-last>=1000/30-1){
      const dt=last?Math.min(now-last,100)/1000:0;
      const step=playing?dt*(reduce.matches?.5:1):0;
      elapsed+=step;
      last=now;
      depth(step);
      positionMoon(elapsed);
      g.clearRect(0,0,width,height);
      // The sleeve owns the angle until it hands the record to the sky.
      if(moon.disc && moon.spin && !moon.flying){
        moon.rotation=(moon.rotation+dt*tau/revolutionSeconds)%tau;
      }
      shore.render(elapsed,pan,close);
      gulls(elapsed);
      ripples(dt);boat(elapsed,step);
      reflect(elapsed);
      shore.foreground(elapsed,pan,close);
      // Reveal a fully drawn frame, never a cleared canvas.
      if(root.dataset.scene!=='live' && !g.isContextLost?.()){
        root.dataset.scene='live';
        toggle.hidden=controls.hidden=false;
      }
    }
    frame=playing||rings.length||moon.flying||
      (moon.disc && moon.spin)?requestAnimationFrame(paint):0;
  }
  function sync(){
    cancelAnimationFrame(frame);frame=0;last=0;
    body.classList.toggle('still',!playing);
    toggle.classList.toggle('paused',!playing);
    toggle.title=playing?'Pause lake animation':'Play lake animation';
    toggle.setAttribute('aria-label',toggle.title);
    sail.setAttribute('aria-label',playing&&!paused?'Pause sailboat':'Start sailboat');
    if(!document.hidden && shore)frame=requestAnimationFrame(paint);
  }
  moon.redraw=(force=false)=>{
    if(force)last=0;
    if(!frame)sync();
  };
  // The sleeve animation supplies the progress for every layer, including
  // the page behind the canvas, water highlights and the sailboat.
  moon.relight=era=>{
    const target=paletteFor(era);
    const blend=moon.colors.map((color,i)=>colorRamp(color,target[i]));
    shore?.changeLight(era,target);
    return t=>{
      moon.light=t;
      moon.colors=blend.map(color=>color(t));
      ink=moon.colors[0];
      gold=moon.colors[3];
      for (let i=0;i<inks.length;i++){
        if(t===1)root.style.removeProperty(inks[i]);
        else root.style.setProperty(inks[i],moon.colors[i]);
      }
    };
  };
  function setSpin(enabled){
    moon.spin=enabled;
    spin.classList.toggle('paused',!enabled);
    spin.title=enabled?'Pause record':'Spin record';
    spin.setAttribute('aria-label',spin.title);
    moon.redraw();
  }
  spin.onclick=()=>setSpin(!moon.spin);
  setSpin(moon.spin);
  sizeScene();
  new ResizeObserver(sizeScene).observe(scene);
  function start(){
    if(root.dataset.era)shore.changeLight(root.dataset.era,moon.colors);
    toggle.onclick=()=>{playing=!playing;hover=false;cueAge=10;sync()};
    sail.onclick=()=>{
      dismissHint();
      paused=playing&&!paused;
      playing=true;cueAge=0;
      sync();
    };
    sail.onpointerenter=event=>{hover=event.pointerType!=='touch'&&playing};
    sail.onpointerleave=sail.onpointercancel=()=>{hover=false};
    waterButton.onpointermove=event=>splash(event,false);
    waterButton.onclick=event=>splash(event,true);
    document.addEventListener('pointermove',event=>{
      if(event.pointerType!=='mouse'||reduce.matches||!playing)return;
      aim=1-2*event.clientX/innerWidth;
      tilt=1-2*event.clientY/innerHeight;
      const release=event.target.closest('.release');
      if(!release||moon.flying)return;
      const slot=release.getBoundingClientRect();
      const u=clamp((event.clientX-slot.left)/slot.width);
      const v=clamp((event.clientY-slot.top)/(slot.width/1.24));
      release.style.setProperty('--yaw',(2*u-1).toFixed(3));
      release.style.setProperty('--pitch',(2*v-1).toFixed(3));
    },{passive:true});
    for(const release of document.querySelectorAll('.release')){
      release.addEventListener('pointerleave',()=>{
        release.style.removeProperty('--yaw');
        release.style.removeProperty('--pitch');
      });
    }
    document.documentElement.addEventListener('pointerleave',()=>{aim=tilt=0});
    document.addEventListener('visibilitychange',sync);
    sync();
  }
  canvas.addEventListener('contextlost',fallback);
  canvas.addEventListener('contextrestored',()=>{
    try{
      sizeScene();
      shore=createShore(g,range,weather,moon);
      if(root.dataset.era)shore.changeLight(root.dataset.era,moon.colors);
      sync();
    }catch{fallback()}
  });
  shore=createShore(g,range,weather,moon);
  start();
  return moon;
}
