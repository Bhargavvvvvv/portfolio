// The scene uses a 200-unit coordinate system independent of the screen resolution.
(() => {
  const view = document.querySelector('.harbour');
  if (!view) return;
  const canvas = view.querySelector('.foreground');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const root = document.documentElement;
  const frame = view.querySelector('.viewport');
  const world = view.querySelector('.world');
  const playback = view.querySelector('.playback');
  const meadow = view.querySelector('.meadow');
  const season = createSeason(world);
  const waterfront = createWaterfront(world);
  if (season.winter) meadow.setAttribute('aria-label', 'Scatter snow');
  if (season.autumn) meadow.setAttribute('aria-label', 'Scatter leaves');
  const expand = view.querySelector('.expand');
  const modal = document.querySelector('#panorama');
  const mount = view.parentElement;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const pointer = { x: -100, y: -100 };
  const flowers = [];
  const petals = [];
  const height = 200;
  const rail = 161;
  let width = 540;
  const hintKey = 'trainHintSeen';
  let hintPending = true;
  let handScale = 1;
  try { hintPending = localStorage.getItem(hintKey) !== '1'; } catch {}
  let trainPaused = hintPending || motion.matches;
  let throttle = trainPaused ? 0 : 1;
  let hovering = false;
  let focused = false;
  let headlight = 0;
  let inView = false;
  let elapsed = 0;
  let trainProgress = null;
  // Retain a fraction of the full track so resizing or rotating stays safe.
  // Never save the automatic stop for the initial tap hint as a user choice.
  const tripKey = 'harbourTrip';
  let choseSpeed = false;
  try {
    const trip = JSON.parse(sessionStorage.getItem(tripKey));
    if (Number.isFinite(trip?.position) && trip.position >= 0 && trip.position < 1) {
      trainProgress = trip.position;
      choseSpeed = typeof trip.paused === 'boolean';
      if (choseSpeed && !motion.matches) {
        trainPaused = trip.paused;
        throttle = trainPaused ? 0 : 1;
      }
    }
  } catch {}
  window.addEventListener('pagehide', () => {
    try {
      sessionStorage.setItem(tripKey, JSON.stringify({
        position: trainProgress, paused: choseSpeed ? trainPaused : undefined
      }));
    } catch {}
  });

  let previous = 0;
  let request = 0;
  let seed = 59;
  function random() {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  function layer(w, h) {
    const sprite = document.createElement('canvas');
    sprite.width = w;
    sprite.height = h;
    return sprite.getContext('2d');
  }
  function ease(t) {
    const u = Math.max(0, Math.min(1, t));
    return u*u*(3-2*u);
  }

  // A single, brief tap on the cab roof.
  const hand = new Path2D('M4 1 H13 V4 Q16 6 15 10 V11 Q15 14 12 13 Q11 15 9 14 V17 C9 20 5.5 20 5.5 17 V10 L4 11 C1 13 -1 10 1.5 8 L4 5 Z');
  function finishHint() {
    if (!hintPending) return;
    hintPending = false;
    try { localStorage.setItem(hintKey, '1'); } catch {}
  }
  function tapHint(cab) {
    const t = elapsed - 1.15;
    if (!hintPending || t < 0) return;
    if (t >= 1.9) return finishHint();
    const press = ease((t-.62)/.24) - ease((t-.95)/.33);
    const lift = (motion.matches ? 4 : 8) * (1-press);
    ctx.save();
    ctx.globalAlpha = ease(t/.3) * (1-ease((t-1.42)/.48));
    ctx.translate(cab-18, rail-26-lift);
    ctx.scale(handScale, handScale);
    ctx.translate(-7,-19);
    ctx.lineWidth = 1.1;
    ctx.lineJoin = ctx.lineCap = 'round';
    ctx.fillStyle = '#fffdf6';
    ctx.strokeStyle = '#273748';
    ctx.fill(hand);
    ctx.stroke(hand);
    ctx.stroke(new Path2D('M4 4 H13 M9 14 V10 M12 13 V10'));
    const ripple = (t-.85)/.34;
    if (ripple >= 0 && ripple < 1) {
      ctx.globalAlpha = 1 - ripple;
      ctx.strokeStyle = '#fffdf1';
      ctx.beginPath();
      ctx.ellipse(7,19,4+10*ripple,2+4*ripple,0,0,Math.PI*2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Ramp up and brake from the current speed, including on a quick second tap.
  function advanceTrain(dt) {
    throttle = Math.max(0, Math.min(1, throttle + dt * (trainPaused ? -1/.68 : 1/.95)));
    const track = width + span;
    let distance = 35 * ease(throttle) * dt;
    // Keep an exiting train within reach when the visitor applies the brakes.
    if (trainPaused) distance = Math.min(distance, Math.max(0, (1-trainProgress)*track-24));
    trainProgress = (trainProgress + distance/track) % 1;
    const light = hovering || focused ? 1 : 0;
    headlight += (light - headlight) * (1 - Math.exp(-dt*15));
  }

  const railcar = world.querySelector('.railcar');
  const field = world.querySelector('.field');
  const cosmos = world.querySelector('.cosmos');
  const route = document.querySelector('#route').textContent.toUpperCase();
  const coachLength = 141, coachHeight = 26;
  const engineLength = 112, engineHeight = 29;
  const span = 2*coachLength + engineLength;

  const glow = layer(128,128);
  const halo = glow.createRadialGradient(64,64,0,64,64,64);
  halo.addColorStop(0, '#fffde2');
  halo.addColorStop(.1, '#ffefadf2');
  halo.addColorStop(.3, '#ffcf7980');
  halo.addColorStop(1, '#ffb45200');
  glow.fillStyle = halo;
  glow.fillRect(0,0,128,128);
  function headlamp(nose, lamps) {
    const brightness = headlight + .64*lamps*(1-headlight);
    if (brightness < .01) return;
    const x = nose - 5.2, y = rail - 25.6;
    ctx.save();
    const radius = 11 + headlight*8;
    ctx.globalAlpha = brightness;
    ctx.drawImage(glow.canvas, x-radius, y-radius, radius*2, radius*2);
    ctx.fillStyle = '#fffde3';
    ctx.beginPath();
    ctx.ellipse(x,y,.62,1.08,0,0,Math.PI*2);
    ctx.fill();
    ctx.restore();
  }

  // Draw the enamel plate from the same words as the large panorama caption.
  function routeBoard(c, night) {
    c.save();
    c.translate(980,672);
    c.fillStyle = '#351812';
    c.fillRect(-355,-34,710,70);
    const paint = c.createLinearGradient(0,-32,0,32);
    paint.addColorStop(0, night ? '#e5b856' : '#ffe390');
    paint.addColorStop(1, night ? '#b88432' : '#f0b52c');
    c.fillStyle = paint;
    c.fillRect(-351,-31,702,62);
    c.fillStyle = '#23190f';
    c.font = 'bold 61px Arial, sans-serif';
    c.textAlign = 'center';
    c.fillText(route,0,22,619);
    for (const x of [-331,331]) {
      c.beginPath();
      c.arc(x,0,5,0,Math.PI*2);
      c.fill();
    }
    c.restore();
  }

  // Work in the original train sheet's coordinates. Both coaches face forward
  // so the light, lettering and bogies stay consistent with the locomotive.
  function carriage(engine, night) {
    const [sx,sy,sw,sh] = engine ? [148,0,1609,418] : [17,437,1927,363];
    const c = engine ? layer(engineLength*7,engineHeight*7) : layer(coachLength*7,coachHeight*7);
    c.scale(c.canvas.width/sw,c.canvas.height/sh);
    c.translate(-sx,-sy);
    c.drawImage(railcar,0,0,1961,802);
    if (season.winter) {
      // A dusting along the top of each car, and lamps on even in daylight.
      c.globalCompositeOperation = 'source-atop';
      c.fillStyle = '#f5f4f1c2';
      c.fillRect(sx,sy,sw,engine ? 29 : 14);
    }
    if (night || season.winter) {
      c.globalCompositeOperation = 'source-atop';
      c.fillStyle = night ? '#04153793' : '#10234d1c';
      c.fillRect(sx,sy,sw,sh);
      if (engine) {
        c.fillStyle = '#edac5c63';
        c.fillRect(1424,96,36,72);
        c.fillRect(1537,96,30,63);
      } else {
        const light = c.createLinearGradient(0,565,0,626);
        light.addColorStop(0,season.winter ? '#fff7cf' : '#fff0bcee');
        light.addColorStop(.68,'#ffc56dde');
        light.addColorStop(1,season.winter ? '#e5751df2' : '#e58c40a6');
        for (let i=0; i<16; i++) {
          const x = 248+i*90.9;
          c.globalAlpha = [.96,.58,.9,.95,.18,.89,.73][i%7] * (night ? 1 : .73);
          c.fillStyle = light;
          c.beginPath();
          c.roundRect(x,565,61,58,8);
          c.fill();
          c.fillStyle = '#492c1eaa';
          for (const y of [578,591,604,616]) c.fillRect(x,y,61,2.4);
        }
        c.globalAlpha = 1;
      }
    }
    return c;
  }
  // Cache both sets of sprites so changing the light never resets the scene.
  let train, blooms, bridge;
  function makeTrain(night) {
    const car = carriage(false, night);
    const coach = car.canvas;
    const signed = layer(coach.width,coach.height);
    signed.drawImage(coach,0,0);
    signed.setTransform(car.getTransform());
    routeBoard(signed, night);
    return { locomotive:carriage(true, night).canvas, coach, signedCoach:signed.canvas };
  }
  function scenery() {
    if (!train && railcar.naturalWidth) {
      train = { day:makeTrain(false), night:makeTrain(true) };
    }
    if (!blooms && cosmos.naturalWidth) {
      const c = layer(cosmos.naturalWidth,cosmos.naturalHeight);
      c.drawImage(cosmos,0,0);
      c.globalCompositeOperation = 'source-atop';
      c.fillStyle = '#0b20599e';
      c.fillRect(0,0,c.canvas.width,c.canvas.height);
      blooms = { day:cosmos, night:c.canvas };
    }
  }
  function railPaint(night) {
    const bridge = ctx.createLinearGradient(0,rail-.45,0,rail+5);
    bridge.addColorStop(0,night ? '#7785a0' : '#dbd6ca');
    bridge.addColorStop(.18,night ? '#191b31' : '#4a423d');
    bridge.addColorStop(.64,night ? '#090d19' : '#191c17');
    bridge.addColorStop(1,night ? '#292b44' : '#766d52');
    return bridge;
  }
  function drawCars({coach, signedCoach, locomotive}, x) {
    ctx.drawImage(coach,x,rail-coachHeight,coachLength,coachHeight);
    ctx.drawImage(signedCoach,x+coachLength,rail-coachHeight,coachLength,coachHeight);
    ctx.drawImage(locomotive,x+2*coachLength,rail-engineHeight,engineLength,engineHeight);
  }
  function drawTrain(darkness) {
    const x = trainProgress * (width + span) - span;
    const left = Math.max(0, x);
    const right = Math.min(width, x + span);
    playback.style.left = (100 * left / width) + '%';
    playback.style.width = (100 * (right - left) / width) + '%';
    if (darkness < 1) {
      ctx.fillStyle = bridge.day;
      ctx.fillRect(0,rail-.45,width,6);
    }
    if (darkness > 0) {
      ctx.globalAlpha = darkness;
      ctx.fillStyle = bridge.night;
      ctx.fillRect(0,rail-.45,width,6);
      ctx.globalAlpha = 1;
    }
    if (!train) return;
    // The carriage windows start to glow once the sky begins to dim.
    const lamps = ease((darkness-.18)/.77);
    ctx.fillStyle = '#14110f99';
    ctx.fillRect(x+3,rail-.9,span-7,2.1);
    if (lamps < 1) drawCars(train.day, x);
    if (lamps > 0) {
      ctx.globalAlpha = lamps;
      drawCars(train.night, x);
      ctx.globalAlpha = 1;
    }
    headlamp(x+span, lamps);
    tapHint(x+span);
  }

  // Vary height, tilt and colour by distance. Stems in the same patch
  // follow a shared gust, with some independent flutter at the tips.
  const greens = [
    ['#21371b','#475821','#71803a','#8e993b','#a3a343','#355324','#d2c671'],
    ['#07152b','#112439','#243652','#364668','#1b2c3b','#162637','#465874']
  ];
  const petalColors = [
    ['#f8eaca','#ebb444','#fff9de','#ffdf94'],
    ['#859ac6','#a88555','#abb5df','#ae9779']
  ];
  const varieties = season.spring ? [0,1,1,2,2,4,5,6,7,8] : [0,3,3,9,10,11,11];
  // The short growth on the bank fills gaps behind the swaying stems.
  // Cache it at canvas resolution since the train and the wind move independently.
  let grass;
  function updateBank() {
    grass = { day:bank(false), night:bank(true) };
  }
  function bank(night) {
    const scale = canvas.height/height;
    const c = layer(canvas.width, Math.ceil(51*scale));
    c.scale(canvas.width/width, scale);
    c.translate(0,-149);
    if (season.winter) {
      season.adjustBank(c, night);
      return c.canvas;
    }
    c.fillStyle = '#36401b';
    c.fillRect(0,163,width,38);
    if (field.naturalWidth) {
      c.drawImage(field,0,119,width,82);
      const edge = c.createLinearGradient(0,159,0,166);
      edge.addColorStop(0,'transparent');
      edge.addColorStop(1,'black');
      c.globalCompositeOperation = 'destination-in';
      c.fillStyle = edge;
      c.fillRect(0,149,width,52);
    }
    c.globalCompositeOperation = 'source-atop';
    season.adjustBank(c, night);
    const shadow = c.createLinearGradient(0,158,0,198);
    shadow.addColorStop(0, night ? '#071536db' : '#16332311');
    shadow.addColorStop(1, night ? '#05102fea' : '#09221577');
    c.fillStyle = shadow;
    c.fillRect(0,149,width,52);
    return c.canvas;
  }
  // Individual seed heads tilt with the stems, silhouetted above the bank.
  const oat = new Path2D();
  for (let i=0; i<9; i++) {
    const side = i%2 ? -1 : 1;
    const y = i*.76;
    oat.moveTo(0,y);
    oat.quadraticCurveTo(side*1.1,y-.6,side*1.48,y-2.8);
    oat.quadraticCurveTo(side*.24,y-1.6,0,y);
  }
  function grow() {
    seed = 74;
    flowers.length = 0;
    // The short blades along the tracks break up the straight edge of the rail.
    const density = season.winter ? .65 : 1;
    // Small clumps of dry grass break through the snow together.
    function tuft(x) {
      if (!season.winter || random() < .24) return x;
      const point = Math.floor(x / 22)*22;
      return point + 11 + 10*Math.sin(point*.487) + random()**2*9;
    }
    for (let i=0; i<width*1.6 && !season.winter; i++) {
      const x = random()*width;
      const top = 159.5 + 2.4*Math.sin(x*.068) + 1.7*Math.cos(x*.17) + random()*7;
      flowers.push({x, top, h:12, size:0, depth:.27, seedHead:random()<.045,
        slope:random()*8-2, phase:random()*Math.PI*2, shade:Math.floor(random()*6), bend:0});
    }
    seed = 74;
    const count = width*1.95*density;
    for (let i=0; i<count; i++) {
      const depth = i/count;
      const x = tuft(random()*(width+12)-6);
      const patch = Math.sin(x*.065)*2.7 + Math.sin(x*.119)*2;
      const bloom = !season.winter && !season.autumn && random() < (season.spring ? .12 : .074) + .012*patch;
      const seedHead = !bloom && random() < (season.autumn ? .24 : .095);
      const size = bloom ? (3.4 + 8.6*depth*depth) * (.7 + random()*.65) : 0;
      const top = season.winter ? 168 + patch + depth*24 - random()*9
        : 162 + patch + depth*28 + random()*11 - random()**3*(seedHead ? 17 : 10);
      const h = season.winter ? (depth>.8 ? 206 : 191)-top : Math.max(181-top, 14+depth*14+random()*11);
      flowers.push({ x, top, h, size, depth, seedHead, slope:(random()-.36)*h*.7,
        phase:random()*Math.PI*2, shade:Math.floor(random()*greens[0].length),
        kind:varieties[Math.floor(random()*varieties.length)],
        angle:(random()-.5)*1.5, bend:0 });
    }
    season.resize(width, canvas.height, cosmos);
    updateBank();
  }
  function drawMeadow(t, dt, darkness) {
    const day = season.colors || greens[0];
    const palette = darkness === 0 ? day : darkness === 1 ? greens[1]
      : day.map((tone,i) => mixInk(tone, greens[1][i], darkness));
    const oats = [mixInk('#dcce88','#647392',darkness), mixInk('#d0a958','#647392',darkness)];
    paintExposure(ctx, grass, darkness, 0,149,width,51);
    let snowbank = season.winter;
    for (const f of flowers) {
      // The nearest tufts grow out of the front drift.
      if (snowbank && f.depth > .8) {
        season.foreground(ctx, darkness);
        snowbank = false;
      }
      const dx = f.x+f.slope - pointer.x;
      const distance = dx*dx + (f.top-pointer.y)**2;
      const force = distance < 1400 ? (1-distance/1400)*Math.sign(dx)*12 : 0;
      f.bend += (force - f.bend) * Math.min(1, dt * (force ? 14 : 5));
      const wind = Math.sin(t*1.6 - f.x*.043)*1.9 + Math.sin(t*2.7+f.phase)*.85;
      const tip = f.slope + (wind + f.bend)*f.h/23;
      const x = f.x + tip;
      const y = f.top + (tip*tip-f.slope*f.slope)/(.5+2*f.h);
      const middle = y+f.h*.5;
      const thickness = f.size || f.seedHead ? .2+f.depth*.21 : .17+f.depth*.51;
      ctx.fillStyle = palette[f.shade];
      ctx.beginPath();
      ctx.moveTo(f.x-thickness, f.top+f.h);
      const neck = f.size || f.seedHead ? thickness*.55 : 0;
      ctx.quadraticCurveTo(f.x+tip*.25-thickness,middle,x-neck,y);
      ctx.lineTo(x+neck,y);
      ctx.quadraticCurveTo(f.x+tip*.25+thickness,middle,f.x+thickness,f.top+f.h);
      ctx.fill();
      if (f.seedHead) {
        ctx.save();
        ctx.fillStyle = oats[f.shade%2];
        ctx.translate(x,y);
        ctx.rotate(Math.atan2(tip*1.7,f.h));
        const scale = .43+f.depth*.73;
        ctx.scale(scale,scale);
        ctx.fill(oat);
        ctx.restore();
      }
      if (!f.size || !blooms) continue;
      const branch = f.x+tip*.38;
      const leaf = (f.phase < Math.PI ? 1 : -1)*f.h*.23;
      ctx.beginPath();
      ctx.moveTo(branch,middle);
      ctx.quadraticCurveTo(branch+.2*leaf,middle-4,branch+leaf,middle-5);
      ctx.quadraticCurveTo(branch+.55*leaf,middle-1,branch,middle);
      ctx.fill();
      ctx.save();
      ctx.translate(x,y);
      ctx.rotate(f.angle+tip/f.h*.44);
      const s = f.size;
      const cell = blooms.day.naturalWidth/4;
      paintExposure(ctx, blooms, darkness, (f.kind%4)*cell+2, Math.floor(f.kind/4)*cell+2,
        cell-4,cell-4, -s/2,-s/2,s,s);
      ctx.restore();
    }
    for (let i = petals.length - 1; i>=0; i--) {
      const p=petals[i];
      p.age += dt;
      if (p.age > 1.7) { petals.splice(i,1); continue; }
      const x = p.x + p.age*p.vx + Math.sin(p.age*8)*3;
      const y = p.y + p.age*(p.age*39 - p.vy);
      if (season.autumn) {
        ctx.save();
        ctx.translate(x,y);
        ctx.rotate(p.age*5+i);
        ctx.scale(2.6,1.95+Math.sin(p.age*9+i));
        season.leaf(ctx,p.color);
        ctx.restore();
      } else {
        ctx.fillStyle = season.petals?.[p.color] || mixInk(petalColors[0][p.color],petalColors[1][p.color],darkness);
        ctx.beginPath();
        if (season.winter) ctx.arc(x,y,.58+i%3*.23,0,Math.PI*2);
        else ctx.ellipse(x,y,1.9,1+.75*Math.sin(p.age*9+i),p.age*5+i,0,Math.PI*2);
        ctx.fill();
      }
    }
  }
  function render(dt = 0) {
    ctx.clearRect(0, 0, width, height);
    const darkness = waterfront(elapsed, root.classList.contains('dark'));
    drawTrain(darkness);
    drawMeadow(elapsed, dt, darkness);
    season.draw(elapsed, darkness);
  }
  function animate(now) {
    if (!previous || now - previous >= 1000/30-2) {
      const dt = previous ? Math.min((now-previous)/1000, .08) : 0;
      previous = now;
      elapsed += dt;
      advanceTrain(dt);
      render(dt);
    }
    request = requestAnimationFrame(animate);
  }
  function syncVisibility() {
    cancelAnimationFrame(request);
    previous = 0;
    if (inView && !document.hidden) request = requestAnimationFrame(animate);
  }
  function resize() {
    if (!world.clientHeight) return;
    width = Math.max(1, Math.round(height * world.clientWidth / world.clientHeight));
    handScale = Math.min(1.4, Math.max(1, 260/world.clientHeight));
    if (trainProgress === null) trainProgress = .72 * width / (width + span);
    if (modal.open) {
      // On phones, open on the engine and route plate together. The visitor
      // can then pan the whole waterfront without following the moving train.
      const nose = trainProgress*(width+span);
      const centre = nose - (engineLength + coachLength*.66)/2;
      frame.scrollLeft = centre*world.clientWidth/width - frame.clientWidth/2;
    }
    const scale = Math.min(5,Math.max(2.4,world.clientHeight * devicePixelRatio / height));
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    ctx.setTransform(canvas.width/width, 0, 0, canvas.height/height, 0, 0);
    bridge = { day:railPaint(false), night:railPaint(true) };
    scenery();
    grow();
    render();
  }
  function coordinates(event) {
    const box = world.getBoundingClientRect();
    pointer.x = (event.clientX-box.left)*width/box.width;
    pointer.y = (event.clientY-box.top)*height/box.height;
  }
  function leave() { pointer.x = pointer.y = -100; }
  function setTrainPaused(paused) {
    trainPaused = paused;
    playback.setAttribute('aria-label', paused ? 'Start train' : 'Pause train');
  }
  // Some touch browsers snap a tap on empty water or track to a nearby button.
  // Accept taps only on the control where the finger actually landed.
  let touchTarget;
  view.addEventListener('pointerdown', event => {
    touchTarget = event.pointerType === 'touch'
      ? document.elementFromPoint(event.clientX, event.clientY)?.closest('button')
      : undefined;
  });
  view.addEventListener('click', event => {
    if (event.detail && touchTarget !== undefined && touchTarget !== event.target.closest('button')) {
      event.stopPropagation();
    }
    touchTarget = undefined;
  }, true);
  playback.addEventListener('pointerenter', event => { hovering = event.pointerType !== 'touch'; });
  playback.addEventListener('pointerleave', () => { hovering = false; });
  playback.addEventListener('focus', () => { focused = playback.matches(':focus-visible'); });
  playback.addEventListener('blur', () => { focused = false; });
  playback.addEventListener('click', () => {
    finishHint();
    choseSpeed = true;
    setTrainPaused(!trainPaused);
  });
  meadow.addEventListener('pointermove', coordinates);
  meadow.addEventListener('pointerleave', leave);
  meadow.addEventListener('pointercancel', leave);
  meadow.addEventListener('click', event => {
    if (event.detail === 0) {
      pointer.x = width / 2;
      pointer.y = 181;
    } else coordinates(event);
    for (let i=0; i<15 && petals.length<100; i++) {
      petals.push({x:pointer.x, y:pointer.y, color:i%4, vx:random()*64-32, vy:random()*38+32, age:0});
    }
    leave();
  });
  expand.addEventListener('click', () => {
    if (modal.open) return modal.close();
    mount.style.height = view.getBoundingClientRect().height + 'px';
    modal.prepend(view);
    modal.showModal();
    resize();
    expand.setAttribute('aria-label','Close landscape');
    expand.title = 'Close landscape';
    expand.focus();
  });
  modal.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      frame.scrollBy({left: frame.clientWidth * (event.key === 'ArrowLeft' ? -.5 : .5)});
    }
  });
  modal.addEventListener('click', e => { if (e.target === modal) modal.close(); });
  modal.addEventListener('close', () => {
    mount.append(view);
    mount.style.height = '';
    resize();
    expand.setAttribute('aria-label','Enlarge landscape');
    expand.title = 'Enlarge landscape';
    expand.focus({preventScroll:true});
  });
  document.addEventListener('visibilitychange', syncVisibility);
  motion.addEventListener('change', () => setTrainPaused(motion.matches));
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    syncVisibility();
  }).observe(view);
  new ResizeObserver(resize).observe(world);
  if (!field.complete) field.addEventListener('load', updateBank, { once:true });
  for (const image of [railcar,cosmos]) {
    if (!image.complete) image.addEventListener('load', () => {
      scenery();
      if (image === cosmos && season.spring) season.resize(width, canvas.height, cosmos);
    }, { once:true });
  }
  playback.hidden = meadow.hidden = expand.hidden = false;
  setTrainPaused(trainPaused);
  resize();
})();
