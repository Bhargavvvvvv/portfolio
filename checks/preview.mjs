import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readdir, readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { chromium } from 'playwright-core';

execFileSync(process.execPath, ['scripts/asset-versions.mjs', '--check'], { stdio: 'inherit' });

const sections = ['builds', 'writings', 'journey', 'privacy'];
const paper = 'writings/cryptocurrency-price-analysis/';
const routes = ['', ...sections.map(name => name + '/'), paper];
const titles = { [paper]: 'cryptocurrency price analysis' };
const projects = {
  syncognito: { url: 'https://trysyncognito.pages.dev/', gestures: ['listen'] },
  'pre-ai': { url: 'https://humansdidthis.pages.dev/', gestures: ['spark'] },
  dopamigo: { url: 'https://github.com/Bhargavvvvvv/Dopamigo', gestures: ['blink'] },
  paperpal: { url: 'https://github.com/Bhargavvvvvv/PaperPal', gestures: ['turn-sheet'] },
  'support-pack': { url: 'https://github.com/Bhargavvvvvv/support-pack', gestures: ['open-folder', 'peek'] }
};
const fileForPath = path => !path || path.endsWith('/') ? path + 'index.html' : path;
const sounds = ['bell', 'drop', 'flip', 'groove', 'lake', 'lift', 'needle', 'scratch', 'slip', 'tail', 'tick', 'turn']
  .map(name => 'sounds/' + name + '.mp3');
