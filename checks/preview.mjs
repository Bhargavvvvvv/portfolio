import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readdir, readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { chromium } from 'playwright-core';

const sections = ['builds', 'writings', 'journey', 'privacy'];
const paper = 'writings/cryptocurrency-price-analysis/';
const routes = ['', ...sections.map(name => name + '/'), paper];
const titles = { '': 'about', [paper]: 'cryptocurrency price analysis' };
const fileForPath = path => !path || path.endsWith('/') ? path + 'index.html' : path;
const inventory = [
  ...routes.map(fileForPath), ...sections.map(name => name + '.html'), 'redirect.js', '.nojekyll', 'CNAME', 'site.js', 'style.css',
  'journey.css', 'assets/activity.svg', 'assets/footer-icons.svg', 'assets/dopamigo.png', 'assets/syncognito.svg', 'assets/favicon.png', 'assets/portrait-placeholder.svg', 'assets/Resume_Bhargav.pdf'
];
const files = await readdir('docs', { recursive: true, withFileTypes: true });
assert.deepEqual(files.filter(f => !f.isDirectory()).map(f =>
  ((f.parentPath ?? f.path) + '/' + f.name).replace(/^docs\//, '')
).sort(), [...inventory].sort(), 'unexpected Pages artifact contents');

const mime = { html: 'text/html', css: 'text/css', js: 'text/javascript', svg: 'image/svg+xml', png: 'image/png', pdf: 'application/pdf' };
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
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROME_BIN || '/usr/bin/google-chrome' });
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('requestfailed', req => errors.push(req.url() + ': request failed'));
  page.on('response', res => { if (res.status() >= 400) errors.push(res.url() + ': ' + res.status()); });
  page.on('request', req => { if (!req.url().startsWith(base)) errors.push('unexpected request: ' + req.url()); });
  await page.addInitScript(() => {
    window.policyViolations = [];
    document.addEventListener('securitypolicyviolation', e => window.policyViolations.push(e.effectiveDirective));
  });
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    for (const route of routes) {
      const response = await page.goto(base + route);
      assert.equal(response.status(), 200);
      assert.equal(await page.title(), (titles[route] ?? route.slice(0, -1)) + ' · bhargav joshi');
      assert(await page.locator('main#content').isVisible());
      assert(await page.locator('#local-time').innerText());
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      assert(await page.evaluate(() => [...document.images].every(img => img.complete && img.naturalWidth)));
      const toggle = page.locator('#theme');
      const before = await toggle.getAttribute('aria-pressed');
      await toggle.click();
      assert.notEqual(await toggle.getAttribute('aria-pressed'), before);
      if (route === '') {
        await page.locator('[data-length=long]').click();
        assert(await page.locator('#long').isVisible());
        await page.locator('[data-length=short]').click();
        assert(await page.locator('#short').isVisible());
      }
      if (route === 'journey/') {
        await page.locator('summary').first().click();
        assert(await page.locator('details[open] p').first().isVisible());
      }
      const links = await page.locator('a[href]').evaluateAll(anchors => anchors.map(a => ({
        href: a.href, target: a.target, noopener: a.relList.contains('noopener')
      })));
      for (const { href, target: tab, noopener } of links) {
        const url = new URL(href);
        const opensTab = (url.protocol === 'https:' && !href.startsWith(base)) || url.pathname.endsWith('.pdf');
        assert.equal(tab, opensTab ? '_blank' : '', 'unexpected link target: ' + href);
        if (opensTab) assert(noopener, 'missing noopener: ' + href);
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
  const staticPage = await browser.newPage({ javaScriptEnabled: false });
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
  assert.deepEqual(errors, []);
  for (const href of external) {
    execFileSync('curl', ['--fail','--silent','--show-error','--location','--retry','2','--max-time','20','--output','/dev/null',href]);
  }
  console.log('verified', external.size, 'external destinations');
} finally {
  await browser?.close();
  server.close();
}
