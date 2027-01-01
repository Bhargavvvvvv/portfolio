// Atmosphere for the original 1536-unit lake. All the effects are painted in
// the existing scene, so the water can sample the sky and buildings every frame.
const {sin,cos,PI}=Math, tau=2*PI;
const bank=578, W=1536;
const clamp=t=>Math.max(0,Math.min(1,t));
function layer(w,h){
  const c=document.createElement('canvas');
  c.width=w;c.height=h;
  return c.getContext('2d');
}
function brush(inner,outer){
  const g=layer(96,96);
  const grad=g.createRadialGradient(48,48,0,48,48,48);
  grad.addColorStop(0,inner);grad.addColorStop(.24,outer+'80');grad.addColorStop(1,outer+'00');
  g.fillStyle=grad;g.fillRect(0,0,96,96);
  return g.canvas;
}

export function createWorlds(g,moon){
  let seed=81293;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const cities=new Image();
  cities.onload=()=>moon.redraw(true);
  cities.src='cities.webp';
  const gold=brush('#fff1aa','#ff9f3c'), pearl=brush('#fffdfc','#aebffe');
  const green=brush('#aafadb','#20e1b5');
  const dust=Array.from({length:680},()=>({
    x:random()*W,y:random()*760,phase:random()*tau,z:random()**2,rate:.5+random()
  }));
  const glints=Array.from({length:116},()=>[.04+random()*.92,random(),random()*tau]);
  const masts=Array.from({length:5},(_,i)=>({x:[118,400,700,1100,1330][i],s:[.55,.79,.38,.67,.47][i],v:[-6,9,-4,7,-8][i]}));
  const twinkle=(x,y,r,alpha,brush=gold)=>{
    g.globalAlpha=clamp(alpha);
    g.drawImage(brush,x-r,y-r,2*r,2*r);
  };

  // Retain partial weights if someone chooses a new sleeve during an exchange.
  let previous={}, target='', weights={}, lastMix=-1;
  function select(era){
    previous={...weights}; target=era||''; lastMix=-1;
  }
  function update(){
    if(moon.light===lastMix)return;
    const t=lastMix=moon.light;
    weights={};
    for(const [key,value] of Object.entries(previous)){
      if(value*(1-t)>.001)weights[key]=value*(1-t);
    }
    if(target)weights[target]=(weights[target]||0)+t;
  }
  // A soft-sided painted city strip. Building lights fade in independently
  // from the mountains, which stay fixed behind the entire skyline.
  const plates=[];
  function skyline(t,pan,close,opacity,office){
    if(!cities.naturalWidth)return;
    const row=office?1:0;
    if(!plates[row]){
      const ctx=layer(1774,418);
      ctx.drawImage(cities,0,office?438:1,1774,418,0,0,1774,418);
      ctx.globalCompositeOperation='destination-in';
      const mask=ctx.createLinearGradient(0,0,1774,0);
      for(const [p,v] of [[0,0],[.04,.55],[.13,1],[.87,1],[.96,.6],[1,0]])mask.addColorStop(p,'rgba(0,0,0,'+v+')');
      ctx.fillStyle=mask;ctx.fillRect(0,0,1774,418);
      plates[row]=ctx.canvas;
    }
    const w=office?1110:1010, h=(office?232:210)+close*22;
    const x=(W-w)*.5+pan*10;
    g.save();
    g.globalAlpha=opacity;
    g.drawImage(plates[row],x,bank-h,w,h+1);
    // Warm lamps at the promenade and a few slow boats against the quay.
    for(const [u,v,p] of glints){
      const strength=opacity*clamp(Math.min(u,1-u)*7)*(.48+.26*cos(p+1.23*t));
      const X=x+u*w,Y=bank-5-v*7;
      twinkle(X,Y,4+v*9,strength*.54);
      g.fillStyle='#ffdc8d';g.globalAlpha=strength;g.fillRect(X,Y,1.3+v*2,1.35);
    }
    for(let i=0;i<4;i++){
      const u=(t*.023+i*.31)%1;
      const X=x+(i%2?u:1-u)*w;
      twinkle(X,bank-4-i,6,opacity*sin(u*PI)*.88);
    }
    g.restore();
  }

  // Woven vertical filaments with a curved lower edge. Use a single cached
  // colour strip per band and vary its length, opacity and drift across the sky.
  const curtains=[['#6577ff','#29eccf','#91ffcc'],['#9976ff','#71a0ff','#58ffde']];
  const silk=curtains.map(([top,mid,edge])=>{
    const ctx=layer(4,320), d=ctx.createLinearGradient(0,0,0,320);
    d.addColorStop(0,top+'00');d.addColorStop(.24,top+'17');
    d.addColorStop(.62,mid+'82');d.addColorStop(.8,edge+'d5');
    d.addColorStop(.85,edge+'ee');d.addColorStop(.88,mid+'91');
    d.addColorStop(1,mid+'00');ctx.fillStyle=d;ctx.fillRect(0,0,4,320);
    return ctx.getImageData(0,0,1,320).data;
  });
  // Composite each band once. Per-filament screen blending on the large
  // retinal canvas would force a read/modify/write for every column.
  const curtain=layer(W/2,275);
  const veil=curtain.createImageData(W/2,275);
  function aurora(t,pan,close,a){
    g.save();
    g.globalCompositeOperation='screen';
    for(let b=1;b>=0;b--){
      const phase=t*.29+1.18*b;
      const data=veil.data, gradient=silk[b];
      data.fill(0);
      for(let x=0;x<W;x+=2){
        const u=(x-pan*6)/W;
        const bend=sin(u*9+phase)+.47*sin(u*16.5-phase*.54)+.22*cos(33*u+phase*.6);
        const fold=sin(u*19+phase*1.1+b);
        const y=380-60*b-31*close+58*bend+14*fold+13*sin(42*u+phase);
        const h=161+39*b+56*cos(17*u-phase)+35*sin(u*10+t*.21);
        const comb=.79+.08*sin(x*.93+t*.3)+.09*cos(x*.33-phase)+.04*sin(x*2.7+t*.51);
        const bright=clamp(.65+.26*fold+.21*sin(u*26-t*.26));
        const slope=42+46*sin(u*7+phase*.53);
        // Each thread samples the same spectral ramp. Paint two pixels
        // across, blending the overlap to avoid gaps where the curtain folds.
        const edge=y*.5, strength=clamp(bright*comb*.96);
        const first=Math.max(0,Math.floor(edge-h*.425)),last=Math.min(275,edge+h*.075);
        for(let v=first;v<last;v++){
          const rel=(v-edge)/h;
          const col=Math.floor(x*.5+slope*rel);
          if(col<0||col>=767)continue;
          const offset=(v*768+col)*4;
          const at=4*Math.max(0,Math.floor(272+640*rel));
          const alpha=gradient[at+3]*strength;
          for(let index=offset;index<=offset+4;index+=4){
            data[index]=gradient[at];data[index+1]=gradient[at+1];data[index+2]=gradient[at+2];
            data[index+3]+=alpha*(1-data[index+3]/255);
          }
        }
      }
      curtain.putImageData(veil,0,0);
      g.globalAlpha=a*(b?.57:.95);
      g.drawImage(curtain.canvas,0,0,W,550);
    }
    g.restore();
  }

  const constellations=[
    [[238,266],[352,293],[428,259],[514,330],[619,291],[558,419],[462,371],[514,330]],
    [[855,270],[960,346],[1054,262],[1170,310],[1241,255],[1356,295]],
    [[960,346],[1045,413],[1149,386],[1170,310],[960,346]],
    [[514,330],[554,365],[619,291],[701,307]],
  ];
  function connections(t,pan,close,a){
    g.save();g.translate(pan*5,60-89*close);
    g.scale(1,.95);
    for(const [k,path] of constellations.entries()){
      const travel=(t*.41+k*2.17)%(path.length-1);
      const n=Math.floor(travel),f=travel-n;
      const [x0,y0]=path[n],[x1,y1]=path[n+1];
      g.beginPath();
      for(const [x,y] of path)g.lineTo(x,y);
      g.lineWidth=1.15+close*.8;g.globalAlpha=.72*a;g.strokeStyle='#e2d592';g.stroke();
      for(const [x,y] of path){
        const r=2.2+1.2*sin(x+t*1.45)**4+close;
        twinkle(x,y,r*6,a*.53);
        g.fillStyle='#fff5bd';g.globalAlpha=a;
        g.beginPath();g.arc(x,y,r,0,tau);g.fill();
        if(x%3===0){g.fillRect(x-.65,y-10,1.3,20);g.fillRect(x-8,y-.6,16,1.2)}
      }
      const x=x0+(x1-x0)*f,y=y0+(y1-y0)*f;
      twinkle(x,y,15,a,green);g.globalAlpha=a;g.fillStyle='#fffad4';
      g.beginPath();g.arc(x,y,2,0,tau);g.fill();
    }
    g.restore();
  }

  function night(t,pan,close,a){
    g.save();
    g.translate(pan*4,50-close*68);
    g.globalCompositeOperation='screen';
    g.fillStyle='#dae5ff';
    for(const {x,y,z,phase} of dust){
      const v=238+y*.34-96*x/W+24*cos(x*.005);
      g.globalAlpha=a*(.17+.59*(.5+.5*cos(t+phase)))*clamp((v-160)/100);
      const s=.85+1.85*z+close;
      g.fillRect(x,v,s,s);
      if(z>.94)twinkle(x,v,9+4*z,g.globalAlpha*.6,pearl);
    }
    for(let i=0;i<3;i++){
      const p=((t+2.1*i)%6.3)/2.12;
      if(p>1)continue;
      const x=[629,1392,1110][i]-p*295, y=[236,209,272][i]+p*132;
      const light=g.createLinearGradient(x,y,x+178,y-80);
      light.addColorStop(0,'#fffae7');light.addColorStop(.26,'#cadbffac');light.addColorStop(1,'#91aaff00');
      g.globalAlpha=a*sin(p*PI);g.fillStyle=light;
      g.beginPath();g.moveTo(x,y+1.2);g.lineTo(x+178,y-80);g.lineTo(x,y-1.2);g.fill();
      twinkle(x,y,13,a*sin(p*PI),pearl);
    }
    g.restore();
  }
  function rays(pan,a){
    g.save();g.globalCompositeOperation='screen';
    g.translate(792+pan*4,450);
    for(let i=0;i<10;i++){
      g.rotate(.63);
      const l=g.createLinearGradient(0,0,0,525);
      l.addColorStop(0,'#ffc980');l.addColorStop(1,'#ffcf7000');
      g.globalAlpha=(.092+.048*sin(i*3))*a;g.fillStyle=l;
      g.beginPath();g.moveTo(0,0);g.lineTo(-45,525);g.lineTo(39,525);g.fill();
    }
    g.restore();
  }
  function sky(t,pan,close){
    const glow=(weights.debut||0)+(weights.collaboration||0);
    if(glow)rays(pan,glow);
    if(weights['northern-lights'])aurora(t,pan,close,weights['northern-lights']);
    if(weights.midnights)night(t,pan,close,weights.midnights);
    if(weights.mastermind)connections(t,pan,close,weights.mastermind);
  }
  function shore(t,pan,close){
    if(weights.debut)skyline(t,pan,close,weights.debut,false);
    if(weights.corporate)skyline(t,pan,close,weights.corporate,true);
  }
  // The boats use the same painted sail, heel and reflected wake as the
  // original. They travel at different speeds on a more distant tack.
  function fleet(t,sail){
    if(!weights.collaboration)return;
    for(const {x,s,v} of masts){
      const x1=((x+v*t+110)%1756+1756)%1756-110;
      const y=bank-1+31*s*s+1.5*sin(t*1.3+x);
      sail(x1,y,s,Math.sign(v)*.94,t+x,weights.collaboration);
    }
  }
  const motes=dust.slice(0,78);
  function weather(t,close){
    const rain=weights.corporate,snow=weights['northern-lights'],fireflies=weights.mastermind;
    if(!rain&&!snow&&!fireflies)return;
    g.save();
    if(rain){
      g.strokeStyle='#d5efff';g.lineCap='round';
      for(const {x,y,z,phase,rate} of dust){
        const v=(y+t*(360+z*390)*rate)%700,u=(x-v*.21+W)%W;
        const a=rain*clamp((v-130)/154)*clamp((710-v)/118);
        const len=(8+z*28)*(1+.5*close);
        g.globalAlpha=a*(.11+z*.37);
        g.lineWidth=.85+z*.55+close;
        g.beginPath();g.moveTo(u,v);g.lineTo(u+len*.21,v-len);g.stroke();
        if(phase<1.6){
          const age=(t*rate*1.9+phase)%1;
          g.globalAlpha=rain*.54*(1-age);
          g.beginPath();g.ellipse(x,580+z*80,2+17*age,1+2*age,0,0,tau);g.stroke();
        }
      }
    }
    if(snow){
      g.fillStyle='#f8feff';
      for(const {x,y,z,phase,rate} of dust){
        const v=(y+t*rate*(19+z*47))%700,u=((x+33*sin(t*.5+phase+v*.011)+8*t)%W+W)%W;
        g.globalAlpha=snow*(.3+.64*z)*clamp((v-169)/113)*clamp((678-v)/95);
        g.beginPath();g.arc(u,v,(.85+1.66*z)*(1+.7*close),0,tau);g.fill();
      }
    }
    if(fireflies){
      for(const {x,y,z,phase} of motes){
        twinkle(x+12*sin(t+phase),bank-151*z+9*sin(t*.76+y),6+z*4,fireflies*(.44+.42*sin(t*1.4+phase)),gold);
      }
    }
    g.restore();
  }
  return {select,update,sky,shore,fleet,weather,weight:key=>weights[key]||0};
}
