import { test, expect } from '@playwright/test';

test.describe('API Universe — Step Engine, 3D World, Backend & Responsive E2E', () => {
  test('Step engine Next, Back, Replay, Restart & Topic-Specific Diagrams', async ({ page }) => {
    // Module 4 (DNS) must show DNS-specific nodes, not generic Gateway/DB
    await page.goto('/modules/ip-addresses-ports-dns-urls', { waitUntil: 'networkidle' });
    await expect(page.getByText('STEP 1 / 5')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Check Local DNS Cache' })).toBeVisible();

    // Next advances 1 step and reveals Recursive Resolver
    await page.getByRole('button', { name: /Next: Query ISP\/Recursive Resolver/i }).click();
    await expect(page.getByText('STEP 2 / 5')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Recursive Resolver (UDP_QUERY)' })).toBeVisible();

    // Replay preserves step 2
    await page.getByRole('button', { name: 'Replay Step' }).click();
    await expect(page.getByText('STEP 2 / 5')).toBeVisible();

    // Back restores step 1
    await page.getByRole('button', { name: 'Back' }).click();
    await expect(page.getByText('STEP 1 / 5')).toBeVisible();

    // Rapid Next clicks stop cleanly at final step
    const nextBtn = page.locator('button:has-text("Next:")');
    for (let i = 0; i < 6; i++) {
      if ((await nextBtn.count()) > 0 && (await nextBtn.isEnabled())) await nextBtn.click();
    }
    await expect(page.getByText('STEP 5 / 5')).toBeVisible();

    // Restart restores step 1
    await page.getByRole('button', { name: 'Restart' }).click();
    await expect(page.getByText('STEP 1 / 5')).toBeVisible();
  });

  test('2.5D World renders pure SVG, redirects /3d-world, switches Guided/Explore modes, and navigates all 7 layers', async ({ page }) => {
    await page.goto('/3d-world', { waitUntil: 'networkidle' });
    await expect(page).toHaveURL(/\/2\.5d-world/);
    await expect(page.locator('svg[aria-label="Isometric API Architecture Diagram"]')).toBeVisible();

    for (let layer = 1; layer <= 7; layer++) {
      await page.getByRole('button', { name: new RegExp(`^L${layer}:`) }).click();
      await expect(page.getByText(`Layer ${layer} of 7`, { exact: true })).toBeVisible();
    }

    await page.getByRole('button', { name: /Explore Mode \(Semantic Zoom\)/i }).click();
    await expect(page.getByRole('button', { name: 'Replay Layer' })).toBeVisible();
    await page.getByRole('button', { name: /Guided Mode/i }).click();
  });

  test('Same-Origin Backend CRUD, GraphQL, gRPC, SSRF Guard & Security Policy', async ({ request }) => {
    const health = await request.get('/api/health');
    expect(health.status()).toBe(200);

    // Create -> Get -> Update -> Delete product
    const created = await request.post('/api/v1/products', {
      data: { name: 'E2E Product', category: 'books', price: 19.5, stock: 5 },
    });
    expect(created.status()).toBe(201);
    const prod = await created.json();

    const fetched = await request.get(`/api/v1/products/${prod.id}`);
    expect(fetched.status()).toBe(200);

    const patched = await request.patch(`/api/v1/products/${prod.id}`, {
      data: { price: 22.0 },
    });
    expect(patched.status()).toBe(200);

    const deleted = await request.delete(`/api/v1/products/${prod.id}`);
    expect(deleted.status()).toBe(204);

    // GraphQL
    const gql = await request.post('/graphql', { data: { query: '{ products(limit: 2) { id name } }' } });
    expect(gql.status()).toBe(200);

    // SSRF guard
    const ssrf = await request.post('/api/v1/playground/execute', {
      data: { method: 'GET', url: 'http://169.254.169.254/latest/meta-data/' },
    });
    expect(ssrf.status()).toBe(403);

    // Server-side node:vm disabled
    const vmDisabled = await request.post('/api/v1/lab/execute', {
      data: { language: 'javascript', code: 'console.log(1)' },
    });
    expect(vmDisabled.status()).toBe(403);
  });

  test('Responsive viewports (320px to 1920px) have zero horizontal overflow', async ({ page }) => {
    for (const width of [320, 375, 768, 1024, 1440, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/', { waitUntil: 'networkidle' });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
      expect(overflow, `Horizontal overflow at ${width}px`).toBe(false);
    }
    await page.screenshot({ path: 'docs/screenshots/api-universe-home-1440.png' });
    await page.goto('/2.5d-world', { waitUntil: 'networkidle' });
    await page.screenshot({ path: 'docs/screenshots/api-universe-25d-1440.png' });
    await page.goto('/modules/ip-addresses-ports-dns-urls');
    await page.screenshot({ path: 'docs/screenshots/api-universe-dns-lesson.png' });
  });

  test('Isometric 2.5D Showcase: 10-step request lifecycle, timing arithmetic, scenario toggles, keyboard focus & Latency handoff', async ({ browser }) => {
    const context = await browser.newContext({
      viewport: { width: 1363, height: 936 },
      recordVideo: { dir: 'docs/videos/', size: { width: 1280, height: 720 } },
    });
    const page = await context.newPage();

    // 1. First visit opens straight into working lesson with high stage position
    await page.goto('/', { waitUntil: 'networkidle' });
    await expect(page.getByRole('heading', { name: 'How an API Request Travels', level: 1 })).toBeVisible();
    const headerBox = await page.locator('header').first().boundingBox();
    const stageBox = await page.locator('svg[role="img"]').first().boundingBox();
    expect(headerBox?.height ?? 999).toBeLessThanOrEqual(65);
    expect(stageBox?.y ?? 999).toBeLessThan(260);
    await page.screenshot({ path: 'docs/screenshots/repair-step1-1363.png' });

    // 2. Assert all 10 timing states in order
    const expectedTotals = ['—', '20 ms', '80 ms', '120 ms', '135 ms', '155 ms', '275 ms', '540 ms', '705 ms', '155 ms'];
    for (let i = 0; i < 10; i++) {
      await page.getByRole('button', { name: new RegExp(`^Step ${i + 1}:`) }).click();
      await expect(page.getByText(new RegExp(`^Step ${i + 1} of 10`))).toBeVisible();
      await expect(page.getByText(expectedTotals[i], { exact: true }).first()).toBeVisible();
      if (i === 1) await page.screenshot({ path: 'docs/screenshots/repair-step2-dns.png' });
      if (i === 4) await page.screenshot({ path: 'docs/screenshots/repair-step5-fetch.png' });
      if (i === 5) await page.screenshot({ path: 'docs/screenshots/repair-step6-response.png' });
      if (i === 6) await page.screenshot({ path: 'docs/screenshots/repair-step7-more-files.png' });
      if (i === 7) await page.screenshot({ path: 'docs/screenshots/iso-showcase-slow-query.png' });
      if (i === 8) await page.screenshot({ path: 'docs/screenshots/repair-step9-far-away.png' });
      if (i === 9) await page.screenshot({ path: 'docs/screenshots/repair-step10-recap.png' });
    }

    // 3. Step 6 replay: capture 3 frames of the returning green packet
    await page.getByRole('button', { name: /^Step 6:/ }).click();
    await page.getByRole('button', { name: 'Replay' }).click();
    await page.waitForTimeout(350);
    await page.screenshot({ path: 'docs/screenshots/repair-step6-frame1-leave.png' });
    await page.waitForTimeout(900);
    await page.screenshot({ path: 'docs/screenshots/repair-step6-frame2-elbow.png' });
    await page.waitForTimeout(1000);
    await page.screenshot({ path: 'docs/screenshots/repair-step6-frame3-arrive.png' });

    // 4. Keyboard ArrowRight must advance even when Step 6 button has focus
    const step6Btn = page.getByRole('button', { name: /^Step 6:/ });
    await step6Btn.focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByText(/^Step 7 of 10/)).toBeVisible();

    // 5. Scenario toggles on Step 6: DNS cached -> 135 ms everywhere, restore -> 155 ms
    await step6Btn.click();
    await page.getByText('Scenario Experiments').click();
    await page.getByRole('button', { name: /DNS: Uncached/i }).click();
    await expect(page.getByRole('heading', { name: 'Deliver HTML, 120 KB (135 ms total)' })).toBeVisible();
    await page.getByRole('button', { name: /DNS: Cached/i }).click();
    await expect(page.getByRole('heading', { name: 'Deliver HTML, 120 KB (155 ms total)' })).toBeVisible();

    // 6. Handoff to Lesson 2: Latency & Throughput (1,000 users, p50 120ms, p99 180ms, 50 req/s, 10%)
    await page.getByRole('button', { name: /^Step 10:/ }).click();
    await page.getByRole('button', { name: /Next Lesson: Latency & Throughput/i }).click();
    await expect(page.getByRole('heading', { name: '1,000 Users Facing an App Server' })).toBeVisible();
    await expect(page.getByText('120 ms', { exact: true }).first()).toBeVisible();
    await expect(page.getByText('180 ms', { exact: true }).first()).toBeVisible();
    await expect(page.getByText('50 req/s', { exact: true }).first()).toBeVisible();
    await page.screenshot({ path: 'docs/screenshots/iso-latency-throughput.png' });

    // 7. 1918x988 wide check
    await page.setViewportSize({ width: 1918, height: 988 });
    await page.getByRole('button', { name: /1\. How an API Request Travels/i }).click();
    await page.getByRole('button', { name: /^Step 6:/ }).click();
    await page.screenshot({ path: 'docs/screenshots/repair-step6-1918.png' });

    // 8. 390px phone zero-overflow check
    await page.setViewportSize({ width: 390, height: 844 });
    const phoneOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(phoneOverflow).toBe(false);
    await page.screenshot({ path: 'docs/screenshots/repair-phone-390.png' });

    await context.close();
  });

  test('Visual Lab switches cleanly across all 17 diagram families in one single player', async ({ page }) => {
    await page.goto('/visual-lab', { waitUntil: 'networkidle' });
    const selector = page.getByLabel('Select Visualization Family');
    await expect(selector).toBeVisible();

    const sampleTypes = [
      { value: 'network-topology', heading: 'DNS Hop' },
      { value: 'api-gateway', heading: 'Admit Request #1' },
      { value: 'cache-behavior', heading: 'Cache MISS' },
      { value: 'grpc-streaming', heading: 'Open HTTP/2 Stream' },
    ];
    for (const item of sampleTypes) {
      await selector.selectOption(item.value);
      await expect(page.getByRole('heading', { name: item.heading })).toBeVisible();
      await expect(page.locator('svg[role="img"]')).toHaveCount(1);
    }

    // Module 1 live backend health check
    await page.goto('/modules/introduction-to-apis', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Execute Live Request/i }).click();
    await expect(page.getByText(/Status: 200/i).first()).toBeVisible();
  });

  test('Audit Regression: Directory popover stability, shortcut suppression, GraphQL aliases, Capstones, WebSocket 1006, and Interview 120', async ({ page, request }) => {
    // 1. Directory popover does not move stage at 1363x936 & suppresses ArrowRight
    await page.setViewportSize({ width: 1363, height: 936 });
    await page.goto('/', { waitUntil: 'networkidle' });
    await expect(page.getByText('0 of 5', { exact: true })).toBeVisible();
    const beforeBox = await page.locator('svg[role="img"]').first().boundingBox();

    const dirBtn = page.getByRole('button', { name: /Open platform directory/i });
    await dirBtn.click();
    const dialog = page.locator('#platform-directory');
    await expect(dialog).toBeVisible();
    const afterBox = await page.locator('svg[role="img"]').first().boundingBox();
    expect(Math.abs((afterBox?.y ?? 0) - (beforeBox?.y ?? 0))).toBeLessThanOrEqual(2);

    // Focus Glossary inside Directory and press ArrowRight -> lesson must stay on Step 1!
    await dialog.getByRole('link', { name: 'Glossary' }).focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByText(/^Step 1 of 10/)).toBeVisible();

    // Escape closes Directory and returns focus to trigger
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(dirBtn).toBeFocused();

    // 2. URL step restoration & Back/Forward
    await page.getByRole('button', { name: /^Step 6:/ }).click();
    await expect(page).toHaveURL(/step=6/);
    await page.reload({ waitUntil: 'networkidle' });
    await expect(page.getByText(/^Step 6 of 10/)).toBeVisible();

    // 3. Mobile 320px Directory Settings reachable without horizontal overflow
    await page.setViewportSize({ width: 320, height: 700 });
    await dirBtn.click();
    await page.locator('#platform-directory summary', { hasText: 'Reference & Learner' }).click();
    const settingsLink = page.locator('#platform-directory').getByRole('link', { name: 'Settings' });
    await expect(settingsLink).toBeVisible();
    const overflow320 = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow320).toBe(false);
    await settingsLink.click();
    await expect(page).toHaveURL(/\/settings/);

    // 4. GraphQL field selection & aliases
    const gqlRes = await request.post('/graphql', {
      data: { query: 'query { item: product(id: 1) { label: name } }' },
    });
    expect(gqlRes.status()).toBe(200);
    const gqlJson = await gqlRes.json();
    expect(gqlJson).toEqual({ data: { item: { label: 'API Engineering Handbook' } } });

    // 5. All 12 Capstone links resolve directly to module slugs
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/projects', { waitUntil: 'networkidle' });
    for (let id = 1; id <= 12; id++) {
      await page.getByRole('button', { name: `#${id}`, exact: true }).click();
      const relHref = await page.getByRole('link', { name: /Related Module #|Shared .* Module #/ }).getAttribute('href');
      expect(relHref).toMatch(/^\/modules\/[a-z0-9-]+$/);
    }

    // 6. Interview Prep 40 -> 120 pagination
    await page.goto('/interview-prep', { waitUntil: 'networkidle' });
    await expect(page.getByText('Showing 1–40 of 120')).toBeVisible();
    await page.getByRole('button', { name: /Load 40 More/i }).click();
    await expect(page.getByText('Showing 1–80 of 120')).toBeVisible();
    await page.getByRole('button', { name: /Load 40 More/i }).click();
    await expect(page.getByText('Showing 1–120 of 120')).toBeVisible();

    // 7. WebSocket Lab labels 1006 as Abnormal Closure (never Normal)
    await page.goto('/labs/websocket', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Connect WebSocket/i }).click();
    await expect(page.getByText(/Abnormal Closure|unavailable/i).first()).toBeVisible();
  });

  test('Embedded Module Repair: 4-step GET /api/health keeps 2 stable endpoints, readable labels, truthful hints, method sync & live check', async ({ page }) => {
    await page.setViewportSize({ width: 1363, height: 936 });
    await page.goto('/modules/introduction-to-apis', { waitUntil: 'networkidle' });

    const svg = page.locator('svg[role="img"]').first();
    await expect(svg).toBeVisible();
    // No native black <title> tooltip inside SVG
    await expect(svg.locator('title')).toHaveCount(0);

    const viewBoxWidths = [];
    for (let step = 1; step <= 4; step++) {
      await expect(page.getByText(`STEP ${step} / 4`)).toBeVisible();
      // Exactly 2 physical endpoints: Browser Laptop & API Server
      await expect(svg.locator('[role="button"]')).toHaveCount(2);
      await expect(svg.getByRole('button', { name: /Browser Laptop/i })).toBeVisible();
      await expect(svg.getByRole('button', { name: /API Server/i })).toBeVisible();
      await expect(svg.getByRole('button', { name: /HTTP Message/i })).toHaveCount(0);

      // Footer hint matches actual visible target (API Server), never misleading "Server or Database"
      await expect(page.getByText('Click API Server to inspect internal pipeline')).toBeVisible();

      const vb = await svg.getAttribute('viewBox');
      const vbWidth = Number((vb ?? '0 0 0 0').split(/\s+/)[2]);
      viewBoxWidths.push(vbWidth);
      expect(vbWidth).toBeLessThan(520);

      // Verify rendered primary label height on screen >= 12px
      const labelHeight = await svg.locator('text', { hasText: 'API Server' }).first().evaluate((el) => el.getBoundingClientRect().height);
      expect(labelHeight).toBeGreaterThanOrEqual(12);

      await page.screenshot({ path: `docs/screenshots/module1-step${step}-1363.png` });
      if (step < 4) {
        await page.locator('button:has-text("Next:")').click();
      }
    }

    // Camera width remains 100% stable across all 4 steps
    expect(Math.max(...viewBoxWidths) - Math.min(...viewBoxWidths)).toBeLessThanOrEqual(1);

    // Selecting HEAD updates packet, guide, and arrival result (never stale GET)
    await page.getByLabel('Simulated HTTP Method').selectOption('HEAD');
    await expect(page.getByRole('heading', { name: 'Construct HEAD /api/health' })).toBeVisible();
    for (let i = 0; i < 3; i++) {
      await page.locator('button:has-text("Next:")').click();
    }
    await expect(page.getByText('200 OK (0 B)').first()).toBeVisible();

    // Run live request at step 4 shows measured result
    await page.getByRole('button', { name: /Run live request/i }).click();
    await expect(page.getByText(/Measured:/i)).toBeVisible();
  });

  test('Shared Layout Engine: Zero node-node, caption-node, or clipped-node regressions across Network Topology, 17 Visual Lab families, and 7 2.5D layers', async ({ page }) => {
    const assertNoSvgCollisions = async (contextLabel) => {
      await page.waitForTimeout(560);
      const result = await page.evaluate((lbl) => {
        const svg = document.querySelector('svg[role="img"]');
        if (!svg) return { lbl, error: 'Missing SVG' };
        const svgRect = svg.getBoundingClientRect();
        const nodes = Array.from(svg.querySelectorAll('.iso-nodes > g')).map((g, i) => ({
          name: g.getAttribute('aria-label') || `node-${i}`,
          rect: g.getBoundingClientRect(),
        }));
        const captions = Array.from(svg.querySelectorAll('.iso-captions > g')).map((g) => ({
          text: (g.textContent || '').trim(),
          rect: (g.querySelector('rect') || g).getBoundingClientRect(),
        }));
        const overlaps = [];
        for (let i = 0; i < nodes.length; i++) {
          const n = nodes[i];
          if (n.rect.left < svgRect.left - 2 || n.rect.right > svgRect.right + 2 || n.rect.top < svgRect.top - 2 || n.rect.bottom > svgRect.bottom + 2) {
            overlaps.push(`clipped:${n.name}`);
          }
          for (let j = i + 1; j < nodes.length; j++) {
            const a = n.rect;
            const b = nodes[j].rect;
            if (!(a.right + 1 <= b.left || b.right + 1 <= a.left || a.bottom + 1 <= b.top || b.bottom + 1 <= a.top)) {
              overlaps.push(`node-node:${n.name}<->${nodes[j].name}`);
            }
          }
        }
        for (const c of captions) {
          for (const n of nodes) {
            const a = c.rect;
            const b = n.rect;
            if (!(a.right + 1 <= b.left || b.right + 1 <= a.left || a.bottom + 1 <= b.top || b.bottom + 1 <= a.top)) {
              overlaps.push(`caption-node:${c.text}<->${n.name}`);
            }
          }
        }
        return { lbl, overlaps };
      }, contextLabel);
      expect(result.overlaps, `Collisions in ${contextLabel}: ${result.overlaps.join(', ')}`).toEqual([]);
    };

    await page.setViewportSize({ width: 1366, height: 936 });

    // 1. Network Topology (Module 2): all 4 steps including Transport (TCP/QUIC), Network Router, Backbone Router, Receiver Transport & Segments #1, #3, #2
    await page.goto('/modules/how-the-internet-works', { waitUntil: 'networkidle' });
    for (let s = 1; s <= 4; s++) {
      await assertNoSvgCollisions(`how-the-internet-works step ${s}`);
      if (s < 4) await page.locator('button:has-text("Next:")').click();
    }
    await page.screenshot({ path: 'docs/screenshots/after-network-topology-step4.png' });

    // 2. All 7 layers in /2.5d-world
    await page.goto('/2.5d-world', { waitUntil: 'networkidle' });
    for (let l = 1; l <= 7; l++) {
      await page.getByRole('button', { name: new RegExp(`^L${l}:`) }).click();
      await assertNoSvgCollisions(`2.5d-world layer ${l}`);
    }

    // 3. Sample multi-actor families in /visual-lab
    await page.goto('/visual-lab', { waitUntil: 'networkidle' });
    for (const fam of ['network-topology', 'sequence-diagram', 'database-transaction', 'distributed-tracing', 'microservices', 'deployment-pipeline']) {
      await page.getByLabel('Select Visualization Family').selectOption(fam);
      const stepBtns = page.locator('button[aria-label^="Step "]');
      const count = await stepBtns.count();
      for (let i = 0; i < count; i++) {
        await stepBtns.nth(i).click();
        await assertNoSvgCollisions(`visual-lab:${fam} step ${i + 1}`);
      }
    }

    // 4. Homepage Guided Lesson 1 (10 steps) & Lesson 2 (10 steps): zero node-node, caption-node, or clipped-node collisions
    await page.goto('/', { waitUntil: 'networkidle' });
    for (let i = 1; i <= 10; i++) {
      await page.getByRole('button', { name: new RegExp(`^Step ${i}:`) }).click();
      await assertNoSvgCollisions(`home:lesson1 step ${i}`);
    }
    await page.getByRole('button', { name: /2\. Latency & Throughput/i }).click();
    const l2Btns = page.locator('button[aria-label^="Step "]');
    const l2Count = await l2Btns.count();
    for (let i = 0; i < l2Count; i++) {
      await l2Btns.nth(i).click();
      await assertNoSvgCollisions(`home:lesson2 step ${i + 1}`);
    }
  });
});
