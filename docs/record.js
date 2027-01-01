import {soundFX} from './sound.js';
let moon, sheet;

const orbit=document.querySelector('.lunar-orbit');
const flight=document.querySelector('.flight');
const grooves=document.querySelector('#merges');
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const tau=Math.PI*2;
const clamp=t=>Math.max(0,Math.min(1,t));
const ease=t=>t*t*(3-2*t);
const mix=(from,to,p)=>from+(to-from)*p;

// The flying record and the lake renderer share the same high-resolution
// pressing, including the interactive grooves on the open-source record.
function press(button) {
  const disc=document.createElement('canvas');
  disc.width=disc.height=760;
  const g=disc.getContext('2d');
  const label=getComputedStyle(button);
  const x=parseFloat(label.getPropertyValue('--x'))/100;
  const y=parseFloat(label.getPropertyValue('--y'))/100;
  const gold=button.classList.contains('gold');
  const rim=gold?'#fff1c1':getComputedStyle(document.documentElement).getPropertyValue('--light').trim();
  const circle=(r,color)=>{
    g.beginPath();g.arc(0,0,r,0,tau);
    g.fillStyle=color;g.fill();
  };
  g.translate(380,380);
  circle(379,rim);
  circle(374,gold?'#87511e':'#0a090c');
  circle(361,gold?'#e4ab46':'#232129');
  for(let r=360;r>135;r-=3){
    g.beginPath();g.arc(0,0,r,0,tau);
    g.lineWidth=1.6;
    g.strokeStyle=gold?(r%36===0?'#ffeb9c':'#7540148c'):(r%36===0?'#aaa8':'#07060ad9');
    g.stroke();
  }
  if(button.dataset.era==='collaboration'&&grooves.hasAttribute('data-pressed')){
    g.drawImage(grooves,-384,-384,768,768);
  }else{
    circle(137,'#080808');circle(128,rim);circle(124,label.getPropertyValue('--label').trim()||'#e4b080');
    if(sheet.naturalWidth) {
      const w=sheet.naturalWidth/3,h=sheet.naturalHeight/2;
      g.save();g.clip();g.drawImage(sheet,2*x*w,y*h,w,h,-124,-124,248,248);g.restore();
    }
    circle(19,'#fff5');circle(12,'#080808');
  }
  if(gold){
    // Leave the original label and the etched contributions readable.
    g.save();
    g.beginPath();g.arc(0,0,373,0,tau);g.arc(0,0,135,0,tau,true);g.clip();
    if(button.dataset.era==='collaboration'){
      g.globalCompositeOperation='screen';
      g.fillStyle='#be7916';g.fillRect(-380,-380,760,760);
    }
    if(g.createConicGradient){
      g.globalCompositeOperation='source-over';
      const foil=g.createConicGradient(.35,0,0);
      for(const [i,tone] of ['#72351191','#ffc43865','#fff8cbae','#ffe68353','#a35a2238','#ffeaa37a','#642a1872','#feda723d','#72351191'].entries()){
        foil.addColorStop(i/8,tone);
      }
      g.fillStyle=foil;g.fillRect(-380,-380,760,760);
    }
    g.restore();
  }
  if(g.createConicGradient){
    const sheen=g.createConicGradient(.25,0,0);
    for(const n of [0,.5]){
      sheen.addColorStop(n,'#0000');sheen.addColorStop(n+.07,rim+'0b');
      sheen.addColorStop(n+.13,rim+'63');sheen.addColorStop(n+.19,rim+'0d');
      sheen.addColorStop(n+.24,'#0000');sheen.addColorStop(n+.43,'#0007');
    }
    sheen.addColorStop(1,'#0000');
    g.beginPath();g.arc(0,0,373,0,tau);g.arc(0,0,130,0,tau,true);
    g.fillStyle=sheen;g.fill();
  }
  return disc;
}

let active=null, labelPending=false;
function refreshLabel(){
  if(!active || moon.flying)return;
  moon.disc=press(active);
  moon.redraw();
}
grooves.addEventListener('etched',()=>{
  if(active?.dataset.era==='collaboration')refreshLabel();
});
// A visitor can choose an era before the scenery has loaded.
export function connect(sceneMoon,art,initial,choose){
  moon=sceneMoon;
  sheet=art;
  sheet.addEventListener('load',()=>{
    if(moon.flying)labelPending=true;
    else refreshLabel();
  });
  moon.backspin=()=>{
    if(!active||moon.flying)return;
    const gold=active.classList.toggle('gold');
    soundFX(gold?'gold':'track');
    const before=moon.disc;
    refreshLabel();
    moon.reveal=reduce.matches?null:{before,age:0};
    document.querySelector('#discovery').textContent=gold?'You found the gold pressing.':'Back to black vinyl.';
  };
  bindDrag(choose);
  if(!initial)return;
  active=initial;
  moon.relight(initial.dataset.era)(1);
  moon.opacity=1;
  initial.classList.add('selected');
  orbit.hidden=false;
  refreshLabel();
}

