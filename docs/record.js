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
  const rim=getComputedStyle(document.documentElement).getPropertyValue('--light').trim();
  const circle=(r,color)=>{
    g.beginPath();g.arc(0,0,r,0,tau);
    g.fillStyle=color;g.fill();
  };
  g.translate(380,380);
  circle(379,rim);circle(374,'#0a090c');circle(361,'#232129');
  for(let r=360;r>135;r-=3){
    g.beginPath();g.arc(0,0,r,0,tau);
    g.lineWidth=1.6;
    g.strokeStyle=r%36===0?'#aaa8':'#07060ad9';g.stroke();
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

let active=null, requested=null, running=false, labelPending=false;
function refreshLabel(){
  if(!active || moon.flying)return;
  moon.disc=press(active);
  moon.redraw();
}
grooves.addEventListener('etched',()=>{
  if(active?.dataset.era==='collaboration')refreshLabel();
});
// A visitor can choose an era before the scenery has loaded.
export function connect(sceneMoon,art,initial){
  moon=sceneMoon;
  sheet=art;
  sheet.addEventListener('load',()=>{
    if(moon.flying)labelPending=true;
    else refreshLabel();
  });
  if(!initial)return;
  active=requested=initial;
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
function traveler(button,disc,angle) {
  // Keep the user-triggered path in both modes. Reduced motion removes
  // the extra tilt, spin and swell.
  const calm=reduce.matches;
  const base=flight.getBoundingClientRect();
  const pack=button.querySelector('.pack');
  const slot=button.getBoundingClientRect();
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
  for (const layer of [disc,sleeve]){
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
  return t=>{
    // Track the moon's own drift through the final handoff to the canvas.
    const end=t<fly?destination:point(orbit,flight.getBoundingClientRect());
    const raise=ease(clamp(t/.21))*(1-ease(clamp((t-.46)/.28)));
    const opening=ease(clamp((t-.09)/(cleared-.09)));
    const degree=tilt*raise;
    const sx=x+shift*raise, sy=y-lift*raise;
    const pose=shelfPose(pack,cx,y,1-raise);
    move(sleeve,sx,sy,size,degree,pose);

    // The full label clears the paper before the record traces its arc.
    const slide=mix(housed,clear,opening);
    const u=ease(clamp((t-fly)/(.95-fly)));
    const px=t<fly?sx+Math.cos(degree)*slide:mix(exitX,end.x,u);
    const py=t<fly?sy+Math.sin(degree)*slide:
      mix(mix(exitY,crest,u),mix(crest,end.y,u),u);
    const diameter=mix(size*.97,end.d,u)+(calm?0:Math.sin(u*Math.PI)*size*.15);
    const turn=calm?angle:angle-(1-ease(clamp((t-.25)/.75)))*(tau-previewAngle);
    const bank=calm?0:Math.sin(u*Math.PI)*.44;
    move(disc,px,py,diameter,turn,t<fly?pose:'',bank);

    // Pass the same texture to the sky behind the clouds. Keep the front
    // copy opaque until the new disc is in place so the moon never flashes.
    moon.disc=disc;
    moon.rotation=turn;
    moon.opacity=ease(clamp((t-.83)/.095));
    disc.style.opacity=1-ease(clamp((t-.925)/.075));
  };
}

const takeTime=2450, returnTime=1550;
function revealSleeve(button){
  const box=button.getBoundingClientRect();
  if(box.left<0 || box.right>innerWidth){
    button.closest('.bin').scrollLeft+=box.left+(box.width-innerWidth)/2;
  }
}

// Only one trip may own the flying canvas. Further clicks change the
// destination, including while an old record is on the way back.
async function trip(button,returning){
  revealSleeve(button);
  const target=returning?null:button;
  const changingScene=!returning || !requested;
  const era=target?.dataset.era;
  const light=changingScene?moon.relight(era):null;
  const disc=returning?moon.disc:press(button);
  const duration=returning?returnTime:takeTime;
  const draw=traveler(button,disc,returning?moon.rotation:0);
  let t=0, last=performance.now(), reversing=false;
  while(true){
    const now=performance.now();
    const dt=Math.min(65,now-last);
    t=clamp(t+(reversing?-dt/returnTime:dt/duration));
    last=now;
    draw(returning?1-t:t);
    light?.(ease(t));
    if(t===1 || (reversing && t===0))break;
    // A changed mind during extraction can still put the record straight
    // back, without changing the displayed story or spawning another copy.
    if(!returning && requested!==button && t<.24)reversing=true;
    await new Promise(requestAnimationFrame);
  }
  const landed=!returning && !reversing;
  flight.replaceChildren();
  button.classList.remove('lifting');
  button.classList.toggle('selected',landed);
  active=landed?button:null;
  moon.disc=landed?disc:null;
  moon.opacity=landed?1:0;
  moon.rotation=0;
}

export async function changeRecord(button,onSettled){
  requested=button;
  if(running)return;
  running=true;
  orbit.hidden=false;
  orbit.inert=true;
  moon.flying=true;
  moon.redraw();
  while(active!==requested || (!active && document.documentElement.dataset.era)){
    if(active)await trip(active,true);
    else if(requested)await trip(requested,false);
    else {
      // Escape during a swap can leave the record already shelved. Finish
      // fading the last scene back to the intro without a second trip.
      const restore=moon.relight(null);
      const start=performance.now();
      let t=0;
      do{
        t=clamp((performance.now()-start)/640);
        restore(ease(t));
        if(t<1)await new Promise(requestAnimationFrame);
      }while(t<1);
    }
    if(!active && requested){
      // A brief beat with the old sleeve closed before the next one lifts.
      await new Promise(resolve=>setTimeout(resolve,90));
    }
  }
  orbit.hidden=!active;
  orbit.inert=false;
  running=moon.flying=false;
  if(active?.dataset.era==='collaboration'||labelPending)refreshLabel();
  labelPending=false;
  moon.redraw(true);
  onSettled(active);
}
