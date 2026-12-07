import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const shotDir = path.resolve(process.cwd(), 'docs/screenshots');
mkdirSync(shotDir, { recursive: true });

async function auditDesignedToScale(browser) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const report = { url: 'https://designed-to-scale.vercel.app/', title: '', headings: [], buttons: [], stepsObserved: [], errors: [] };
  page.on('pageerror', (e) => report.errors.push(e.message));
  try {
    await page.goto(report.url, { waitUntil: 'networkidle', timeout: 30000 });
    await page.waitForTimeout(1500);
    report.title = await page.title();
    await page.screenshot({ path: path.join(shotDir, 'ref-home.png') });

    report.headings = await page.locator('h1, h2, h3').allTextContents();
    report.buttons = (await page.locator('button, a').allTextContents()).map((t) => t.trim()).filter(Boolean).slice(0, 40);

    // Look for interactive lesson/chapter links or Next/Step buttons
    const nextBtn = page.locator('button:has-text("Next"), button:has-text("Step"), button:has-text("Start"), a:has-text("Start")').first();
    if (await nextBtn.count()) {
      const beforeText = (await page.locator('main, body').first().innerText()).slice(0, 400);
      await nextBtn.click();
      await page.waitForTimeout(600);
      await page.screenshot({ path: path.join(shotDir, 'ref-step-after.png') });
      const afterText = (await page.locator('main, body').first().innerText()).slice(0, 400);
      report.stepsObserved.push({ action: 'Clicked first Next/Start', changed: beforeText !== afterText, afterPreview: afterText.slice(0, 200) });
    }
  } catch (err) {
    report.errors.push(err instanceof Error ? err.message : String(err));
  }
  await page.close();
  return report;
}

async function auditLocalApp(browser) {
  const routes = [
    '/',
    '/modules/introduction-to-apis',
    '/modules/how-the-internet-works',
    '/3d-world',
    '/playground',
    '/database-explorer',
    '/labs/grpc',
    '/coding-lab',
    '/architecture-builder',
  ];
  const results = [];
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

  for (const r of routes) {
    const consoleErrors = [];
    const failedRequests = [];
    const onErr = (msg) => { if (msg.type() === 'error') consoleErrors.push(msg.text()); };
    const onFail = (req) => failedRequests.push(`${req.method()} ${req.url()}`);
    page.on('console', onErr);
    page.on('requestfailed', onFail);

    try {
      await page.goto(`http://localhost:3000${r}`, { waitUntil: 'networkidle', timeout: 20000 });
      await page.waitForTimeout(800);
      const bodyText = await page.locator('body').innerText();
      const hasOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
      const canvasCount = await page.locator('canvas').count();
      results.push({
        route: r,
        status: 'loaded',
        hasOverflow,
        canvasCount,
        consoleErrors,
        failedRequests,
        preview: bodyText.slice(0, 180).replace(/\s+/g, ' '),
      });
    } catch (err) {
      results.push({ route: r, status: 'error', error: String(err), consoleErrors, failedRequests });
    }
    page.off('console', onErr);
    page.off('requestfailed', onFail);
  }
  await page.close();
  return results;
}

const browser = await chromium.launch({ headless: true });
try {
  const refAudit = await auditDesignedToScale(browser);
  const localAudit = await auditLocalApp(browser);
  const out = { timestamp: new Date().toISOString(), refAudit, localAudit };
  writeFileSync(path.join(process.cwd(), 'docs/audit-raw.json'), JSON.stringify(out, null, 2));
  console.log(JSON.stringify(out, null, 2));
} finally {
  await browser.close();
}
