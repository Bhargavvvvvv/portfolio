import {createWorlds} from './worlds.js?v=3';
// The stage, record and controls all use this same waterline.
const W = 1536, bank = 578;
const {sin, cos, PI} = Math;
const tau = PI * 2;

function surface(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas.getContext('2d');
}

function sprite(source, x, y, width, height, size = width) {
  const layer = surface(size, Math.round(height * size / width));
  layer.imageSmoothingQuality = 'high';
  // Sprite coordinates use the original 2172 × 724 sheet, even on a phone.
  const scale=source.naturalWidth/2172;
  layer.drawImage(source, x*scale, y*scale, width*scale, height*scale, 0, 0, layer.canvas.width, layer.canvas.height);
  return layer.canvas;
}

// A transparent layer of flecks and long, broken strokes softens the transition
// from the paper of the record jackets to the painted sky.
function grain(random) {
  const ctx = surface(W, bank);
  const image = ctx.createImageData(W, bank);
  for (let i=0; i<image.data.length; i+=4) {
    const value = random() > .5 ? 255 : 0;
    image.data[i]=image.data[i+1]=image.data[i+2]=value;
    image.data[i+3]=random()**3 * 16;
  }
  ctx.putImageData(image,0,0);
  for (let i=0; i<560; i++) {
    const x=random()*W, y=346+random()*210;
    ctx.fillStyle=i%2?'#fad4ac09':'#49395e0c';
    ctx.fillRect(x,y,random()**3*160,random()*1.8);
  }
  return ctx.canvas;
}

// Extend the high sky behind the introduction even when the lake is scaled
// down to phone width. This layer can be painted once and moved as a whole.
function upperSky(random,weather) {
  const canvas=document.querySelector('.canopy');
  const ctx=canvas.getContext('2d');
  if(!ctx)return;
  ctx.globalAlpha=.085;
  ctx.drawImage(weather,0,0,weather.naturalWidth,310*weather.naturalWidth/2172,30,398,974,137);
  ctx.fillStyle='#ffeed6';
  for(let i=0;i<580;i++){
    const r=random()**5;
    ctx.globalAlpha=.16+r*.74;
    ctx.beginPath();
    ctx.arc(random()*canvas.width,random()*canvas.height,.5+1.12*r,0,tau);
    ctx.fill();
  }
}

// Near silhouettes have more parallax than the houses across the lake.
// Paint the tapered blades and seed heads once per bank.
function reeds(random) {
  const ctx=surface(620,520);
  ctx.scale(2,2);
  for(let i=0;i<250;i++){
    const x=5+random()*260;
    const reach=1-x/320;
    const bottom=206+random()*60;
    const height=reach*(60+121*random());
    const lean=height*(random()-.23)*.92;
    const top=bottom-height;
    const w=2+random()*6;
    const tone=ctx.createLinearGradient(0,top,0,bottom);
    tone.addColorStop(0,i<80?'#343447':'#111321');
    tone.addColorStop(.8,'#060b17');
    ctx.fillStyle=ctx.strokeStyle=tone;
    ctx.beginPath();
    ctx.moveTo(x-w,bottom);
    ctx.quadraticCurveTo(x+lean*.12,top+height*.31,x+lean,top);
    ctx.quadraticCurveTo(x+lean*.28,top+height*.31,x+w,bottom);
    ctx.fill();
    if(i%11===0){
      ctx.save();
      ctx.translate(x+lean,top);
      ctx.rotate(Math.atan2(lean*.75,height*.38));
      ctx.lineWidth=1.6;
      ctx.beginPath();ctx.moveTo(0,3);ctx.lineTo(0,-38);ctx.stroke();
      for(let j=0;j<20;j++){
        const side=j%2?1:-1;
        const spread=random()*5*(1-j/26);
        ctx.beginPath();
        ctx.ellipse(side*spread,-1.9*j,1.3,4+random()*4,side*.35,0,tau);
        ctx.fill();
      }
      ctx.restore();
    }
  }
  ctx.globalCompositeOperation='destination-in';
  const fade=ctx.createLinearGradient(0,178,0,258);
  fade.addColorStop(0,'black');fade.addColorStop(1,'transparent');
  ctx.fillStyle=fade;
  ctx.fillRect(0,0,310,260);
  return ctx.canvas;
}

