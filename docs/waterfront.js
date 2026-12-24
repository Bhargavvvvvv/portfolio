// Keep both exposures in the same live coordinate system. Only a change
// of light needs a second draw. All positions are advanced just once.
function paintExposure(c, pair, amount, ...args) {
  if (amount < 1) c.drawImage(pair.day, ...args);
  if (amount > 0) {
    c.globalAlpha = amount;
    c.drawImage(pair.night, ...args);
    c.globalAlpha = 1;
  }
}

function mixInk(day, night, amount) {
  if (amount === 0) return day;
  if (amount === 1) return night;
  const channel = i => {
    const a = parseInt(day.slice(i, i+2), 16);
    const b = parseInt(night.slice(i, i+2), 16);
    return Math.round(a + (b-a)*amount);
  };
  return 'rgb(' + channel(1) + ',' + channel(3) + ',' + channel(5) + ')';
}

// Lay out the night exposure once in the daylight panorama's coordinates.
// The far towers and the houses along the quay have different offsets.
function alignNight(source, canvas) {
  const c = canvas.getContext('2d');
  // Daylight x, horizontal offset of the roof, horizontal offset of the facade.
  const landmarks = [
    [0,0,0], [345,2,2], [604,5,4], [800,11,10], [987,18,15],
    [1340,21,19], [1630,20,19], [1825,17,12], [1985,7,5], [2172,0,0]
  ];
  // Night y, day y and the fraction of facade offset to use in the band
  // ending here. Transition from roof to wall around the eaves.
  const levels = [
    [0,0,0], [378,379,0], [405,405,.35], [433,432,.82],
    [477,475,1], [506,503,1], [525,519,1], [724,724,1]
  ];
  for (let i=1; i<levels.length; i++) {
    const [sy, dy] = levels[i-1];
    const [end, base, mix] = levels[i];
    let left = 0, start = 0;
    for (const [x,roof,wall] of landmarks.slice(1)) {
      const right = x - roof - (wall-roof)*mix;
      c.drawImage(source, left, sy, right-left, end-sy, start, dy, x-start, base-dy);
      left = right;
      start = x;
    }
  }

  // Position each steeple by its clock and finial. Clip along the nearer roofs
  // so the houses retain their own alignment at the foot of the towers.
  function tower(outline, clockX, targetX, lean) {
    c.save();
    c.clip(new Path2D(outline));
    c.translate(targetX, 320);
    c.transform(.95, 0, lean, .984, 0, 0);
    c.drawImage(source, -clockX, -320);
    c.restore();
  }
  tower('M580 95 H740 V355 L703 382 L671 382 L658 387 L642 379 L623 373 L614 363 H597 V353 H580 Z',
    635,666,-.016);
  tower('M1424 132 H1540 V342 H1525 V353 H1479 V345 H1470 V353 H1449 V343 H1424 Z',
    1462,1497,-.02);
}

