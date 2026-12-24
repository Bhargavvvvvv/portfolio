// The preview query only affects this visit. The normal route follows Stockholm.
function createSeason(world) {
  const names = ['winter', 'spring', 'summer', 'autumn'];
  const month = Number(new Intl.DateTimeFormat('en', { month: 'numeric', timeZone: 'Europe/Stockholm' }).format());
  const preview = previewOptions.get('season');
  const name = names.includes(preview) ? preview : names[Math.floor((month % 12) / 3)];
  world.dataset.season = name;
  const winter = name === 'winter', spring = name === 'spring', autumn = name === 'autumn';
  const summer = name === 'summer';
  const weather = world.querySelector('.weather');
  const sky = weather.getContext('2d');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let width, snowbank, branch, lastLight;
  const palette = {
    spring: ['#294227','#415c20','#72a140','#a6b542','#c0c36b','#32612b','#e6db89'],
    autumn: ['#4c2816','#713711','#ae6729','#d58723','#e0ab45','#77471f','#ffd78a'],
    winter: ['#403234','#776257','#907557','#d4c6a9','#eadfc4','#ada39b','#f2faff']
  };
  const petals = {
    spring: ['#ffe6e6','#ee94ab','#fff8ef','#ffbbc7'],
    autumn: ['#e1a025','#ca5319','#f4be44','#a93c10'],
    winter: ['#fff','#e4f2ff','#fffcf6','#b7d0eb']
  };

  // Stable variation keeps the same branches, drifts and particles through a theme change.
  function noise(i) {
    const n = Math.sin(i*12.9898 + 4.1)*43758.5453;
    return n - Math.floor(n);
  }

  // Model small wind-carved banks. Use several scales so their ridges break
  // around the grass. The texture is baked when the viewport changes.
  function snow(c, front, night) {
    const skyLight = night ? ['#6c819e','#485e7c','#2a415f'] : ['#fffdf9','#e4edf7','#a6c2dd'];
    for (let i = front ? 3 : 0; i < (front ? 5 : 3); i++) {
      const base = 163 + i * 7;
      const ridge = x => base + Math.sin(x*.038+i*9)*2 + Math.sin(x*.105+i)*.76 +
        Math.sin(x*.007-i*13)*i*.96 + noise(x+i*21)*.45;
      const paint = c.createLinearGradient(0,base-3,0,base+11);
      paint.addColorStop(0,skyLight[0]);
      paint.addColorStop(.36,skyLight[1]);
      paint.addColorStop(1,skyLight[2]);
      c.fillStyle = paint;
      c.beginPath();
      c.moveTo(0,201);
      for (let x=0; x<=width; x+=.5) c.lineTo(x,ridge(x));
      c.lineTo(width,201);
      c.fill();
      for (let j=0; j<width*3; j++) {
        const x = width*noise(j*i+j);
        const y = ridge(x) + noise(j+77)*9;
        c.fillStyle = j%3 ? '#ffffff44' : '#46628c25';
        c.fillRect(x,y,noise(j+47)*1.45,.32);
      }
    }
  }

  // Each leaf has a shaded folded half and a central vein.
  const maple = new Path2D('M0 -1 L.16 -.58 L.38 -.67 L.31 -.2 L.65 -.51 L.7 -.28 L1 -.33 L.78 0 L.93 .07 L.47 .36 L.52 .57 L.05 .49 L.03 .98 H-.03 L-.06 .5 L-.5 .6 L-.46 .38 L-.94 .1 L-.78 .01 L-1 -.38 L-.72 -.28 L-.67 -.52 L-.3 -.22 L-.37 -.7 L-.16 -.57Z');
  const fold = new Path2D('M0 -.98 L.16 -.58 L.38 -.67 L.31 -.2 L.65 -.51 L.7 -.28 L1 -.33 L.78 0 L.93 .07 L.47 .36 L.52 .57 L.05 .49Z');
  const veins = new Path2D('M0 .6V-.73 M-.6 -.07L0 .29L.67 -.08');
  function leaf(c, i) {
    c.fillStyle = petals.autumn[i%4];
    c.fill(maple);
    c.fillStyle = '#7d23094d';
    c.fill(fold);
    c.strokeStyle = '#73351291';
    c.lineWidth = .055;
    c.stroke(veins);
  }

  function adjustBank(c, night) {
    if (winter) return snow(c, false, night);
    if (!autumn && !spring) return;
    c.save();
    c.globalCompositeOperation = 'source-atop';
    if (spring) {
      c.fillStyle = '#91b44d29';
      c.fillRect(0,149,width,51);
    } else {
      // Keep the shadows between blades when the grass dries to amber.
      const surface = c.getImageData(0,0,c.canvas.width,c.canvas.height);
      const rgba = surface.data;
      for (let i=0; i<rgba.length; i+=4) {
        const light = rgba[i+1];
        rgba[i] = light*1.52;
        rgba[i+1] = light*.88;
        rgba[i+2] = light*.34;
      }
      c.putImageData(surface,0,0);
    }
    c.restore();
  }

  // Paint a few nearby twigs once, in front of the distant cloud bank.
  function bough(cosmos, night) {
    if (spring && !cosmos.naturalWidth) return;
    const corner = document.createElement('canvas');
    corner.width = 530;
    corner.height = 280;
    const c = corner.getContext('2d');
    c.scale(5,5);
    function cluster(x,y,key) {
      const row = [1,2,5,0,1,6];
      for (let j=0; j<8; j++) {
        const seed = key*13 + j;
        const diameter = 3 + noise(seed+3)*5;
        c.save();
        c.translate(x+noise(seed)*12-6,y+noise(seed+1)*11-5);
        c.rotate(noise(seed+2)*5);
        if (spring) {
          const n=row[seed%6], cell=cosmos.naturalWidth/4;
          c.drawImage(cosmos,(n%4)*cell+2,Math.floor(n/4)*cell+2,cell-4,cell-4,
            -diameter*.5,-diameter*.5,diameter,diameter);
        } else {
          c.scale(diameter*.6,diameter*.77);
          leaf(c,seed);
        }
        c.restore();
      }
    }
    const twigs = [
      [-3,33,16,19,32,14,54,10,75,-3],
      [12,22,23,25,32,30,44,27,59,23],
      [28,14,47,18,64,16,78,10,91,12],
      [2,3,34,8,48,3,76,3],
      [0,38,10,39,23,43,33,39],
      [56,10,62,13,64,17,70,21]
    ];
    c.lineCap = 'round';
    twigs.forEach((coords,i)=>{
      for (let j=2; j<coords.length; j+=2) {
        c.strokeStyle = i ? '#633829' : '#3f2a28';
        c.lineWidth = (i ? 1.45 : 3.6)*(1-j/coords.length)+.31;
        c.beginPath();
        c.moveTo(coords[j-2],coords[j-1]);
        c.lineTo(coords[j],coords[j+1]);
        c.stroke();
        cluster(coords[j],coords[j+1],i*10+j);
      }
    });
    if (night) {
      c.globalCompositeOperation = 'source-atop';
      c.fillStyle = '#0a163e80';
      c.fillRect(0,0,106,56);
    }
    return corner;
  }

  const petal = new Path2D('M-1 0Q-.35 -1.32 1 -.37L.79 -.05L1 .11Q.26 1.31 -1 0');
  // The scene is 200 units high, regardless of how wide the window is.
  function drift(t, darkness) {
    const count = width * (winter ? .78 : spring ? .074 : .038);
    for (let i=0; i<count; i++) {
      const z = noise(i+53)**2;
      const phase = i*1.324;
      const speed = winter ? 10+16*z : 7+12*z;
      const x = (noise(i)*(width+36) + t*(5+z*13) + 10*Math.sin(t*.84+phase))%(width+36)-18;
      const y = (noise(i+93)*219 + t*speed + 4*Math.sin(t*1.32+phase))%219-10;
      sky.save();
      sky.translate(x,y);
      sky.globalAlpha = (.52+z*.43) * (1 - darkness*.28);
      const angle = phase+t*(1.9+z)+.66*Math.sin(t+i);
      if (winter) {
        const radius = .32 + z*.83;
        sky.fillStyle = '#fcfeff';
        sky.beginPath();
        sky.arc(0,0,radius,0,Math.PI*2);
        sky.fill();
        if (z>.76) {
          sky.globalAlpha *= .23;
          sky.beginPath();
          sky.arc(0,0,radius*1.86,0,Math.PI*2);
          sky.fill();
        }
      } else {
        sky.rotate(angle*.63);
        const r = (autumn ? 1.65 : .9) + z*(autumn ? 3.2 : 1.55);
        sky.scale(r, r*(.24+.74*Math.abs(Math.sin(angle))));
        if (autumn) leaf(sky,i);
        else {
          sky.fillStyle = petals.spring[i%4];
          sky.fill(petal);
        }
      }
      sky.restore();
    }
  }

  function frontDrift(night) {
    const drift = document.createElement('canvas');
    const scale = weather.height/200;
    drift.width = weather.width;
    drift.height = Math.ceil(26*scale);
    const c = drift.getContext('2d');
    c.setTransform(weather.width/width,0,0,scale,0,-174*scale);
    snow(c,true,night);
    return drift;
  }
  function resize(w,h,cosmos) {
    width = w;
    lastLight = undefined;
    if (summer) return;
    weather.width=Math.round(width*h/200);
    weather.height=h;
    sky.setTransform(weather.width/width,0,0,h/200,0,0);
    if (winter) snowbank = { day: frontDrift(false), night: frontDrift(true) };
    else if (autumn || cosmos.naturalWidth) branch = { day: bough(cosmos,false), night: bough(cosmos,true) };
  }
  function draw(t, darkness) {
    if (summer || (still.matches && lastLight === darkness)) return;
    sky.clearRect(0,0,width,200);
    if (branch) {
      const sway = still.matches ? 0 : Math.sin(t*1.1)*.65;
      const extent = Math.min(width*.24,112);
      paintExposure(sky,branch,darkness,-4,-1+sway,extent,extent*28/53);
    }
    drift(still.matches ? 0 : t,darkness);
    lastLight = darkness;
  }
  return { winter, spring, autumn, colors: palette[name], petals: petals[name], adjustBank, resize, draw, leaf,
    foreground(c, darkness) { if (winter) paintExposure(c,snowbank,darkness,0,174,width,26); }
  };
}