// Read each painted asset once, before the first interaction. A tiny
// brightness table then recolours a prepared sheet without a GPU readback.
function tinted(image,strength){
  const w=image.width,h=image.height;
  const source=image.getContext('2d').getImageData(0,0,w,h).data;
  const level=new Uint8Array(w*h);
  for(let i=0,k=0;i<source.length;i+=4,k++){
    level[k]=(source[i]*3+source[i+1]*4+source[i+2])>>3;
  }
  return palette=>{
    const ctx=surface(w,h);
    const copy=ctx.createImageData(w,h), data=copy.data;
    const ramp=palette.map(hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)));
    const table=new Float32Array(768);
    for(let i=0;i<256;i++){
      const u=Math.max(0,(i-13)/242)*(ramp.length-1);
      const n=Math.min(Math.floor(u),ramp.length-2);
      for(let j=0;j<3;j++)table[i*3+j]=strength*(ramp[n][j]+(ramp[n+1][j]-ramp[n][j])*(u-n));
    }
    const original=1-strength;
    for(let i=0,k=0;i<data.length;i+=4,k++){
      if(!source[i+3])continue;
      const tone=level[k]*3;
      data[i]=table[tone]+original*source[i];
      data[i+1]=table[tone+1]+original*source[i+1];
      data[i+2]=table[tone+2]+original*source[i+2];
      data[i+3]=source[i+3];
    }
    ctx.putImageData(copy,0,0);
    return ctx.canvas;
  };
}