// All measurements are in catalog coordinates. The page can scroll as the
// record lifts out of its sleeve without moving the landing point.
function point(node,base){
  const box=node.getBoundingClientRect();
  return {x:box.x-base.x+box.width/2,y:box.y-base.y+box.height/2,d:box.width};
}
// Fade the actual shelf perspective to a front view as the sleeve lifts.
// Both layers share this transform until the record clears the opening.
function shelfPose(pack,cx,cy,amount){
  if(amount===0)return '';
  const style=getComputedStyle(pack);
  const bob=parseFloat(style.translate.split(' ')[1])||0;
  const mat=new DOMMatrixReadOnly(style.transform).toFloat64Array();
  for(let i=0;i<16;i++){
    mat[i]=mix(i%5===0?1:0,mat[i],amount);
  }
  return 'translate('+cx+'px,'+(cy+bob*amount)+'px) matrix3d('+mat.join(',')+') translate('+(-cx)+'px,'+(-cy)+'px) ';
}
function move(el,x,y,d,rotation,pose,bank=0){
  el.style.transform=pose+'translate3d('+x+'px,'+y+'px,0) perspective(840px) rotateY('+bank+'rad) rotate('+rotation+'rad) scale('+d/200+') translate(-50%,-50%)';
}
// Both directions follow the original sleeve animation. At 95% of the
// forward path the record exactly covers the sun. The rest seats it behind
// the clouds, so this same point marks departure on the reverse path.
const contact=.95, takeTime=2450, returnTime=1550;
function traveler(button,disc,angle) {
  // Keep the user-triggered path in both modes. Reduced motion removes
  // the extra tilt, spin and swell.
  const calm=reduce.matches;
  const base=flight.getBoundingClientRect();
  const pack=button.querySelector('.pack');
  const slot=button.getBoundingClientRect();
  const shelf=button.closest('.bin'), scroll=shelf.scrollLeft;
  const size=parseFloat(getComputedStyle(pack).height);
  // Start at the exposed edge even if the click interrupts the hint or hover.
  const transform=getComputedStyle(pack.querySelector('.vinyl')).transform;
  const preview=new DOMMatrixReadOnly(transform==='none'?undefined:transform);
  const previewAngle=Math.atan2(preview.m12,preview.m11);
  const x=slot.left-base.left+size/2, y=slot.top-base.top+size/2;
  const cx=slot.left-base.left+slot.width/2;
  const destination=point(orbit,base);
  const sleeve=document.createElement('div');
  sleeve.className=button.classList[1];
  sleeve.append(button.querySelector('.jacket').cloneNode(true));
  // Sleeves open to the right. Keep the left pressing above its neighbor
  // so it can only slip behind its own jacket when both sleeves are raised.
  const depth=[...button.parentElement.children].reverse().indexOf(button);
  for (const layer of [disc,sleeve]){
    layer.style.zIndex=depth;
    layer.style.width=layer.style.height='200px';
    flight.append(layer);
  }
  button.classList.add('lifting','selected');

  // Open on the right, where the edge of the vinyl is already visible.
  // Lift the whole package clear of its neighbours before drawing the disc
  // out along the sleeve's axis. Leave room even at the end of the shelf.
  const shift=Math.min(-size*.07,innerWidth-base.left-x-size*1.67);
  const tilt=calm?0:-.17;
  const lift=size*(calm ? .65 : .84);
  const housed=slot.width-size/2-size*.485+preview.m41;
  const clear=1.075*size;
  const exitX=x+shift+Math.cos(tilt)*clear;
  const exitY=y-lift+Math.sin(tilt)*clear;
  const crest=calm?(exitY+destination.y)/2:
    Math.min(destination.y,exitY)-Math.min(size*.48,Math.abs(exitX-destination.x)*.13+size*.12);
  const cleared=.39, fly=.46;
  const draw=t=>{
    // Track the moon's own drift through the final handoff to the canvas.
    const end=t<fly?destination:point(orbit,flight.getBoundingClientRect());
    const dx=scroll-shelf.scrollLeft;
    const raise=ease(clamp(t/.21))*(1-ease(clamp((t-.46)/.28)));
    const opening=ease(clamp((t-.09)/(cleared-.09)));
    const degree=tilt*raise;
    const sx=x+dx+shift*raise, sy=y-lift*raise;
    const pose=shelfPose(pack,cx+dx,y,1-raise);
    move(sleeve,sx,sy,size,degree,pose);

    // The full label clears the paper before the record traces its arc.
    const slide=mix(housed,clear,opening);
    const u=ease(clamp((t-fly)/(contact-fly)));
    const px=t<fly?sx+Math.cos(degree)*slide:mix(exitX+dx,end.x,u);
    const py=t<fly?sy+Math.sin(degree)*slide:
      mix(mix(exitY,crest,u),mix(crest,end.y,u),u);
    const diameter=mix(size*.97,end.d,u)+(calm?0:Math.sin(u*Math.PI)*size*.15);
    const turn=calm?angle:angle-(1-ease(clamp((t-.25)/.75)))*(tau-previewAngle);
    const bank=calm?0:Math.sin(u*Math.PI)*.44;
    move(disc,px,py,diameter,turn,t<fly?pose:'',bank);

    seat(disc,t,turn);
  };
  return {disc,draw,sleeve};
}

