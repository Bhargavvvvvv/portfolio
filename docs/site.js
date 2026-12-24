// Apply the saved time of day before the first paint.
const html = document.documentElement;
try { html.classList.toggle('dark', localStorage.getItem('theme') === 'dark'); } catch {}

if (document.referrer.startsWith(location.origin + '/')) html.classList.add('entering');

// Accept old preview links without adding their settings to shared URLs or Back.
const previewOptions = new URLSearchParams(location.search);
function cleanAddress() {
  const url = new URL(location.href);
  url.pathname = url.pathname.replace(/\/index\.html$/, '/');
  for (const key of ['season', 'signature']) {
    if (url.searchParams.has(key)) url.searchParams.delete(key);
  }
  if (url.href !== location.href) history.replaceState(history.state, '', url);
}
cleanAddress();

// Old preview jumps should still land at the right spot. Project and role
// anchors are shareable, so leave those in the address bar.
window.addEventListener('load', () => {
  if (location.hash !== '#now' && location.hash !== '#top') return;
  const target = document.getElementById(location.hash.slice(1));
  if (!target) return;
  target.scrollIntoView();
  history.replaceState(history.state, '', location.pathname + location.search);
});

// Each frame folds the ribs around the same pin. Keep the original SVG
// between gestures and in browsers that only read the initial tab icon.
function animateFan(icon) {
  if (!icon) return;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const open = { href: icon.href, type: icon.type };
  const frames = [open];
  // Frame number and hold time in ms. Ease into the fold and linger as it opens.
  const steps = [
    [1,130], [2,100], [3,80], [4,80], [5,90], [6,110], [7,180],
    [6,110], [5,90], [4,80], [3,90], [2,120], [1,150], [0,11000]
  ];
  let timer, ready = false;
  function step(index = 0) {
    const [frame, hold] = steps[index];
    Object.assign(icon, frames[frame]);
    timer = setTimeout(() => step((index+1) % steps.length), hold);
  }
  function stop() {
    clearTimeout(timer);
    if (icon.href !== open.href) Object.assign(icon, open);
  }
  function sync() {
    stop();
    if (document.hidden || motion.matches) return;
    if (ready) {
      timer = setTimeout(step, 2400);
    } else if (frames.length === 1) {
      // Only start once the whole sequence is available, even on a slow connection.
      const loading = [];
      for (let i=1; i<=7; i++) {
        const image = new Image();
        image.src = new URL('fan/fold-' + i + '.png', open.href).href;
        frames.push({ href:image.src, type:'image/png' });
        loading.push(image.decode());
      }
      Promise.all(loading).then(() => { ready = true; sync(); }).catch(stop);
    }
  }
  motion.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('pagehide', stop);
  window.addEventListener('pageshow', sync);
}