// The skyline, moving sky and water share one crop in the original 2172 × 724 space.
function createWaterfront(world) {
  const canvas = world.querySelector('.waterfront');
  const c = canvas.getContext('2d');
  if (!c) return (_, dark) => Number(dark);
  const day = world.querySelector('.day');
  const night = world.querySelector('.night');
  const dusk = world.querySelector('.dusk');
  const clouds = world.querySelector('.clouds');
  const vessels = world.querySelector('.vessels');
  const W = 2172, H = 724, shore = 520;
  c.setTransform(canvas.width/W, 0, 0, canvas.height/H, 0, 0);
  const loaded = img => img.complete && img.naturalWidth;
  const wrap = (x, period) => (x % period + period) % period;

  if (loaded(dusk)) alignNight(dusk, night);
  else dusk.addEventListener('load', () => alignNight(dusk, night), { once: true });

  // One fixed skyline keeps the clouds behind the spires throughout the fade.
  function skyline() {
    const mask = document.createElement('canvas');
    mask.width = W;
    mask.height = 440;
    const pen = mask.getContext('2d');
    pen.drawImage(day, 0, 0);
    const pixels = pen.getImageData(0, 0, W, mask.height);
    const rgba = pixels.data;
    for (let i=0; i<rgba.length; i+=4) {
      const r = rgba[i], g = rgba[i+1], b = rgba[i+2];
      const sky = b > 169 && b > r+22 && b > g+5;
      rgba[i+3] = sky ? 0 : 255;
    }
    pen.putImageData(pixels, 0, 0);
    return mask;
  }

  // Use the registered daylight roofline for both exposures. Dark tiles
  // hold snow, while chimneys, windows and the ochre walls show through.
  function snowCaps() {
    const strip = document.createElement('canvas');
    strip.width = W;
    strip.height = 172;
    const brush = strip.getContext('2d');
    brush.drawImage(day, 0, -326);
    const image = brush.getImageData(0,0,W,strip.height);
    const a = image.data;
    const eaves = [[43,225],[98,221],[143,226],[180,218],[202,211],[241,211],[278,208],
      [346,210],[406,197],[497,211],[555,190],[622,201],[691,203],[805,212],
      [857,205],[886,212],[928,218],[1015,217],[1086,223]];
    for (let x=0; x<W; x++) {
      const bottom = eaves.find(([end]) => end*2>x)[1]*2;
      for (let i=x*4; i<a.length; i+=W*4) {
        const y = 326 + Math.floor(i/(4*W));
        const [r,g,b] = [a[i],a[i+1],a[i+2]];
        const tile = y<bottom && y>340 && g<145 && Math.abs(r-b)<42 && g>=r-19;
        const tree = (x<185 || x>1892) && g>r*.94 && g>b && g<134;
        // Dark recesses between neighbouring roofs remain visible.
        const level = Math.min(1,Math.max(0, (g-41)/65));
        const frost = tree ? level*.84 : tile ? Math.sqrt(level) : 0;
        a[i]=237; a[i+1]=246; a[i+2]=255; a[i+3]=frost*202;
      }
    }
    brush.putImageData(image,0,0);
    return strip;
  }

  // Starting position, base altitude, width, wind speed and cloud bank.
  const banks = [
    [625, 348, 610, 4.2, 1], [1290, 324, 1220, 5.3, 1],
    [-150, 351, 990, 8.5, 0], [1560, 353, 510, 7.3, 0, true]
  ];
  function drawClouds(t, darkness) {
    if (!loaded(clouds)) return;
    for (const [start, base, span, speed, low, flip] of banks) {
      const sourceY = low ? 568 : 0;
      const sourceHeight = low ? 273 : 540;
      const h = span * sourceHeight / clouds.naturalWidth;
      c.save();
      c.globalAlpha = (low ? .72 : 1) * (1 - darkness * .81);
      if (flip) c.scale(-1,1);
      for (let x = wrap(start + speed*t, W); x + span > 0; x -= W) {
        c.drawImage(clouds, 0, sourceY, clouds.naturalWidth, sourceHeight,
          flip ? -x-span : x, base-h, span, h);
      }
      c.restore();
    }
  }

  // Gulls alternate short bouts of flapping with long glides. The wing tips
  // follow the elbows a fraction of a beat later.
  const flock = [
    [1030, 137, 39, 1, 0], [965, 165, 39, .74, 1.3],
    [1760, 218, -29, .98, 3], [1830, 248, -29, .67, 3.8],
    [190, 188, 31, .76, 5], [1410, 301, 19, .58, 7]
  ];
  function gulls(t, darkness) {
    const wing = mixInk('#fffdf5', '#b1bed9', darkness);
    const body = mixInk('#687588', '#566782', darkness);
    for (const [start, altitude, speed, size, phase] of flock) {
      const x = wrap(start + speed*t + 36, W+72) - 36;
      const y = altitude + 14*Math.sin(t*.62 + phase) + 4*Math.sin(t*1.35+phase);
      const flap = Math.max(0, Math.sin(t*1.7 + phase));
      const beat = t*13 + phase*3;
      const elbow = -5 + flap*6*Math.sin(beat);
      const tip = -4 + flap*13*Math.sin(beat-.8);
      c.save();
      c.translate(x, y);
      c.scale(size*Math.sign(speed), size);
      c.rotate(Math.sin(t*.8 + phase)*.24);
      c.fillStyle = wing;
      for (const side of [-1,1]) {
        c.beginPath();
        c.moveTo(0, 1);
        c.quadraticCurveTo(side*8, elbow-4, side*21, tip);
        c.quadraticCurveTo(side*9, elbow, 0, 4);
        c.fill();
      }
      c.fillStyle = body;
      c.beginPath();
      c.ellipse(0, 3, 4.5, 1.6, -.2, 0, Math.PI*2);
      c.fill();
      c.restore();
    }
  }

  // Shorter waves at the far bank, longer ripples nearer the viewer.
  function water(t, image, alpha) {
    if (!alpha) return;
    c.globalAlpha = alpha;
    for (let y=shore; y<H;) {
      const z = (y-shore)/(H-shore);
      const h = Math.min(H-y, z < .4 ? 3 : 5);
      const wave = Math.sin(t*2.15 + y*.18) + .55*Math.sin(t*1.55 - y*.39);
      const dx = (1.7+z*4.5) * wave;
      const dy = (.8+z*1.6) * Math.sin(t*1.7 - y*.15);
      c.drawImage(image, 10+dx, Math.min(H-h,y+dy), W-20, h, 0, y, W, h);
      y += h;
    }
    c.globalAlpha = 1;
  }
  function glints(t, darkness) {
    c.fillStyle = mixInk('#ffffeb', '#ffbd6a', darkness);
    for (let i=0; i<196; i++) {
      const glow = Math.sin(t*(1.9+(i%7)*.14) + i*11.3);
      if (glow < .25) continue;
      const x = (i*117.37) % W + Math.sin(t*1.37+i)*12;
      const y = shore + 4 + (i*37.81)%180 + Math.sin(i-t)*3;
      c.globalAlpha = (glow-.25)*.85;
      c.beginPath();
      c.ellipse(x,y,2+glow*(i%9),.7+glow*.6,0,0,Math.PI*2);
      c.fill();
    }
    c.globalAlpha = 1;
  }

  // Crop each boat to its waterline. The ferry and the two sailboats share a sheet.
  const sprites = [[14, 12, 555, 186], [17, 211, 298, 349], [331, 312, 230, 251]];
  const routes = [
    [1940, 544, 10, 40, 2], [1480, 555, -27, 170, 0],
    [161, 566, 15, 56, 1], [510, 581, 19, 62, 2]
  ];
  function sail(t, darkness) {
    if (!loaded(vessels)) return;
    for (const [start, line, speed, width, type] of routes) {
      const [sx,sy,sw,sh] = sprites[type];
      const height = width*sh/sw;
      const phase = t*(type ? 2.1 : 1.7) + start;
      const x = wrap(start+speed*t+185, W+370)-185;
      const y = line + Math.sin(phase)*(type ? 2.3 : 1.1);
      if (x < -180 || x > W+180) continue;
      c.save();
      c.translate(x, y);
      c.scale(Math.sign(speed), 1);
      // Broken, receding reflection of this hull and its lights.
      for (let j=0; j<10; j++) {
        const shift = Math.sin(t*2.4+j*1.55)*(.8 + j*.54);
        c.globalAlpha = .45*(1-j/10);
        c.drawImage(vessels, sx, sy+sh-8-j*9, sw, 8,
          -width/2+shift, 2+j*3, width, j%3===0 ? 1 : 2);
      }
      c.fillStyle = '#efffff';
      for (let i=0; i<21; i++) {
        const age = (i*.713 + t*.61)%1;
        const trail = age*(type ? 53 : 126);
        c.globalAlpha = (1-age)*.55;
        c.beginPath();
        c.ellipse(-width*.39-trail, Math.sin(i*4)*(2+age*7)+age*6, 6+age*5, 1, 0, 0, Math.PI*2);
        c.fill();
      }
      c.globalAlpha = 1 - darkness*.47;
      c.rotate(Math.sin(phase-.9)*(type ? .052 : .012));
      c.drawImage(vessels, sx, sy, sw, sh, -width/2, -height, width, height);
      if (!type && darkness > 0) {
        c.globalAlpha = darkness*.95;
        c.fillStyle = '#ffcd80';
        for (let i=-68; i<40; i+=8) c.fillRect(i,-15,4,3);
      }
      c.restore();
    }
  }
  // Last light along the quay, strongest halfway between the two exposures.
  // The roof mask keeps the glow behind the buildings, including on mobile.
  const skyLight = c.createLinearGradient(0, 0, 0, 425);
  skyLight.addColorStop(0, '#352f7155');
  skyLight.addColorStop(.38, '#8764a340');
  skyLight.addColorStop(.68, '#ff926b8f');
  skyLight.addColorStop(1, '#ffce80eb');
  const west = c.createRadialGradient(1640, 365, 4, 1640, 365, 640);
  west.addColorStop(0, '#fff3bcee');
  west.addColorStop(.2, '#ffb26396');
  west.addColorStop(.65, '#fa806332');
  west.addColorStop(1, '#ff866500');
  const reflection = c.createRadialGradient(1640, shore, 0, 1640, shore, 390);
  reflection.addColorStop(0, '#ffb8548f');
  reflection.addColorStop(1, '#ff885100');

  let darkness, mask, frost;
  return (time, dark) => {
    // Follow the CSS fade, including when a second click reverses it.
    if (darkness !== Number(dark)) darkness = loaded(dusk) ? Number(getComputedStyle(night).opacity) : 0;
    if (!loaded(day)) return darkness;
    mask ??= skyline();
    const twilight = 4*darkness*(1-darkness);
    c.clearRect(0, 0, W, H);
    drawClouds(time, darkness);
    if (twilight) {
      c.globalAlpha = twilight;
      c.fillStyle = skyLight;
      c.fillRect(0,0,W,mask.height);
      c.fillStyle = west;
      c.fillRect(0,0,W,mask.height);
      c.globalAlpha = 1;
    }
    gulls(time, darkness);
    c.globalCompositeOperation = 'destination-out';
    c.drawImage(mask, 0, 0);
    c.globalCompositeOperation = 'source-over';
    if (world.dataset.season === 'winter') {
      frost ??= snowCaps();
      c.globalAlpha = 1 - darkness*.67;
      c.drawImage(frost,0,326);
      c.globalAlpha = 1;
    }
    if (darkness < 1) water(time, day, 1);
    water(time, night, darkness);
    if (twilight) {
      c.globalAlpha = twilight;
      c.fillStyle = reflection;
      c.fillRect(0, shore, W, H-shore);
      c.globalAlpha = 1;
    }
    glints(time, darkness);
    sail(time, darkness);
    return darkness;
  };
}
