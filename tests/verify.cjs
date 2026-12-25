'use strict';

const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..');
const testFiles = fs.readdirSync(__dirname).filter(name => name.endsWith('.test.cjs')).sort();
const rootScripts = fs.readdirSync(root).filter(name => name.endsWith('.js')).sort();

function node(args) {
  const result = spawnSync(process.execPath, args, { cwd: root, stdio: 'inherit' });
  if (result.error) throw result.error;
  assert.equal(result.status, 0, `Node command failed: ${args.join(' ')}`);
}

async function verify() {
  assert.ok(testFiles.length > 0, 'No application unit tests found');
  for (const script of [...rootScripts, 'tests/browser-tests.js', ...testFiles.map(name => `tests/${name}`)]) {
    node(['--check', script]);
  }
  node(['--test', ...testFiles.map(name => `tests/${name}`)]);

  node(['tests/check.cjs']);

  const types = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.jpg': 'image/jpeg',
  };
  const allowedFiles = new Set(['index.html', 'style.css', 'icons.svg', 'favicon.svg',
    ...rootScripts, 'tests/browser.html', 'tests/browser-tests.js']);
  const unexpectedRequests = [];
  const server = http.createServer((req, res) => {
    const pathname = new URL(req.url, 'http://127.0.0.1').pathname;
    if (!['GET', 'HEAD'].includes(req.method)) {
      unexpectedRequests.push('Non-read request to loopback');
      res.writeHead(405).end();
      return;
    }
    let relative;
    try { relative = decodeURIComponent(pathname).replace(/^\/+/, '') || 'index.html'; }
    catch { res.writeHead(400).end(); return; }
    const file = path.resolve(root, relative);
    const inside = !path.relative(root, file).startsWith('..') && !path.isAbsolute(path.relative(root, file));
    const type = types[path.extname(file)];
    if (!inside || !type || !(allowedFiles.has(relative) || relative.startsWith('assets/'))) {
      res.writeHead(404).end();
      return;
    }
    fs.readFile(file, (error, bytes) => {
      if (error) { res.writeHead(404).end(); return; }
      res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store' });
      res.end(req.method === 'HEAD' ? undefined : bytes);
    });
  });

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const origin = `http://127.0.0.1:${server.address().port}`;
  let browser;
  try {
    browser = await chromium.launch();
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, serviceWorkers: 'block' });
    // Even if a report test fails to intercept submit, no real POST or portal navigation can leave this test.
    await context.route('**/*', async route => {
      const request = route.request();
      if (new URL(request.url()).origin === origin && ['GET', 'HEAD'].includes(request.method())) {
        await route.continue();
      } else {
        unexpectedRequests.push('Non-loopback or non-read browser request');
        await route.abort();
      }
    });
    await context.routeWebSocket('**/*', socket => {
      unexpectedRequests.push('WebSocket request during verification');
      socket.close();
    });
    const page = await context.newPage();
    const response = await page.goto(`${origin}/tests/browser.html`);
    assert.equal(response.status(), 200);
    try {
      await page.waitForFunction(() => /^(PASS|FAIL) \u2014 Opportunity Matcher browser tests$/.test(document.title),
        null, { timeout: 240_000 });
    } catch (error) {
      console.error(await page.locator('#summary').textContent().catch(() => 'No browser summary'));
      console.error((await page.locator('#checks li').allTextContents()).join('\n'));
      throw error;
    }
    const checks = await page.locator('#checks li').allTextContents();
    const summary = await page.locator('#summary').textContent();
    console.log(checks.join('\n'));
    console.log(summary);
    const passed = await page.locator('#checks li.pass').count();
    const failed = await page.locator('#checks li.fail').count();
    assert.ok(passed > 0 && passed + failed === checks.length, 'Missing or malformed browser checks');
    assert.ok(summary.startsWith(`${passed} passed; ${failed} failed.`), 'Browser summary does not match results');
    assert.equal(failed, 0, 'Application browser checks failed');
    assert.match(await page.title(), /^PASS \u2014 /);

    // Smoke the unmodified entrypoint with native input and temporary browser storage.
    await page.goto(`${origin}/`);
    await page.locator('#search').fill('AI');
    await page.locator('#search').press('Enter');
    const match = page.locator('#results .opportunity-card[data-id="csai"]');
    await match.waitFor({ state: 'visible' });
    await match.click();
    await page.locator('#opportunity-dialog[open]').waitFor({ state: 'visible' });
    await page.locator('#details-toggle').click();
    const link = page.locator('#detail-link');
    await link.waitFor({ state: 'visible' });
    assert.equal(await link.getAttribute('href'), 'https://now.calpoly.edu/organization/csai');
    await page.locator('#detail-bookmark').click();
    await page.keyboard.press('Escape');
    await page.locator('#opportunity-dialog[open]').waitFor({ state: 'detached' });
    await page.locator('nav a[href="#bookmarks"]').click();
    await page.locator('#bookmarks-results .opportunity-card[data-id="csai"]').waitFor({ state: 'visible' });
    console.log('PASS: direct entrypoint search, source details, keyboard dismissal, and temporary bookmark');
    assert.deepEqual(unexpectedRequests, [], 'Unexpected network activity during local verification');
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
}

verify().catch(error => { console.error(error); process.exitCode = 1; });
