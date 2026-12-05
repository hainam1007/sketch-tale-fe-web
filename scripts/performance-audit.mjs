// Read-only live audit. Credentials stay local; output contains no payloads/tokens.
import { chromium } from '@playwright/test';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { resolve } from 'node:path';
const label = process.argv[2] || 'before';
const mode = process.argv[3] || 'production';
const roleFilter = process.argv[5] || '';
// Pin this for a before/after editor comparison; the first draft can change
// when another user creates or edits a story between audit runs.
const pinnedStoryId = process.env.PERF_STORY_ID || '';
const port = mode === 'development' ? 5196 : 4196;
const origin = `http://127.0.0.1:${port}`;
const server = spawn(process.execPath, [resolve('node_modules/vite/bin/vite.js'), ...(mode === 'production' ? ['preview'] : ['--mode', 'production']), '--host', '127.0.0.1', '--port', String(port), '--strictPort'], { cwd: process.argv[4] || process.cwd(), stdio: 'ignore', windowsHide: true });
const accounts = (await readFile('.test-accounts.local', 'utf8')).trim().split(/\r?\n/).map(line => { const [role, email, , password] = line.trim().split(/\s+/); return { role: role.replace(':', ''), email, password }; });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const output = { label, mode, capturedAt: new Date().toISOString(), cpuThrottle: 4, pinnedStoryId: pinnedStoryId || null, runs: [] };
try {
  for (let i = 0; i < 100; i++) { try { if ((await fetch(origin)).ok) break; } catch {} await new Promise(r => setTimeout(r, 100)); }
  for (const account of accounts.filter(item => !roleFilter || item.role.toLowerCase() === roleFilter.toLowerCase())) {
    const context = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    await context.addInitScript(() => {
      window.__perf = { commits: 0, renders: {}, longTasks: [], stringify: { count: 0, ms: 0 }, parse: { count: 0, ms: 0 } };
      for (const operation of ['stringify', 'parse']) {
        const original = JSON[operation];
        JSON[operation] = function (...args) { const start = performance.now(); try { return original.apply(this, args); } finally { window.__perf[operation].count++; window.__perf[operation].ms += performance.now() - start; } };
      }
      new PerformanceObserver(list => window.__perf.longTasks.push(...list.getEntries().map(e => ({ start: e.startTime, ms: e.duration })))).observe({ type: 'longtask', buffered: true });
      window.__REACT_DEVTOOLS_GLOBAL_HOOK__ = { supportsFiber: true, renderers: new Map(), inject(renderer) { this.renderers.set(1, renderer); return 1; }, onCommitFiberUnmount() {}, onCommitFiberRoot(_id, root) {
        window.__perf.commits++;
        const visit = fiber => { if (!fiber) return; if (typeof fiber.type === 'function' && (fiber.flags & 1)) { const name = fiber.type.displayName || fiber.type.name || 'anonymous'; window.__perf.renders[name] = (window.__perf.renders[name] || 0) + 1; } visit(fiber.child); visit(fiber.sibling); }; visit(root.current);
      } };
    });
    const page = await context.newPage();
    page.on('pageerror', error => console.log('Browser error:', error.message));
    const cdp = await context.newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await cdp.send('Performance.enable');
    let requests = [];
    const responses = new WeakMap();
    page.on('response', response => responses.set(response.request(), response));
    const pending = new Set();
    page.on('request', request => { if (['fetch', 'xhr'].includes(request.resourceType())) { pending.add(request); requests.push({ request, path: new URL(request.url()).pathname, method: request.method(), started: Date.now() }); } });
    page.on('requestfinished', request => pending.delete(request));
    page.on('requestfailed', request => pending.delete(request));
    async function measure(name, action) {
      requests = [];
      await page.evaluate(() => { window.__perf = { commits: 0, renders: {}, longTasks: [], stringify: { count: 0, ms: 0 }, parse: { count: 0, ms: 0 } }; });
      const before = (await cdp.send('Performance.getMetrics')).metrics;
      const started = Date.now();
      let error;
      try { await action(); } catch (e) { error = String(e.message).split('\n')[0]; }
      const actionMs = Date.now() - started;
      for (let i = 0, quiet = 0; i < 100 && quiet < 5; i++) { await page.waitForTimeout(200); quiet = pending.size ? 0 : quiet + 1; }
      const elapsedMs = Date.now() - started;
      const metrics = (await cdp.send('Performance.getMetrics')).metrics;
      const perf = await page.evaluate(() => window.__perf);
      const network = await Promise.all(requests.map(async ({ request, ...row }) => { const response = responses.get(request); return { path: row.path, method: row.method, status: response?.status(), failed: request.failure()?.errorText, timing: request.timing() }; }));
      const resources = await page.evaluate(() => performance.getEntriesByType('resource').filter(e => /\.(js|css)(\?|$)/.test(e.name)).map(e => ({ path: new URL(e.name).pathname, bytes: e.decodedBodySize, ms: e.duration })));
      output.runs.push({ role: account.role, name, actionMs, elapsedMs, error, ...perf, resources, cpu: Object.fromEntries(metrics.filter(m => ['TaskDuration', 'ScriptDuration', 'LayoutDuration', 'RecalcStyleDuration'].includes(m.name)).map(m => [m.name, (m.value - (name.startsWith('refresh') ? 0 : before.find(b => b.name === m.name)?.value || 0)) * 1000])), network });
      await writeFile(`artifacts/performance-audit/${label}-${mode}.json`, JSON.stringify(output, null, 2));
      console.log(account.role, name, actionMs, 'ms;', network.length, 'requests;', perf.longTasks.length, 'long tasks');
    }
    await page.goto(origin + '/auth/login');
    await page.locator('#auth-email').waitFor({ timeout: 120000 });
    await page.locator('#auth-email').fill(account.email);
    await page.locator('#auth-password').fill(account.password);
    const home = account.role === 'Manager' ? '/content' : account.role === 'Admin' ? '/admin' : '/parent';
    await measure('login-dashboard', async () => { await page.locator('form button[type=submit]').click(); await page.waitForURL(origin + home, { timeout: 60000 }); await page.locator(account.role === 'Parent' ? '.parent-page' : '.workspace-dashboard').waitFor({ timeout: 60000 }); });
    if (new URL(page.url()).pathname !== home) { await context.close(); continue; }
    const navigate = async path => { await page.evaluate(path => { history.pushState({}, '', path); dispatchEvent(new PopStateEvent('popstate')); }, path); await page.waitForFunction(() => document.querySelector('h1') && !document.querySelector('main[role="status"]')); await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))); };
    if (account.role === 'Manager') {
      await measure('story-list', () => navigate('/content/stories'));
      await measure('filter-draft', () => page.getByLabel('Lọc trạng thái').selectOption('draft'));
      const storyLink = pinnedStoryId
        ? `/content/stories/${encodeURIComponent(pinnedStoryId)}/pages`
        : await page.locator('a[href*="/content/stories/"][href$="/pages"]').first().getAttribute('href').catch(() => null);
      if (storyLink) {
        await measure('editor-open', async () => { await navigate(storyLink); await page.locator('.story-studio-topbar').waitFor({ timeout: 60000 }); });
        const play = page.getByRole('button', { name: 'Phát thử', exact: true });
        if (await play.count()) await measure('editor-playback', async () => { await play.click(); await page.waitForTimeout(2500); });
      }
      await measure('return-dashboard', () => navigate(home));
    } else if (account.role === 'Parent') {
      await measure('library', () => navigate('/parent/library'));
      const cover = page.locator('button.catalog-cover').first();
      if (await cover.count()) {
        await measure('reader-open', () => cover.click());
        const readerPath = new URL(page.url()).pathname;
        const id = readerPath.split('/')[3];
        if (id) {
          await measure('legacy-preview', () => navigate('/parent/library?story=' + id));
          const reader = page.locator('a[href$="/read"]').first();
          if (await reader.count()) await measure('preview-to-reader', () => reader.click());
        }
      }
      await measure('return-dashboard', () => navigate(home));
    } else {
      await measure('reports', () => navigate('/admin/reports'));
      await measure('return-dashboard', () => navigate(home));
    }
    await measure('refresh-dashboard', () => page.reload());
    await context.close();
  }
} finally {
  await mkdir('artifacts/performance-audit', { recursive: true });
  await writeFile(`artifacts/performance-audit/${label}-${mode}.json`, JSON.stringify(output, null, 2));
  await browser.close(); server.kill();
}
