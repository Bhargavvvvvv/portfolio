import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readdir, readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { chromium } from 'playwright-core';

execFileSync(process.execPath, ['scripts/asset-versions.mjs', '--check'], { stdio: 'inherit' });

const sections = ['builds', 'writings', 'journey', 'privacy'];
const paper = 'writings/cryptocurrency-price-analysis/';
const routes = ['', ...sections.map(name => name + '/'), paper];
const titles = { '': 'about', [paper]: 'cryptocurrency price analysis' };
const projects = {
  syncognito: { url: 'https://trysyncognito.pages.dev/', gestures: ['listen'] },
  'pre-ai': { url: 'https://humansdidthis.pages.dev/', gestures: ['spark'] },
  dopamigo: { url: 'https://github.com/Bhargavvvvvv/Dopamigo', gestures: ['blink'] },
  paperpal: { url: 'https://github.com/Bhargavvvvvv/PaperPal', gestures: ['turn-sheet'] },
  'support-pack': { url: 'https://github.com/Bhargavvvvvv/support-pack', gestures: ['open-folder', 'peek'] }
};
const fileForPath = path => !path || path.endsWith('/') ? path + 'index.html' : path;
const inventory = [
  ...routes.map(fileForPath), ...sections.map(name => name + '.html'), 'redirect.js', '.nojekyll', 'CNAME', 'site.js', 'style.css',
  ...Array.from({ length: 7 }, (_,i) => 'assets/fan/fold-' + (i+1) + '.png'),
  'builds/demos.css', 'builds/demos.js', 'assets/builds/tracks.svg',
  'assets/builds/pre-ai.webp', 'assets/builds/pre-ai-narrow.webp', 'assets/builds/trophies.svg',
  'assets/builds/answer.webp', 'assets/builds/answer-narrow.webp', 'assets/builds/companion.webp',
  'harbour.js', 'waterfront.js', 'seasons.js', 'assets/summer.webp', 'assets/dusk.webp',
  'assets/vapor.webp', 'assets/express.webp', 'assets/meadow.webp', 'assets/cosmos.webp', 'assets/vessels.webp', 'assets/sprites.svg',
  'assets/type/geist.woff2', 'assets/type/pixel.woff2', 'assets/type/LICENSE.txt', 'assets/type/geist.txt',
  'assets/type/spectral-medium.woff2', 'assets/type/spectral-license.txt',
  'journey.css', 'assets/landmarks.svg', 'assets/activity.svg', 'assets/footer-icons.svg', 'assets/dopamigo.png', 'assets/syncognito.svg', 'assets/favicon.png', 'assets/locomotive.svg', 'assets/golden-fan.svg', 'assets/portrait-placeholder.svg', 'assets/Resume_Bhargav.pdf'
];
const files = await readdir('docs', { recursive: true, withFileTypes: true });
assert.deepEqual(files.filter(f => !f.isDirectory()).map(f =>
  ((f.parentPath ?? f.path) + '/' + f.name).replace(/^docs\//, '')
).sort(), [...inventory].sort(), 'unexpected Pages artifact contents');

const mime = { webp: 'image/webp', woff2: 'font/woff2', html: 'text/html', css: 'text/css', js: 'text/javascript', svg: 'image/svg+xml', png: 'image/png', pdf: 'application/pdf' };
const server = createServer(async (req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname;
  const name = fileForPath(path.replace(/^\/portfolio\//, ''));
  if (!path.startsWith('/portfolio/') || !inventory.includes(name)) {
    res.writeHead(404).end();
    return;
  }
  res.setHeader('Content-Type', mime[name.split('.').pop()] || 'text/plain');
  res.end(await readFile('docs/' + name));
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const base = 'http://127.0.0.1:' + server.address().port + '/portfolio/';
const external = new Set();
const fragments = [];
const verifiedImages = new Set();
async function checkSkyline(page) {
  const [day, night] = await page.evaluate(() => {
    const strip = document.createElement('canvas');
    strip.width = 100;
    strip.height = 1;
    const c = strip.getContext('2d', { willReadFrequently: true });
    return ['.day', '.night'].map(selector => {
      const layer = document.querySelector(selector);
      // Measure the spires against the clear sky at two heights, before
      // clouds and gulls are composited. Equal frame bounds alone miss drift.
      const centres = [[608,210], [1440,234], [608,310], [1440,310]].map(([x,y]) => {
        c.clearRect(0,0,100,1);
        c.drawImage(layer, x,y,100,1, 0,0,100,1);
        const row = c.getImageData(0,0,100,1).data;
        const tower = [];
        for (let i=0; i<row.length; i+=4) {
          if (Math.abs(row[i]-row[0]) + Math.abs(row[i+2]-row[2]) > 52) tower.push(i/4);
        }
        return (tower[0]+tower.at(-1))/2;
      });
      return { centres, bounds: layer.getBoundingClientRect().toJSON() };
    });
  });
  assert.deepEqual(day.bounds, night.bounds, 'the two themes use different crops');
  assert(day.centres.every((x,i) => Math.abs(x-night.centres[i]) < 2), 'the spires shift between themes');
}
async function checkGrassMotion(page) {
  const grass = await page.locator('.foreground').evaluate(canvas =>
    canvas.getContext('2d').getImageData(0, canvas.height * .95, canvas.width, 1).data.join());
  await page.waitForFunction(before => {
    const canvas = document.querySelector('.foreground');
    return canvas.getContext('2d').getImageData(0, canvas.height * .95, canvas.width, 1).data.join() !== before;
  }, grass, { timeout: 3000 });
}
async function checkFan(browser) {
  const page = await browser.newPage({ reducedMotion: 'no-preference' });
  const open = base + 'assets/golden-fan.svg';
  try {
    await page.clock.install({ time: new Date(2026, 0, 1) });
    await page.clock.pauseAt(new Date(2026, 0, 1, 0, 0, 1));
    await page.goto(base + paper, { waitUntil: 'networkidle' });
    const icon = page.locator('link[rel=icon]');
    await icon.evaluate(link => {
      window.fanFrames = [];
      new MutationObserver(() => window.fanFrames.push(link.href))
        .observe(link, { attributes:true, attributeFilter:['href'] });
    });
    await page.clock.runFor(4500);
    const folds = Array.from({ length: 7 }, (_,i) => base + 'assets/fan/fold-' + (i+1) + '.png');
    assert.deepEqual(await page.evaluate(() => window.fanFrames),
      [...folds, ...folds.slice(0,-1).reverse(), open]);
    // The animation only starts after all seven frames have decoded.
    for (const url of folds) verifiedImages.add(url);
    // A long open hold separates gestures. Switching motion off mid-fold
    // must restore the static icon and cancel the remaining frames.
    await page.clock.runFor(9500);
    assert.equal(await icon.evaluate(el => el.href), open);
    await page.clock.runFor(1400);
    assert.notEqual(await icon.evaluate(el => el.href), open);
    await page.emulateMedia({ reducedMotion:'reduce' });
    // The browser delivers the media query change outside the virtual clock.
    await page.locator('link[rel=icon][type="image/svg+xml"]').waitFor({ state:'attached', timeout:2000 });
    assert.equal(await icon.evaluate(el => el.href), open);
    const count = await page.evaluate(() => window.fanFrames.length);
    await page.clock.runFor(15000);
    assert.equal(await page.evaluate(() => window.fanFrames.length), count);
  } finally {
    await page.close();
  }
}
async function checkTrainHint(browser) {
  const page = await browser.newPage({ reducedMotion: 'no-preference' });
  try {
    await page.clock.install({ time: new Date(2026, 0, 1) });
    await page.clock.pauseAt(new Date(2026, 0, 1, 0, 0, 1));
    await page.goto(base);
    const train = page.locator('.playback');
    const handVisible = () => page.locator('.foreground').evaluate(canvas =>
      canvas.getContext('2d').getImageData(0, canvas.height * .5, canvas.width, canvas.height * .15).data.some(value => value));
    assert.equal(await train.getAttribute('aria-label'), 'Start train');
    assert.equal(await handVisible(), false);
    await page.clock.runFor(1700);
    assert(await handVisible(), 'expected the first-visit tap gesture');
    await page.clock.runFor(1800);
    assert.equal(await handVisible(), false);
    await page.reload();
    await page.clock.runFor(1700);
    assert.equal(await handVisible(), false, 'the tap gesture repeated');
    assert.equal(await train.getAttribute('aria-label'), 'Pause train');
  } finally {
    await page.close();
  }
}
async function checkSeasonalTrip(browser) {
  const page = await browser.newPage({ viewport: { width: 1100, height: 800 }, reducedMotion: 'no-preference' });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  try {
    // One hour ahead of UTC. March starts in Stockholm before it does in London.
    await page.clock.setFixedTime(new Date('2026-02-28T23:30:00Z'));
    const scene = page.locator('.world');
    const train = page.locator('.playback');
    for (const season of ['spring','summer','autumn','winter']) {
      await page.goto(season === 'spring' ? base : base + '?season=' + season);
      assert.equal(await scene.getAttribute('data-season'), season);
      assert.equal(page.url(), base);
      await checkSkyline(page);
      await checkGrassMotion(page);
      if (season !== 'summer') {
        const weather = page.locator('.weather');
        const capture = () => weather.evaluate(el => el.toDataURL());
        const first = await capture();
        await page.waitForTimeout(140);
        assert(first !== await capture(), 'weather should move in ' + season);
      }
    }
    const position = () => train.evaluate(el => [el.style.left, el.style.width]);
    if (await train.getAttribute('aria-label') === 'Start train') await train.press('Enter');
    const parked = await position();
    await page.waitForFunction(([x,w]) => {
      const style = document.querySelector('.playback').style;
      return style.left !== x || style.width !== w;
    }, parked);
    await train.press('Space');
    await page.waitForTimeout(950);
    const stopped = await position();
    await page.locator('nav').getByText('Builds').click();
    await page.waitForURL(base + 'builds/');
    await page.locator('nav').getByText('About').click();
    await page.waitForURL(base);
    assert.equal(await train.getAttribute('aria-label'), 'Start train');
    assert.deepEqual(await position(), stopped);
    assert.equal(await scene.getAttribute('data-season'), 'spring', 'preview leaked into normal visits');
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
}
async function checkSignature(page, reducedMotion) {
  const mark = page.locator('footer .signature');
  const paper = mark.locator('svg');
  const masks = mark.locator('mask');
  const scrollToFooter = () => page.evaluate(() => scrollTo(0, document.body.scrollHeight));
  await scrollToFooter();
  if (reducedMotion === 'reduce') {
    assert.equal(await masks.count(), 0);
  } else {
    await masks.first().waitFor({ state: 'attached', timeout: 3000 });
    assert.equal(await masks.count(), 4);
    // Leaving halfway through resets the nib for a fresh signature.
    await page.evaluate(() => scrollTo(0, 0));
    await page.locator('.signature.waiting').waitFor({ timeout: 3000 });
    await scrollToFooter();
    await masks.first().waitFor({ state: 'attached', timeout: 3000 });
    await masks.first().waitFor({ state: 'detached', timeout: 3500 });
  }
  assert.equal(await paper.evaluate(svg => getComputedStyle(svg).opacity), '1');
  assert.match(await paper.locator('use').getAttribute('href'), /#signature$/);
  const length = await page.evaluate(() => history.length);
  await mark.click();
  assert.equal(page.url(), base);
  assert.equal(await page.evaluate(() => scrollY), 0);
  assert.equal(await page.evaluate(() => history.length), length);
}
async function checkPortrait(character, reducedMotion) {
  const blink = await character.evaluate(svg => {
    const animation = svg.getAnimations({ subtree:true }).find(a => a.animationName === 'portrait-blink');
    if (!animation) return null;
    const sprite = svg.querySelector('use');
    const before = animation.currentTime;
    const poses = [0, 4620, 4670, 4750, 4800].map(time => {
      animation.currentTime = time;
      const style = getComputedStyle(sprite);
      return ['open', 'half', 'closed'].filter(pose => style.getPropertyValue('--eyes-' + pose).trim() === '1');
    });
    animation.currentTime = before;
    return poses;
  });
  assert.deepEqual(blink, reducedMotion === 'reduce' ? null :
    [['open'], ['half'], ['closed'], ['half'], ['open']]);
}
async function checkPulls(page) {
  const list = page.locator('.pull-list');
  const urls = await list.locator('a').evaluateAll(rows => rows.map(a => a.href));
  assert.equal(new Set(urls).size, urls.length);
  const stars = await list.locator('.repo-stars').evaluateAll(nodes =>
    nodes.map(el => [el.textContent.trim(), el.getAttribute('aria-label')]));
  assert.equal(stars.length, urls.length);
  const repos = new Map();
  for (const [i, [text, label]] of stars.entries()) {
    const repo = new URL(urls[i]).pathname.split('/').slice(1, 3).join('/');
    assert.match(text, /^★ [\d,]+$/);
    const count = text.slice(2);
    assert.equal(label, count + ' GitHub ' + (count === '1' ? 'star' : 'stars') + ' for ' + repo);
    if (repos.has(repo)) assert.equal(repos.get(repo), count);
    repos.set(repo, count);
  }
  const dates = await list.locator('time').evaluateAll(times => times.map(t => Date.parse(t.dateTime)));
  assert.equal(dates.length, urls.length);
  assert(dates.every((d,i) => Number.isFinite(d) && (!i || d <= dates[i-1])));
  assert(await list.evaluate(el => el.scrollHeight > el.clientHeight && el.scrollWidth <= el.clientWidth));
  assert(urls.every(url => !/^https:\/\/github\.com\/Bhargavvvvvv\//i.test(url)));
  assert.equal(await page.locator('.pulls .meta').innerText(), urls.length + ' merged PRs');
  assert.equal(await list.locator('a:visible').count(), urls.length);
}
async function checkProjectIcons(page, reducedMotion) {
  const experience = page.locator('.experience');
  assert.deepEqual(await experience.locator('li a').evaluateAll(links => links.map(a => a.hash)),
    ['#siwi', '#society', '#infosys', '#merkle']);
  const jobs = await experience.boundingBox();
  const samples = await page.locator('.highlights').boundingBox();
  assert(jobs.y + jobs.height < samples.y, 'experience should appear before the project previews');
  assert(await page.locator('.profile h1').evaluate(el =>
    getComputedStyle(el).fontFamily.startsWith('Pixel') && document.fonts.check('40px Pixel')));
  const allBuilds = page.getByRole('link', { name: 'All builds', exact: true });
  assert.equal(await allBuilds.getAttribute('href'), './builds/');
  assert.deepEqual(await page.locator('.highlights a').evaluateAll(links => links.map(a => a.href)),
    [projects.syncognito.url, projects['pre-ai'].url, projects.dopamigo.url]);
  assert(await page.locator('.sample').evaluateAll(previews => previews.length === 3 &&
    previews.every(el => el.clientHeight > 0 && el.scrollHeight <= el.clientHeight + 1)));
  const rows = page.locator('.work a');
  assert.equal(await rows.count(), Object.keys(projects).length);
  for (const [i, id] of Object.keys(projects).entries()) {
    const row = rows.nth(i);
    assert.equal(await row.getAttribute('href'), projects[id].url);
    const icon = row.locator('.project-name svg').first();
    assert(await icon.evaluate(svg => svg.querySelector('use').getBBox().width > 0),
      id + ' is missing its project icon');
    await row.hover();
    const names = await icon.evaluate(svg =>
      svg.getAnimations({subtree:true}).map(a => a.animationName).sort());
    assert.deepEqual(names, reducedMotion === 'reduce' ? [] : projects[id].gestures);
  }
}
async function checkDemos(page, reducedMotion) {
  const demos = page.locator('.demo');
  const pictures = await page.locator('.demo picture img').evaluateAll(images =>
    Promise.all(images.map(async img => {
      await img.decode();
      return img.currentSrc;
    })));
  const suffix = page.viewportSize().width === 390 ? '-narrow.webp' : '.webp';
  assert.deepEqual(pictures, ['pre-ai', 'answer'].map(name => base + 'assets/builds/' + name + suffix));
  for (const url of pictures) verifiedImages.add(url);
  assert.deepEqual(await page.locator('.build:has(.demo)').evaluateAll(els => els.map(el => el.id)), Object.keys(projects));
  for (const [id, project] of Object.entries(projects)) {
    assert.equal(await page.locator('#' + id + ' h2 a').getAttribute('href'), project.url);
  }
  assert(await page.locator('#pre-ai h2 svg use').first().evaluate(use => use.getBBox().width > 0));
  assert(await page.locator('.museum').evaluate(frame => {
    const img = frame.querySelector('img');
    const box = frame.getBoundingClientRect();
    const image = img.getBoundingClientRect();
    return img.naturalWidth > 0 && ['left', 'top', 'right', 'bottom'].every(edge => Math.abs(box[edge] - image[edge]) < 1);
  }), 'the museum entrance must fit the frame without clipping');
  for (const demo of await demos.all()) {
    const stage = demo.locator('.stage');
    const button = demo.getByRole('button');
    const label = await button.innerText();
    await stage.scrollIntoViewIfNeeded();
    const box = await stage.boundingBox();
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    assert.notEqual(await button.innerText(), label);
    assert(await stage.locator('.after').first().isVisible());
    if (reducedMotion === 'reduce') {
      assert.equal(await stage.evaluate(el => el.getAnimations({ subtree: true }).length), 0);
    }
    await stage.evaluate(el => Promise.all(el.getAnimations({ subtree: true }).map(animation => animation.finished)));
    if (await stage.locator('.awards').count()) {
      const awards = await stage.locator('.awards').boundingBox();
      assert(Math.abs(awards.width - box.width) < 1 && Math.abs(awards.height - box.height) < 1,
        'the entrance and Hall of Fame must share one frame');
      const trophies = await stage.locator('svg').evaluateAll(icons => icons.map(icon => icon.getBBox().height));
      assert.equal(trophies.length, 3);
      assert(trophies.every(height => height > 0), 'a Hall of Fame trophy did not render');
    }
    if (await stage.locator('.lane').count()) {
      const offsets = await stage.locator('.lane').evaluateAll(lanes => lanes.map(lane => {
        const { x, width } = lane.getBoundingClientRect();
        const wave = lane.querySelector('svg').getBoundingClientRect();
        return (wave.x - x) / width * 13.5;
      }));
      for (const [i, expected] of [0, 1.375, 3, 4.5].entries()) assert(Math.abs(offsets[i] - expected) < .002);
    }
    assert(await stage.evaluate(el => el.scrollHeight <= el.clientHeight + 1));
    await button.press('Space');
    assert.equal(await button.innerText(), label);
  }
}
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROME_BIN || '/usr/bin/google-chrome' });
  const page = await browser.newPage();
  const errors = [];
  const cancelledImages = new Set();
  page.on('pageerror', error => errors.push(error.message));
  page.on('requestfailed', req => {
    const reason = req.failure()?.errorText;
    // Chrome can cancel a desktop fallback when it selects a narrow source,
    // or a tab icon during navigation. Require proof the exact asset decoded.
    if (reason === 'net::ERR_ABORTED' && /\.(?:webp|png)$/.test(req.url())) {
      cancelledImages.add(req.url());
    } else {
      errors.push(req.url() + ': ' + reason);
    }
  });
  page.on('response', res => { if (res.status() >= 400) errors.push(res.url() + ': ' + res.status()); });
  page.on('request', req => { if (!req.url().startsWith(base)) errors.push('unexpected request: ' + req.url()); });
  await page.addInitScript(() => {
    window.policyViolations = [];
    document.addEventListener('securitypolicyviolation', e => window.policyViolations.push(e.effectiveDirective));
  });
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    const reducedMotion = width === 390 ? 'reduce' : 'no-preference';
    await page.emulateMedia({ reducedMotion });
    for (const route of routes) {
      const response = await page.goto(base + route);
      assert.equal(response.status(), 200);
      assert.equal(await page.title(), (titles[route] ?? route.slice(0, -1)) + ' · bhargav joshi');
      assert(await page.locator('main#content').isVisible());
      assert(await page.locator('.signature svg').isVisible());
      const character = page.locator('.home-link svg');
      const portrait = new URL(await character.locator('use').getAttribute('href'), page.url());
      assert.equal(portrait.pathname + portrait.hash, '/portfolio/assets/sprites.svg#bhargav');
      assert(await character.evaluate(svg => svg.getBBox().width > 0), 'the header character did not render');
      if (route === '') await checkPortrait(character, reducedMotion);
      // Full Chrome loads tab icons separately from document images.
      const icon = page.locator('link[rel=icon]');
      assert.equal(await icon.evaluate(link => link.href), base + 'assets/golden-fan.svg');
      await icon.evaluate(async link => {
        const image = new Image();
        image.src = link.href;
        await image.decode();
      });
      assert(await page.locator('#local-time').innerText());
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      assert(await page.evaluate(() => [...document.images].every(img => img.complete && img.naturalWidth)));
      if (route === '') {
        assert(await page.locator('.notebook .now p').isVisible());
        assert(await page.getByRole('img', { name: 'GitHub contribution calendar' }).isVisible());
        assert.match(await page.locator('.calendar-period').innerText(), /\d{4} – \d{2} \w{3} \d{4}/);
        assert.equal(await page.locator('#activity, .activity time, .recent').count(), 0);
        await checkSkyline(page);
        // Check before the first click, including when the train starts parked.
        await checkGrassMotion(page);
        assert.equal(await page.locator('.playback').getAttribute('aria-label'),
          reducedMotion === 'reduce' ? 'Start train' : 'Pause train');
      }
      const toggle = page.locator('#theme');
      const before = await toggle.getAttribute('aria-pressed');
      await toggle.click();
      assert.notEqual(await toggle.getAttribute('aria-pressed'), before);
      if (route === '') {
        // A theme change passes through twilight without starting or stopping the train.
        await page.waitForFunction(() => {
          const light = Number(getComputedStyle(document.querySelector('.night')).opacity);
          return light > .1 && light < .9;
        }, undefined, { timeout: 2500 });
        const playback = page.getByRole('button', { name: /^(Start|Pause) train$/ });
        assert.equal(await playback.getAttribute('aria-label'),
          reducedMotion === 'reduce' ? 'Start train' : 'Pause train');
        const world = page.locator('.world');
        const foreground = world.locator('.foreground');
        assert(await foreground.isVisible());
        const area = await world.boundingBox();
        assert.equal(await playback.locator('svg').count(), 0);
        const trainAction = () => playback.getAttribute('aria-label');
        if (await trainAction() === 'Start train') await playback.press('Space');
        const train = await playback.boundingBox();
        await page.mouse.click(train.x + train.width/2, train.y + train.height/2);
        assert.equal(await trainAction(), 'Start train');
        // Braking takes a fraction of a second. Wait until both ends settle.
        await page.waitForFunction(() => {
          const button = document.querySelector('.playback');
          const previous = window.trainBounds;
          const { left, right } = button.getBoundingClientRect();
          if (!previous || previous.left !== left || previous.right !== right) {
            window.trainBounds = { left, right, changed: performance.now() };
            return false;
          }
          return performance.now() - previous.changed > 200;
        }, undefined, { timeout: 3500 });
        await page.waitForFunction(target =>
          getComputedStyle(document.querySelector('.night')).opacity === target,
          before === 'true' ? '0' : '1', { timeout: 3000 });
        // Compare the opaque silhouette along the carriage roofs, ignoring water glints.
        const roof = () => foreground.evaluate(canvas => {
          const row = canvas.getContext('2d').getImageData(0, canvas.height * .71, canvas.width, 1).data;
          return row.filter((_, i) => i % 4 === 3).map(alpha => Number(alpha === 255)).join('');
        });
        const stopped = await roof();
        await checkGrassMotion(page);
        assert.equal(await roof(), stopped, 'the train moved while paused');
        for (const [x,y] of [[.5,.16], [.55,.65], [.89,.78], [.5,.95]]) {
          await page.mouse.click(area.x + area.width*x, area.y + area.height*y);
          assert.equal(await trainAction(), 'Start train', 'a click outside the train restarted it');
        }
        // Clouds, boats and water should keep moving with the train parked.
        await page.waitForFunction(() => {
          const canvas = document.querySelector('.waterfront');
          const ctx = canvas.getContext('2d');
          const rows = [110, 341, 386].map(y =>
            ctx.getImageData(0, y, canvas.width, 1).data.join());
          const previous = window.lastWaterfront;
          window.lastWaterfront = rows;
          return previous && rows.every((row, i) => row !== previous[i]);
        }, undefined, { timeout: 5000 });
        await playback.press('Space');
        assert.equal(await trainAction(), 'Pause train');
        await page.locator('.expand').click();
        assert(await page.locator('dialog[open] .world').isVisible());
        const routePlate = page.locator('dialog[open] #route');
        assert(await routePlate.isVisible());
        assert.equal(await routePlate.textContent(), 'India → Sweden');
        assert.equal(await playback.getAttribute('aria-describedby'), 'route');
        await checkSkyline(page);
        if (width === 390) {
          const viewport = page.locator('.viewport');
          await page.keyboard.press('ArrowRight');
          assert(await viewport.evaluate(v => v.scrollLeft > (v.scrollWidth - v.clientWidth) / 2));
        }
        await page.keyboard.press('Escape');
        await page.locator('.mount .harbour').waitFor();
        await page.locator('[data-length=long]').click();
        assert(await page.locator('#long').isVisible());
        await page.locator('[data-length=short]').click();
        assert(await page.locator('#short').isVisible());
        await checkProjectIcons(page, reducedMotion);
        await checkPulls(page);
        await checkSignature(page, reducedMotion);
      }
      if (route === 'builds/') await checkDemos(page, reducedMotion);
      if (route === 'journey/') {
        assert.deepEqual(await page.locator('.timeline li').evaluateAll(stops => stops.map(stop => stop.id)),
          ['mumbai', 'paper', 'merkle', 'infosys', 'kth', 'society', 'siwi']);
        for (const summary of await page.locator('.timeline summary').all()) {
          await summary.press('Enter');
          assert(await page.locator('details[open] p').isVisible());
          await summary.press('Space');
          assert.equal(await page.locator('details[open]').count(), 0);
        }
      }
      const links = await page.locator('a[href]').evaluateAll(anchors => anchors.map(a => ({
        href: a.href, target: a.target, noopener: a.relList.contains('noopener'), pull: !!a.closest('.pull-list')
      })));
      for (const { href, target: tab, noopener, pull } of links) {
        const url = new URL(href);
        const opensTab = (url.protocol === 'https:' && !href.startsWith(base)) || url.pathname.endsWith('.pdf');
        assert.equal(tab, opensTab ? '_blank' : '', 'unexpected link target: ' + href);
        if (opensTab) assert(noopener, 'missing noopener: ' + href);
        // Check the GitHub-generated URLs without crawling every PR on each run.
        if (pull) {
          assert.match(href, /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/pull\/\d+$/);
          continue;
        }
        if (url.protocol === 'mailto:') { assert.match(url.pathname, /^.+@.+\..+$/); continue; }
        if (!href.startsWith(base)) {
          assert.equal(url.protocol, 'https:');
          external.add(href.split('#')[0]);
          continue;
        }
        const target = fileForPath(url.pathname.slice('/portfolio/'.length));
        assert(inventory.includes(target), 'broken internal link: ' + href);
        if (url.hash) fragments.push([target, decodeURIComponent(url.hash.slice(1))]);
      }
      assert.deepEqual(await page.evaluate(() => window.policyViolations), []);
      // A harmless inline marker must never execute under the deployed policy.
      await page.evaluate(() => {
        const marker = document.createElement('script');
        marker.textContent = 'window.inlineMarkerExecuted = true';
        document.head.append(marker);
      });
      await page.waitForFunction(() => window.policyViolations.includes('script-src-elem'));
      assert.equal(await page.evaluate(() => window.inlineMarkerExecuted), undefined);
      console.log('passed', route, width);
    }
  }
  for (const [target, id] of fragments) {
    assert((await readFile('docs/' + target,'utf8')).includes('id="' + id + '"'), 'missing fragment: ' + target + '#' + id);
  }
  // Follow the same links a reader uses, including history traversal and old bookmarks.
  // Let each destination finish its favicon request before leaving the page.
  await page.goto(base, { waitUntil: 'networkidle' });
  await page.locator('.experience a[href$="#siwi"]').click();
  await page.waitForURL(base + 'journey/#siwi', { waitUntil: 'networkidle' });
  assert(await page.locator('#siwi details[open] p').isVisible());
  await page.locator('#paper a').click();
  await page.waitForURL(base + paper, { waitUntil: 'networkidle' });
  await page.goto(base, { waitUntil: 'networkidle' });
  await page.getByRole('navigation').getByRole('link', { name: 'writings' }).click();
  await page.waitForLoadState('networkidle');
  assert.equal(page.url(), base + 'writings/');
  await page.locator('.publication h3 a').click();
  await page.waitForLoadState('networkidle');
  assert.equal(page.url(), base + paper);
  await page.reload({ waitUntil: 'networkidle' });
  assert(await page.locator('.reading h1').isVisible());
  await page.goBack();
  await page.waitForLoadState('networkidle');
  assert.equal(page.url(), base + 'writings/');
  await page.goForward();
  await page.waitForLoadState('networkidle');
  assert.equal(page.url(), base + paper);
  for (const section of sections) {
    await page.goto(base + section + '.html?ref=bookmark#content');
    await page.waitForURL(base + section + '/?ref=bookmark#content', { waitUntil: 'networkidle' });
  }
  await checkFan(browser);
  await checkTrainHint(browser);
  await checkSeasonalTrip(browser);
  const preview = await browser.newPage({ reducedMotion: 'reduce' });
  await preview.goto(base + 'index.html?signature=play');
  assert.equal(preview.url(), base);
  await preview.evaluate(() => scrollTo(0, document.body.scrollHeight));
  await preview.locator('.signature mask').first().waitFor({ state: 'attached', timeout: 3000 });
  assert(await preview.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches));
  await preview.goto(base + '?season=summer#now');
  assert.equal(preview.url(), base);
  assert.equal(await preview.locator('.world').getAttribute('data-season'), 'summer');
  assert(await preview.locator('#now').evaluate(el => el.getBoundingClientRect().top < innerHeight));
  await preview.goto(base + 'builds/index.html?signature=play#paperpal');
  assert.equal(preview.url(), base + 'builds/#paperpal');
  assert(await preview.locator('#paperpal').evaluate(el => el.getBoundingClientRect().top < innerHeight));
  await preview.locator('.signature').click();
  assert.equal(preview.url(), base + 'builds/');
  assert.equal(await preview.evaluate(() => scrollY), 0);
  await preview.goBack();
  assert.equal(preview.url(), base);
  await preview.close();
  const staticPage = await browser.newPage({ javaScriptEnabled: false });
  await staticPage.goto(base);
  assert(await staticPage.locator('.harbour .day').isVisible());
  assert(await staticPage.locator('footer .signature svg').isVisible());
  assert(await staticPage.locator('.playback').isHidden());
  assert(await staticPage.locator('.meadow').isHidden());
  assert(await staticPage.locator('.expand').isHidden());
  assert(await staticPage.locator('.work li').first().isVisible());
  await staticPage.goto(base + 'builds/');
  assert.equal(await staticPage.locator('.demo button:visible').count(), 0);
  assert.equal(await staticPage.locator('.stage:visible').count(), Object.keys(projects).length);
  await staticPage.goto(base + 'writings.html');
  await staticPage.waitForURL(base + 'writings/');
  await staticPage.locator('.publication h3 a').click();
  assert(await staticPage.locator('.reading h1').isVisible());
  await staticPage.close();
  // Exercise the shared script on a partial page with missing feature controls.
  await page.route(base + 'partial.html', route => route.fulfill({
    contentType: 'text/html', body: '<div hidden id="bio-switch"><button data-length="missing"></button></div><script defer src="./site.js"></script>'
  }));
  await page.goto(base + 'partial.html');
  assert(await page.locator('#bio-switch').isHidden());
  for (const url of cancelledImages) {
    if (!verifiedImages.has(url)) errors.push(url + ': cancelled without a verified decode');
  }
  assert.deepEqual(errors, []);
  for (const href of external) {
    execFileSync('curl', ['--fail','--silent','--show-error','--location','--retry','2','--max-time','20','--output','/dev/null',href]);
  }
  console.log('verified', external.size, 'external destinations');
} finally {
  await browser?.close();
  server.close();
}