// Only a record over the sun can supply the sky texture. The other vinyl
// is an independent foreground layer, with its own jacket and spin.
function seat(disc,t,turn){
  if(t>.83){
    moon.disc=disc;
    moon.rotation=turn;
    moon.opacity=ease(clamp((t-.83)/.095));
  }
  disc.style.opacity=1-ease(clamp((t-.925)/.075));
}

function revealSleeve(button){
  const box=button.getBoundingClientRect();
  if(box.left<0 || box.right>innerWidth){
    button.closest('.bin').scrollLeft+=box.left+(box.width-innerWidth)/2;
  }
}

// A sleeve owns its two layers until its own trip ends. Retargeting can
// reverse either one in place without removing the other record.
const paths=new Map();
function release(button,path,selected){
  path.disc.remove();
  path.sleeve?.remove();
  button.classList.remove('lifting');
  button.classList.toggle('selected',selected);
  paths.delete(button);
}

export function changeRecord(button,onSettled,onError){
  if(drag)dropGesture(false);
  moon.stopScratch();
  orbit.hidden=false;
  orbit.inert=true;
  if(button||active)revealSleeve(button||active);
  const position=el=>{const b=el.getBoundingClientRect();return ((b.left+b.width/2)/innerWidth-.5)*1.25};
  soundFX('release',button&&!placed?position(button):null);
  if(active)soundFX('return',position(active));
  let seated=false;

  if(active){
    const path=traveler(active,moon.disc,moon.rotation);
    paths.set(active,{...path,t:1});
    active=null;
  }
  // The new pressing picks up its own era's rim color.
  const light=moon.relight(button?.dataset.era);
  if(button&&!paths.has(button)){
    const path=placed?fromHand(placed):traveler(button,press(button),0);
    paths.set(button,{...path,t:0});
    placed=null;
  }

  const incoming=paths.get(button);
  const duration=incoming?.duration||takeTime;
  let leave=0,returning=0;
  for(const path of paths.values()){
    path.start=path.t;
    if(path===incoming)continue;
    leave=Math.max(leave,(path.start-contact)*returnTime);
    returning=Math.max(returning,path.start*returnTime);
  }
  // Use the two real contact times rather than a separate fade timer.
  const land=incoming?((incoming.contact??contact)-incoming.start)*duration:returning;
  const start=performance.now();
  function advance(now){
    const elapsed=Math.max(0,now-start);
    const progress=land>leave?clamp((elapsed-leave)/(land-leave)):1;
    if(incoming&&!seated&&elapsed>=land){seated=true;soundFX('seat')}
    light(ease(progress));
    moon.opacity=0;
    for(const [key,path] of paths){
      if(path===incoming)continue;
      path.t=clamp(path.start-elapsed/returnTime);
      path.draw(path.t);
      if(path.t===0)release(key,path,false);
    }
    if(incoming){
      incoming.t=clamp(incoming.start+elapsed/duration);
      incoming.draw(incoming.t);
    }
    if(elapsed<returning || (incoming && incoming.t<1))return;
    if(incoming)release(button,incoming,true);
    active=button;
    moon.disc=incoming?.disc||null;
    moon.opacity=active?1:0;
    if(!active)moon.rotation=0;
    orbit.hidden=!active;
    orbit.inert=moon.flying=false;
    moon.advance=moon.cancelFlight=null;
    if(active?.dataset.era==='collaboration'||labelPending)refreshLabel();
    labelPending=false;
    onSettled(active);
  }
  moon.flying=true;
  moon.advance=advance;
  moon.cancelFlight=()=>{
    moon.advance=moon.cancelFlight=null;
    moon.flying=false;
    paths.clear();
    onError();
  };
  advance(start);
  moon.redraw();
}