const inventory = [
  'worlds.js', 'cities.webp', 'sound.js', ...sounds,
  '404.html', 'Bhargav-Joshi.pdf', 'studio.css', 'page.js', 'record.js', 'backdrop.js', 'shore.js',
  'lake.webp', 'lake-phone.webp', 'eras-preview.webp', 'eras-small.webp', 'alpenglow-small.webp', 'sky-and-sail-small.webp',
  'disc.js', 'pressing.json', 'eras.webp', 'alpenglow.webp', 'sky-and-sail.webp',
  'museum.webp', 'paperpal.webp', 'vinyl.svg', 'vinyl.png',
  ...['instrument-sans', 'libre-caslon-text', 'imfelldwpica', 'mrssaintdelafield', 'bebasneue', 'permanentmarker']
    .flatMap(name => ['lib/' + name + '.woff2', 'lib/' + name + '-license.txt']),
  'lib/imfelldwpica-regular.woff2', 'lib/instrument-sans-latin-ext.woff2',
  ...routes.map(fileForPath), ...sections.map(name => name + '.html'), 'redirect.js', '.nojekyll', 'CNAME', 'site.js', 'style.css',
  'builds/demos.css', 'builds/demos.js', 'assets/builds/tracks.svg',
  'assets/builds/pre-ai.webp', 'assets/builds/pre-ai-narrow.webp', 'assets/builds/trophies.svg',
  'assets/builds/answer.webp', 'assets/builds/answer-narrow.webp', 'assets/builds/companion.webp',
  'harbour.js', 'waterfront.js', 'seasons.js', 'assets/summer.webp', 'assets/dusk.webp',
  'assets/vapor.webp', 'assets/express.webp', 'assets/meadow.webp', 'assets/cosmos.webp', 'assets/vessels.webp', 'assets/sprites.svg',
  'assets/type/geist.woff2', 'assets/type/pixel.woff2', 'assets/type/LICENSE.txt', 'assets/type/geist.txt',
  'assets/type/spectral-medium.woff2', 'assets/type/spectral-license.txt',
  'journey.css', 'assets/landmarks.svg', 'assets/activity.svg', 'assets/footer-icons.svg', 'assets/dopamigo.png', 'assets/syncognito.svg', 'assets/favicon.png', 'assets/locomotive.svg', 'assets/portrait-placeholder.svg', 'assets/Resume_Bhargav.pdf'
];
const files = await readdir('docs', { recursive: true, withFileTypes: true });
assert.deepEqual(files.filter(f => !f.isDirectory()).map(f =>
  ((f.parentPath ?? f.path) + '/' + f.name).replace(/^docs\//, '')
).sort(), [...inventory].sort(), 'unexpected Pages artifact contents');

const mime = { mp3: 'audio/mpeg', json: 'application/json', webp: 'image/webp', woff2: 'font/woff2', html: 'text/html', css: 'text/css', js: 'text/javascript', svg: 'image/svg+xml', png: 'image/png', pdf: 'application/pdf' };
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

const github = 'https://api.github.com/search/issues';
const record = JSON.parse(await readFile('docs/pressing.json', 'utf8'));
assert(record.length);
for (const [i, [url, title, merged, stars]] of record.entries()) {
  assert.match(url, /^https:\/\/github\.com\/(?!Bhargavvvvvv\/)[\w.-]+\/[\w.-]+\/pull\/\d+$/i);
  assert(title.length && Number.isSafeInteger(stars) && stars >= 0);
  assert(Number.isFinite(Date.parse(merged)));
  if (i) assert(merged <= record[i-1][2]);
}
const resume = await readFile('docs/Bhargav-Joshi.pdf');
assert.equal(resume.subarray(0,5).toString(), '%PDF-');
assert.deepEqual(resume, await readFile('docs/assets/Resume_Bhargav.pdf'));

// Hold back a single layer. A first visit should already show the whole
// landscape, allow chapter selection, and recover without a navigation.
async function checkSceneRecovery(browser) {
  const page = await browser.newPage({ viewport: { width:390, height:844 }, deviceScaleFactor:3 });
  const errors = [], requests = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => requests.push(new URL(request.url()).pathname.split('/').at(-1)));
  await page.route(github + '?*', route => route.fulfill({
    headers: { 'access-control-allow-origin': '*' },
    json: { items: [], total_count:0, incomplete_results:false }
  }));
  let release;
  const held = new Promise(resolve => { release = resolve; });
  try {
    await page.route(base + 'alpenglow-small.webp*', async route => {
      if (new URL(route.request().url()).searchParams.has('retry')) return route.continue();
      await held;
      return route.abort();
    });
    await page.goto(base, { waitUntil:'domcontentloaded' });
    const still = page.locator('.harbour .poster');
    await still.evaluate(img => img.decode());
    assert.equal(await still.evaluate(img => img.currentSrc), base + 'lake-phone.webp');
    assert(await still.isVisible());
    const canvas = page.locator('.harbour canvas');
    assert.equal(await canvas.evaluate(c => getComputedStyle(c).opacity), '0');
    await page.waitForFunction(() => document.getAnimations().some(a =>
      a.animationName === 'spin-intro' && a.playState === 'running'));
    await page.locator('.release').first().click();
    assert(await page.locator('.entry').first().isVisible());
    release();
    await page.waitForFunction(() => document.documentElement.dataset.scene === 'live');
    await page.waitForFunction(() => getComputedStyle(document.querySelector('.harbour canvas')).opacity === '1');
    assert(await canvas.evaluate(c => c.getContext('2d').getImageData(c.width/2,c.height/2,1,1).data[3] > 0));
    assert(await page.locator('.lunar-control').isVisible());
    assert.equal(await page.evaluate(() => document.getAnimations().some(a =>
      a.animationName === 'spin-intro' && a.playState === 'running')), false);
    assert.equal(requests.filter(name => name === 'alpenglow-small.webp').length, 2);
    for (const name of ['alpenglow','sky-and-sail','eras']) {
      assert(requests.includes(name+'-small.webp'));
      assert(!requests.includes(name+'.webp'));
    }
    assert(!requests.includes('lake.webp'));
    // A module that never arrives must leave a usable static page.
    await page.unroute(base + 'alpenglow-small.webp*');
    await page.route(base + 'shore.js*', route => route.abort());
    await page.goto(base);
    await page.waitForFunction(() => document.documentElement.dataset.scene === 'still');
    assert.equal(requests.filter(name => name === 'shore.js').length, 4);
    assert(await still.evaluate(img => img.complete && img.naturalWidth > 0));
    assert(await page.locator('#harbour-motion').isHidden());
    await page.locator('.release').first().click();
    assert(await page.locator('.entry').first().isVisible());
    assert.deepEqual(errors, []);
  } finally {
    release();
    await page.close();
  }
}