// Reveal the actual tapered outlines, one pen movement at a time. Separate
// masks keep a stroke from leaking through wherever two lines intersect.
function animateSignature(link) {
  const original = link?.querySelector('svg');
  const source = original?.querySelector('use')?.getAttribute('href');
  if (!source || !window.IntersectionObserver || !original.animate) return;
  // An explicit preview can show the pen strokes without changing device preferences.
  const preview = previewOptions.get('signature') === 'play';
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const drawing = original.cloneNode(false);
  drawing.setAttribute('viewBox', '8 2 266 161');
  function svg(tag, attributes) {
    const node = document.createElementNS(original.namespaceURI, tag);
    for (const [name,value] of Object.entries(attributes)) node.setAttribute(name,value);
    return node;
  }

  // Time the turns of the two loops, lift for the cross, then run directly
  // from the downstroke into the long upward flick.
  const strokes = [
    ['loop', 'M46 76C23 84 24 78 32 68C46 51 98 25 125 27C155 28 123 61 71 74C135 60 113 95 56 105C20 110 3 91 28 74',
      90, 720, [0,.08,.23,.33,.39,.52,.62,.65,.76,.83,.94,1]],
    ['cross', 'M46 59C56 60 78 108 110 116',
      900, 165, [0,.16,.58,1]],
    ['stem', 'M20 85C25 56 65 12 89 10C107 9 107 26 95 54C81 88 51 124 26 152',
      1150, 495, [0,.12,.3,.39,.46,.61,.85,1]],
    ['sweep', 'M26 152C73 104 154 62 218 45Q252 35 261 23',
      1645, 385, [0,.1,.38,.69,.9,1]]
  ].map(([name,d,delay,duration,progress]) => {
    const mask = svg('mask', { id: 'trace-' + name });
    const nib = svg('path', { d, fill: 'none', stroke: 'white', 'stroke-width': 12,
      'stroke-linecap': 'round', 'stroke-linejoin': 'round', pathLength: 1, 'stroke-dasharray': '1 2' });
    mask.append(nib);
    drawing.append(mask, svg('use', {
      href: source.replace('#signature', '#ink-' + name), mask: 'url(#trace-' + name + ')'
    }));
    return () => nib.animate({ strokeDashoffset: progress.map(p => 1.04 * (1-p)) },
      { delay, duration, fill: 'both' });
  });

  function reset() {
    for (const animation of drawing.getAnimations({subtree:true})) animation.cancel();
    if (drawing.isConnected) drawing.replaceWith(original);
  }
  let armed = true;
  const observer = new IntersectionObserver(([entry]) => {
    if (motion.matches && !preview) return;
    if (!entry.isIntersecting) {
      reset();
      armed = true;
      link.classList.add('waiting');
    } else if (armed && entry.intersectionRatio >= .6) {
      armed = false;
      link.classList.remove('waiting');
      original.replaceWith(drawing);
      const animations = strokes.map(start => start());
      animations.at(-1).onfinish = reset;
    }
  }, { threshold: [0, .6] });
  function syncMotion() {
    observer.disconnect();
    reset();
    armed = true;
    const enabled = preview || !motion.matches;
    link.classList.toggle('waiting', enabled);
    if (enabled) observer.observe(link);
  }
  motion.addEventListener('change', syncMotion);
  syncMotion();
}

document.addEventListener('DOMContentLoaded', () => {
  animateFan(document.querySelector('link[rel="icon"]'));
  const signature = document.querySelector('footer .signature');
  animateSignature(signature);
  signature?.addEventListener('click', event => {
    if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (location.hash) history.replaceState(history.state, '', location.pathname + location.search);
    document.querySelector('.home-link')?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  });

  const theme = document.querySelector('#theme');
  if (theme) {
    const reflect = () => {
      const night = html.classList.contains('dark');
      theme.setAttribute('aria-pressed', String(night));
      theme.title = night ? 'Switch to day' : 'Switch to night';
    };
    reflect();
    // A cached document can return after the theme was switched on another page.
    window.addEventListener('pageshow', event => {
      if (!event.persisted) return;
      try { html.classList.toggle('dark', localStorage.getItem('theme') === 'dark'); } catch {}
      reflect();
    });
    theme.hidden = false;
    theme.addEventListener('click', () => {
      const night = html.classList.toggle('dark');
      reflect();
      try { localStorage.setItem('theme', night ? 'dark' : 'light'); } catch {}
    });
  }

  const bio = document.querySelector('#bio-switch');
  if (bio) {
    const choices = [...bio.querySelectorAll('button[data-length]')];
    if (choices.length === 2 && choices.every(b => document.getElementById(b.dataset.length))) {
      bio.hidden = false;
      for (const button of choices) {
        button.addEventListener('click', () => {
          for (const choice of choices) {
            const active = choice === button;
            document.getElementById(choice.dataset.length).hidden = !active;
            choice.hidden = active;
            if (!active) choice.focus({ preventScroll: true });
          }
          if (bio.getBoundingClientRect().top < 0) document.querySelector('.profile').scrollIntoView();
        });
      }
    }
  }

  // Follow links from the bio straight to the relevant role.
  if (document.body.classList.contains('journey')) {
    function showRole() {
      const role = document.getElementById(location.hash.slice(1))?.querySelector(':scope > details');
      if (role) role.open = true;
    }
    showRole();
    window.addEventListener('hashchange', showRole);
  }

  const clock = document.querySelector('#local-time');
  if (clock) {
    const formatter = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/Stockholm', hour: '2-digit', minute: '2-digit'
    });
    function updateClock() { clock.textContent = formatter.format(new Date()); }
    updateClock();
    setInterval(updateClock, 30000);
  }
});