// Dragging has already pulled the vinyl out of its sleeve.
let drag=null, placed=null;
function fromHand({disc,pose}){
  const draw=t=>{
    const goal=point(orbit,flight.getBoundingClientRect());
    const u=ease(clamp(t/.83));
    const turn=pose.turn*(1-u);
    move(disc,mix(pose.x,goal.x,u),mix(pose.y,goal.y,u),mix(pose.d,goal.d,u),turn,'');
    seat(disc,t,turn);
  };
  return {disc,draw,duration:720,contact:.83};
}

// During direct manipulation the real disc stays under the visitor's finger.
// Horizontal drags on the phone still belong to the scrollable shelf.
let suppress=null;
function dropGesture(accepted){
  const gesture=drag;
  if(!gesture)return;
  drag=null;
  const {button,disc,choose}=gesture;
  if(!disc)return;
  suppress=button;
  setTimeout(()=>{if(suppress===button)suppress=null},340);
  button.classList.remove('carrying');
  flight.closest('#catalog').classList.remove('aiming','on-target');
  orbit.hidden=!active;orbit.inert=false;
  if(accepted){
    button.classList.add('selected');
    placed=gesture;
    choose(button);
    return;
  }
  const end=point(button.querySelector('.vinyl'),flight.getBoundingClientRect());
  const from=disc.style.transform;
  move(disc,end.x,end.y,end.d,0,'');
  const back=disc.animate([{transform:from},{transform:disc.style.transform,opacity:0}],{
    duration:reduce.matches?0:300,easing:'cubic-bezier(.13,.74,.3,1)'});
  back.onfinish=()=>disc.remove();
}
function bindDrag(choose){
  const scene=flight.closest('#catalog');
  for(const button of document.querySelectorAll('.release')){
    button.addEventListener('click',event=>{
      if(event.detail&&suppress===button){
        event.stopImmediatePropagation();
        event.preventDefault();
        suppress=null;
      }
    },true);
    button.addEventListener('pointerdown',event=>{
      if(moon.flying||button===active||!event.isPrimary||event.button!==0||!event.target.closest('.pack'))return;
      button.setPointerCapture(event.pointerId);
      drag={x:event.clientX,y:event.clientY,id:event.pointerId,button,choose};
    });
    button.addEventListener('pointermove',event=>{
      if(!drag||drag.id!==event.pointerId||drag.button!==button)return;
      const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
      if(!drag.disc){
        if(Math.hypot(dx,dy)<8)return;
        if(event.pointerType==='touch'&&Math.abs(dx)>Math.abs(dy))return;
        drag.disc=press(button);
        drag.disc.style.width=drag.disc.style.height='200px';
        flight.append(drag.disc);
        orbit.hidden=false;orbit.inert=true;
        button.classList.add('carrying');scene.classList.add('aiming');
      }
      const base=flight.getBoundingClientRect();
      const dest=point(orbit,base);
      const x=event.clientX-base.left,y=event.clientY-base.top;
      const near=Math.hypot(dest.x-x,dest.y-y)/dest.d;
      const accepted=y<=dest.y+dest.d*.68&&event.clientY>=0&&event.clientX>=0&&event.clientX<innerWidth;
      const d=mix(button.querySelector('.pack').offsetHeight*.94,dest.d,clamp(1.35-near));
      const turn=reduce.matches?0:clamp(dx/innerWidth+.5)*1.3-.65;
      drag.ready=accepted;
      scene.classList.toggle('on-target',accepted);
      drag.pose={x,y,d,turn};
      move(drag.disc,x,y,d,turn,'');
    });
    button.addEventListener('pointerup',e=>{
      if(drag?.id===e.pointerId)dropGesture(drag.ready);
    });
    for(const type of ['lostpointercapture','pointercancel']){
      button.addEventListener(type,e=>{if(drag?.id===e.pointerId)dropGesture(false)});
    }
  }
  window.addEventListener('blur',()=>dropGesture(false));
  document.addEventListener('keydown',e=>{
    if(drag&&e.key==='Escape'){e.stopPropagation();dropGesture(false)}
  },true);
}