async function checkCatalog(page, width) {
  assert.equal(await page.title(), 'bhargav joshi');
  assert.match(await page.locator('h1').textContent(), /this is me compiling/);
  const links = page.locator('a[href="Bhargav-Joshi.pdf"]');
  assert.equal(await links.count(), 2);
  assert(await page.locator('.lake-links a[href="Bhargav-Joshi.pdf"]').isVisible());
  const sleeves = page.locator('.release');
  assert.deepEqual(await sleeves.evaluateAll(items => items.map(b => b.dataset.era)),
    ['debut', 'corporate', 'northern-lights', 'mastermind', 'collaboration', 'midnights']);
  await page.locator('.harbour-controls:not([hidden])').waitFor({ state: 'attached' });
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  assert.equal(await page.locator('.poster').evaluate(img=>img.currentSrc),base+(width===390?'lake-phone.webp':'lake.webp'));
  await page.locator('.pressing[data-state="success"]').waitFor({ state: 'attached' });
  assert.equal(await page.locator('#grooves a').count(), record.length);
  assert.equal(await page.locator('footer, .spotify, .sign, script[src*="now-playing"]').count(), 0);
  const contacts = page.locator('.lake-links a');
  assert.deepEqual(await contacts.evaluateAll(links => links.map(a => [a.textContent.trim(), a.href])), [
    ['resume', base + 'Bhargav-Joshi.pdf'],
    ['github', 'https://github.com/Bhargavvvvvv'],
    ['email me', 'mailto:bhargavjoshie@gmail.com']
  ]);
  assert.equal(await contacts.locator('canvas[aria-hidden=true]').count(), 3);
  for (const link of await contacts.all()) await link.click({ trial: true });
  await page.locator('.little-record').click();
  assert(await page.locator('#postcard').isVisible());
  await page.locator('.turn-back').click();
  await page.locator('#postcard').waitFor({ state: 'hidden' });
  if (width === 390) {
    await page.locator('.index-toggle').click();
    assert.equal(await page.locator('#era-index button:visible').count(), 6);
    await page.keyboard.press('Escape');
    assert(await page.locator('#era-index').isHidden());
  }
  const sound = page.locator('#sound-switch');
  assert.equal(await sound.getAttribute('aria-pressed'), 'false');
  const loadedSounds = () => page.evaluate(() => performance.getEntriesByType('resource')
    .map(r => r.name).filter(url => url.includes('/sounds/')).sort());
  assert.deepEqual(await loadedSounds(), []);
  await sound.click();
  await page.waitForFunction(count =>
    performance.getEntriesByType('resource').filter(r => r.name.includes('/sounds/')).length >= count, sounds.length);
  assert.deepEqual(await loadedSounds(), sounds.map(name => base + name));
  assert.equal(await sound.getAttribute('aria-pressed'), 'true');
  await sound.click();
  assert.equal(await sound.getAttribute('aria-pressed'), 'false');
  const motion = page.locator('#harbour-motion');
  await motion.click();
  assert.equal(await motion.getAttribute('aria-label'), 'Play lake animation');
  await motion.click();
  assert.equal(await motion.getAttribute('aria-label'), 'Pause lake animation');
  for (const i of (width === 390 ? [0,1,2,3,4,5] : [2,4,5])) {
    const sleeve = sleeves.nth(i);
    await sleeve.click();
    await page.locator('#story:not([inert]) .liner').waitFor({ timeout: 12000 });
    assert.equal(await sleeve.getAttribute('aria-pressed'), 'true');
    assert(await page.locator('.entry').nth(i).isVisible());
    assert.equal(await page.locator('#era-title').textContent(), await sleeve.locator('strong').textContent());
    assert.equal(await page.locator('.lunar-orbit:not([hidden]):not([inert])').count(), 1);
    if (i === 2) assert(await page.locator('.liner a[href="Bhargav-Joshi.pdf"]').isVisible());
    if (i === 4) {
      await page.locator('#grooves button').last().click();
      assert.equal(await page.locator('#grooves .active a').getAttribute('href'), record.at(-1)[0]);
    }
  }
  const projects = page.locator('.choices button');
  assert.equal(await projects.count(), 5);
  for (let i=0; i<5; i++) {
    if (width === 390) await page.locator('.track-toggle').click();
    await projects.nth(i).click();
    assert.equal(await projects.nth(i).getAttribute('aria-pressed'), 'true');
    assert(await page.locator('#app-' + i).isVisible());
    if (i < 2) {
      await page.locator('#app-' + i + ' .run button').click();
      assert.equal(await page.locator('#app-' + i + ' output').textContent(),
        i === 0 ? '3 tracks aligned' : '1 email redacted');
    }
    if (i === 2 || i === 4) {
      const preview = page.locator('#app-' + i + ' img');
      await preview.scrollIntoViewIfNeeded();
      await page.waitForFunction(id => document.querySelector(id + ' img')?.naturalWidth > 0, '#app-' + i);
      await preview.evaluate(img => img.decode());
    }
  }
  await page.locator('.next-track').click();
  assert.equal(await projects.first().getAttribute('aria-pressed'), 'true');
  await page.locator('.prev-track').click();
  assert.equal(await projects.last().getAttribute('aria-pressed'), 'true');
  await page.keyboard.press('Escape');
  await page.locator('#story:not([inert]) .intro').waitFor();
  assert.equal(await page.locator('.release[aria-pressed=true]').count(), 0);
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
  assert.equal(page.url(), base + 'builds/');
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
  await checkSceneRecovery(browser);
  console.log('passed mobile artwork and fallback checks');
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
  page.on('request', req => { if (!req.url().startsWith(base) && !req.url().startsWith(github + '?')) errors.push('unexpected request: ' + req.url()); });
  await page.addInitScript(() => {
    window.policyViolations = [];
    document.addEventListener('securitypolicyviolation', e => window.policyViolations.push(e.effectiveDirective));
  });

  const headers = { 'access-control-allow-origin': '*' };
  const items = record.map(([html_url, title, merged_at]) => ({ html_url, title, pull_request: { merged_at } }));
  await page.route(github + '?*', route => route.fulfill({
    headers, json: { items, incomplete_results: false, total_count: items.length }
  }));
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    const reducedMotion = width === 390 ? 'reduce' : 'no-preference';
    await page.emulateMedia({ reducedMotion });
    for (const route of routes) {
      const response = await page.goto(base + route);
      assert.equal(response.status(), 200);
      assert(await page.locator('main#content').isVisible());
      // Headless Chrome can skip favicon downloads. Decode both formats explicitly.
      const icons = await page.locator('link[rel=icon]').evaluateAll(links =>
        Promise.all(links.map(async link => {
          const image = new Image();
          image.src = link.href;
          await image.decode();
          return [link.type, link.href];
        })));
      assert.deepEqual(icons, [['image/png', base + 'vinyl.png'], ['image/svg+xml', base + 'vinyl.svg']]);
      for (const [, url] of icons) verifiedImages.add(url);
      if (!route) {
        await checkCatalog(page, width);
      } else {
        assert.equal(await page.title(), (titles[route] ?? route.slice(0, -1)) + ' · bhargav joshi');
        assert(await page.locator('.signature svg').isVisible());
        const character = page.locator('.home-link svg');
        const portrait = new URL(await character.locator('use').getAttribute('href'), page.url());
        assert.equal(portrait.pathname + portrait.hash, '/portfolio/assets/sprites.svg#bhargav');
        assert(await character.evaluate(svg => svg.getBBox().width > 0), 'the header character did not render');
        if (route === 'builds/') await checkPortrait(character, reducedMotion);
        assert(await page.locator('#local-time').innerText());
        assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        assert(await page.evaluate(() => [...document.images].every(img => img.complete && img.naturalWidth)));
        const toggle = page.locator('#theme');
        const before = await toggle.getAttribute('aria-pressed');
        await toggle.click();
        assert.notEqual(await toggle.getAttribute('aria-pressed'), before);
        if (route === 'builds/') await checkSignature(page, reducedMotion);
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
        href: a.href, target: a.target, noopener: a.relList.contains('noopener'), pull: !!a.closest('#grooves')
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
  await page.goto(base + 'journey/#siwi', { waitUntil: 'networkidle' });
  assert(await page.locator('#siwi details[open] p').isVisible());
  await page.locator('#paper a').click();
  await page.waitForURL(base + paper, { waitUntil: 'networkidle' });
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
  const preview = await browser.newPage({ reducedMotion: 'reduce' });
  await preview.goto(base);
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
  assert(await staticPage.locator('.harbour .poster').isVisible());
  assert(await staticPage.locator('.intro h1').isVisible());
  assert(await staticPage.locator('.lake-links a[href="Bhargav-Joshi.pdf"]').isVisible());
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
