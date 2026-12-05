import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { writeFile } from 'node:fs/promises';
const origin = 'http://127.0.0.1:5198';
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', '5198', '--strictPort'], { stdio: 'ignore', windowsHide: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  for (let i = 0; i < 100; i++) { try { if ((await fetch(origin)).ok) break; } catch {} await new Promise(r => setTimeout(r, 100)); }
  const page = await browser.newPage();
  await page.goto(origin + '/auth/login');
  await page.locator('#auth-email').waitFor();
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const result = await page.evaluate(async () => {
    const { zipSync, unzipSync } = await import('/node_modules/fflate/esm/browser.js');
    const { unzipStoryPackage } = await import('/src/features/content/services/storyPackageArchive.js');
    const input = new Uint8Array(32 * 1024 * 1024);
    for (let i = 0; i < input.length; i++) input[i] = i % 251;
    const archive = zipSync({ '01.txt': input });
    const runs = [];
    for (const mode of ['sync', 'worker', 'sync', 'worker', 'sync', 'worker']) {
      await new Promise(r => setTimeout(r, 200));
      let last = performance.now(), maxTimerGapMs = 0;
      const timer = setInterval(() => { const now = performance.now(); maxTimerGapMs = Math.max(maxTimerGapMs, now - last); last = now; }, 8);
      const start = performance.now();
      const entries = mode === 'sync' ? unzipSync(archive) : await unzipStoryPackage(archive.slice().buffer);
      const elapsedMs = performance.now() - start;
      await new Promise(r => setTimeout(r, 40));
      clearInterval(timer);
      const bytes = entries['01.txt'];
      if (bytes.length !== input.length || !bytes.every((value, index) => value === input[index])) throw new Error('ZIP bytes changed');
      runs.push({ mode, elapsedMs, maxTimerGapMs });
    }
    const format = [];
    for (const mode of ['construct-each-cell', 'reuse-formatter']) {
      const formatter = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 });
      const start = performance.now();
      let last;
      for (let i = 0; i < 500; i++) last = (mode === 'construct-each-cell' ? new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 }) : formatter).format(i + 0.123);
      format.push({ mode, elapsedMs: performance.now() - start, last });
    }
    return { synthetic: true, cpuThrottle: 4, expandedBytes: input.length, archiveBytes: archive.length, zip: runs, format };
  });
  await writeFile('artifacts/performance-audit/microbench.json', JSON.stringify(result, null, 2));
  console.log(JSON.stringify(result));
} finally { await browser.close(); server.kill(); }