export function createShore(g, range, weather, moon) {
  const worlds=createWorlds(g,moon);
  let seed = 1989;
  const random = () => (seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296;
  const paper=grain(random);
  const paint = {
    peaks: sprite(range,0,0,2172,724,Math.min(range.naturalWidth,2016)),
    bank: sprite(weather,0,0,2172,310,1180),
    wisp: sprite(weather,0,350,2172,95,960)
  };
  const boat=sprite(weather,896,448,364,264);
  const stars=Array.from({length:180},()=>({
    x:random()*W, y:random()*344, phase:random()*tau, size:.55+1.2*random()**4
  }));
  const flashes=Array.from({length:780},(_,i)=>({
    x:i<192?792+(random()-.5)*270:W*random(), y:random()**1.3*174,
    length:3+16*random(), phase:random()*tau, speed:1.05+random()*1.6
  }));
  const reflection=surface(W,268);
  upperSky(random,weather);
  const grasses=[reeds(random),reeds(random)];
  // Keep the most recent tinted assets hot without retaining six large
  // copies of the mountain sheet on a phone.
  const peaks=tinted(paint.peaks,.65), clouds=tinted(paint.bank,.84), wisp=tinted(paint.wisp,.82);
  const editions=new Map();
  function edition(era, palette){
    if(!era)return paint;
    if(editions.has(era))return editions.get(era);
    const tones=palette.slice();
    if(era==='corporate')tones[3]='#abc5d4';
    if(era==='northern-lights')tones[3]='#cdeaf4';
    if(era==='midnights')tones[3]='#5977bc';
    const art={
      peaks:peaks(tones),bank:clouds(tones),wisp:wisp(tones)
    };
    if(editions.size===3)editions.delete(editions.keys().next().value);
    editions.set(era,art);
    return art;
  }

  // Blend the three strips of paint, never a screenshot of the scene.
  // That keeps the one live sun, the vinyl and its reflection independent
  // of the change in light, even if a new sleeve interrupts a long fade.
  const buffers={}, mixed={};
  for(const [key,asset] of Object.entries(paint)){
    buffers[key]=surface(asset.width,asset.height);
  }
  let colors=moon.colors, from=paint, to=paint, art=paint;
  function changeLight(era,palette){
    if(art===mixed){
      // These blended textures are about to be reused. Save only their
      // current colors, with no sun, record or moving objects baked in.
      from={};
      for(const [key,asset] of Object.entries(art)){
        const copy=surface(asset.width,asset.height);
        copy.drawImage(asset,0,0);
        from[key]=copy.canvas;
      }
    }else from=art;
    art=from;
    to=edition(era,palette);
    worlds.select(era);
  }
  function paintAt(t){
    if(t===1)from=to;
    if(t===0||from===to)return from;
    for(const [key,ctx] of Object.entries(buffers)){
      // Add weighted, premultiplied samples once per texture so the ridges
      // keep their exact silhouette and every passing cloud uses the same tint.
      ctx.globalCompositeOperation='copy';
      ctx.globalAlpha=1-t;
      ctx.drawImage(from[key],0,0);
      ctx.globalCompositeOperation='lighter';
      ctx.globalAlpha=t;
      ctx.drawImage(to[key],0,0);
      mixed[key]=ctx.canvas;
    }
    return mixed;
  }
  function layer(key,x,y,w,h){
    g.drawImage(art[key],x,y,w,h);
  }

  function sunset(t,pan,close) {
    const [night,shadow,rose,apricot,cream]=colors;
    const sky=g.createLinearGradient(0,0,0,bank);
    sky.addColorStop(0,night);
    sky.addColorStop(.18,night);
    sky.addColorStop(.59-.12*close,shadow);
    sky.addColorStop(.77-.06*close,rose);
    sky.addColorStop(.92,apricot);
    sky.addColorStop(1,cream);
    g.fillStyle=sky;
    g.fillRect(0,0,W,bank);
    g.fillStyle='#ffedd9';
    for(const {x,y,phase,size} of stars) {
      g.globalAlpha=.12+.7*(.5+.5*sin(.84*t+phase))**3;
      g.beginPath();
      g.arc(x+pan*size*2,y,size,0,tau);
      g.fill();
    }
    g.globalAlpha=1;
    g.save();
    g.translate(moon.x,moon.y);
    const r=moon.size/2;
    const glow=g.createRadialGradient(0,0,r*.8,0,0,r*2.38);
    glow.addColorStop(0,cream+'9a');
    glow.addColorStop(.28,apricot+'63');
    glow.addColorStop(1,rose+'00');
    g.fillStyle=glow;
    g.fillRect(-3*r,-3*r,6*r,6*r);
    g.restore();
    worlds.sky(t,pan,close);
    // The denser banks pass behind the label. Only thin strands cross it.
    cloud('bank',-236,302,780,114,3.8,.14,t,pan,close);
    cloud('wisp',1099,259,807,35,3.2,.12,t,pan,close);
    cloud('bank',-100,384,720,82,5.6,.52,t,pan,close);
    cloud('bank',900,402,802,98,6.8,.88,t,pan,close);
    g.save();
    g.translate(moon.x,moon.y);
    if(moon.opacity<1){
      const sun=g.createLinearGradient(0,-r,0,r);
      sun.addColorStop(0,'#fff7d9');
      sun.addColorStop(.53,cream);
      sun.addColorStop(1,apricot);
      g.fillStyle=sun;
      g.globalAlpha=1-moon.opacity;
      g.beginPath();g.arc(0,0,r,0,tau);g.fill();
    }
    if(moon.disc && moon.opacity) {
      g.globalAlpha=moon.opacity;
      g.rotate(moon.rotation);
      g.drawImage(moon.disc,-r,-r,r*2,r*2);
      if(moon.reveal){
        // Wipe along the grooves from the outer rim to the paper label.
        const edge=r*(.34+.66*(1-moon.reveal.age)**1.5);
        g.beginPath();g.arc(0,0,edge,0,tau);
        g.strokeStyle='#fff4c4bf';g.lineWidth=3;g.stroke();
        g.clip();
        g.drawImage(moon.reveal.before,-r,-r,r*2,r*2);
      }
    }
    g.restore();
    cloud('wisp',114,431,680,27,3.8,.39,t,pan,close);
    cloud('wisp',838,468,750,36,4.6,.52,t,pan,close);
    cloud('wisp',455,504,420,21,7.6,.42,t,pan,close);
    g.drawImage(paper,0,0);
  }

  function cloud(key,start,base,w,h,speed,opacity,t,pan,close) {
    // Independent wind speeds and enough offstage space for each loop.
    const period=W+w+64;
    const x=start+speed*(pan-t);
    const left=x-Math.floor((x+w+32)/period)*period;
    g.globalAlpha=opacity;
    layer(key,left,base-h-56*close,w,h);
    g.globalAlpha=1;
  }

  const windows=[[1782,576],[1807,576],[1920,614],[1968,614],[1943,560]];
  let left=0, width=W;
  function mountains(t,pan,close) {
    width=W+38+close*72;
    const h=350+close*65;
    left=(W-width)/2+pan*14;
    layer('peaks',left,bank-h,width,h);
    g.save();
    g.translate(left,bank-h);
    g.scale(width/2172,h/724);
    // Each chimney gives off a soft plume which dissipates in the crosswind.
    for(const [x,y] of [[1846,509],[2034,495]]){
      for(let i=0;i<32;i++){
        const age=(i/32+t*.135)%1;
        const u=x-age*age*105+age*7*cos(t*1.6-age*11);
        const v=y-154*age;
        g.fillStyle='#ffdac7';
        g.globalAlpha=.072*(1-age)**1.5;
        g.beginPath();
        g.ellipse(u,v,6+age*26,8+age*20,-.52,0,tau);
        g.fill();
      }
    }
    for(const [x,y] of windows){
      const light=g.createRadialGradient(x,y,0,x,y,43);
      light.addColorStop(0,'#ffecad');
      light.addColorStop(.28,'#ffb156ad');
      light.addColorStop(1,'#ff842600');
      const midnight=worlds.weight('midnights');
      g.globalAlpha=Math.min(1,.53+.19*midnight+.08*sin(t*2.7+x)+.06*cos(t*4.6-x));
      if(midnight){
        g.save();
        g.globalAlpha*=midnight*.36;
        g.translate(x,y);g.scale(1.75,1.7);g.translate(-x,-y);
        g.fillStyle=light;
        g.fillRect(x-43,y-43,86,86);g.restore();
      }
      g.fillStyle=light;
      g.fillRect(x-43,y-43,86,86);
    }
    g.restore();
  }

  function crest(x,y,span,thickness) {
    g.beginPath();
    g.moveTo(x-span,y);
    g.quadraticCurveTo(x,y+thickness*1.75,x+span,y-.4);
    g.quadraticCurveTo(x,y-thickness,x-span,y);
    g.fill();
  }
  function lake(t) {
    // Capture the changing sky and shore once. The spacing between wavelets
    // increases in the foreground as the reflection breaks up into darkness.
    const ratio=g.canvas.width/W;
    const h=reflection.canvas.height;
    reflection.drawImage(g.canvas,0,(bank-h)*ratio,W*ratio,h*ratio,0,0,W,h);
    g.fillStyle=colors[0];
    g.fillRect(0,bank,W,446);
    for(let i=0,y=0;y<356;i++){
      const near=y/356, band=1+Math.floor(near*5);
      const wave=t*1.6-y*.23;
      const skew=(2+near*23)*(sin(wave+i*2.1)+.72*sin(wave*1.2+i*9));
      const from=Math.max(1,h*(1-Math.exp(-y/170))+(2+near*21)*sin(i*4.1+t*1.32));
      g.globalAlpha=(.56+.075*cos(i*1.91-wave))*(1-near)**1.72;
      g.drawImage(reflection.canvas,0,h-from,W,1,skew,bank+y,W,band+.6);
      y+=band;
    }
    for(const {x,y,length,phase,speed} of flashes) {
      const glint=(.5+.5*sin(t*speed+phase))**2;
      const px=x+7*cos(t*.84+phase);
      const py=bank+1+y+1.6*sin(t*speed+phase);
      // Short ripples sample different heights of the scene so the entire
      // width of the lake never undulates in lockstep.
      const falloff=(1-y/174)**1.5;
      const sample=1.48*y+27*cos(phase+t*1.27);
      g.globalAlpha=.46*falloff;
      g.drawImage(reflection.canvas,x-length,h-Math.max(2,sample),2*length,2,
        px-length,py,2*length,1.3+y*.015);
      const gold=Math.abs(px-moon.x)<(88-y*.29)*(1+sin(phase)*.31);
      g.globalAlpha=(.12+.72*glint)*falloff;
      g.fillStyle=gold?(phase>4?colors[4]:colors[3]):phase<3?colors[0]:colors[1];
      crest(px,py,length*(.37+.78*glint),.75+glint);
    }
    g.fillStyle='#ffc574';
    for(const [window] of windows) {
      const x=left+width*window/2172;
      for(let i=1;i<23;i++){
        const phase=i*36+window;
        const light=(.5+.5*sin(phase+t*2))**2;
        g.globalAlpha=(.13+.73*light)*(1-i/23);
        crest(x+(2+i*.49)*sin(phase-t),bank+i*3+sin(t+i),2+light*8,1.2);
      }
    }
    g.globalAlpha=1;
  }
  function sailboat(x,y,scale,heading,t,opacity=1) {
    g.save();
    g.translate(x,y);
    g.scale(scale,scale);
    const w=112*(.22+.78*Math.abs(heading));
    g.scale(heading<0?-1:1,1);
    // The reflection follows the same tack as the sail.
    for(let i=0;i<32;i++){
      g.globalAlpha=opacity*.57*(1-i/32);
      const skew=(2+i*.42)*sin(t*1.95+i*2.27);
      g.drawImage(boat,0,251-i*7,boat.width,7,skew-w/2,1+i*1.88,w,2);
    }
    g.globalAlpha=opacity;
    g.rotate(.028*sin(t*2.35-.8)+.014*cos(t*1.53));
    g.drawImage(boat,-w/2,-80,w,81);
    g.restore();
  }

  function foreground(time,pan,close) {
    worlds.weather(time,close);
    for(let i=0;i<2;i++){
      const side=i?-1:1;
      const wind=.028*sin(time*.8+i)+.015*cos(time*1.23+i);
      g.save();
      g.translate(i*W+pan*34,814+close*42);
      g.transform(side,0,wind,1,0,0);
      g.drawImage(grasses[i],-75,-260,310,260);
      g.restore();
    }
  }
  function render(time,pan,close) {
    colors=moon.colors;
    art=paintAt(moon.light);
    worlds.update();
    sunset(time,pan,close);
    mountains(time,pan,close);
    worlds.shore(time,pan,close);
    lake(time);
    worlds.fleet(time,sailboat);
  }
  return {render,changeLight,sailboat,foreground};
}
