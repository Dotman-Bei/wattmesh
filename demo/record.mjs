import {recordDemo} from './capture.mjs';
import {showCard} from './cards.mjs';

/**
 * Smoothly scroll the page so `selector` sits cleanly below the 64px sticky top header.
 * @param {import('playwright').Page} page
 * @param {string} selector
 * @param {number} [topOffset=76]
 */
async function smoothFrame(page, selector, topOffset = 76) {
  await page.locator(selector).first().waitFor({state: 'visible'});
  await page.evaluate(
    ({sel, offset}) => {
      const el = document.querySelector(sel);
      if (!el) return;
      const y = Math.max(0, el.getBoundingClientRect().top + window.scrollY - offset);
      window.scrollTo({top: y, behavior: 'smooth'});
    },
    {sel: selector, offset: topOffset},
  );
  await page.waitForTimeout(650);
}

/**
 * Ensure the primary WattMesh landing workbench is loaded in a known state.
 * @param {import('playwright').Page} page
 * @param {string} baseUrl
 */
async function loadLandingMonitor(page, baseUrl) {
  await page.goto(baseUrl, {waitUntil: 'domcontentloaded'});
  await page.locator('#microgrid-workbench .wm-wb-inner').waitFor({state: 'visible'});
  await page.locator('svg[aria-label="24-hour microgrid feeder shortfall chart"]').waitFor({state: 'visible'});
  await page.locator('.wm-source-badge', {hasText: 'Austin, TX'}).waitFor({state: 'visible'});
}

await recordDemo(async ({page, plan, scene, pointer}) => {
  // S0 — Title Card
  await scene('s0', async () => {
    await showCard(page, 'title', {
      project: 'WattMesh',
      claim: '4-Origin Open Agentic Web Microgrid & Sealed-Bid Pareto Arena',
    });
    await page.locator('h1.name', {hasText: 'WattMesh'}).waitFor({state: 'visible'});
  });

  // S1 — Calm Keyless Austin Microgrid Monitor
  await scene(
    's1',
    async () => {
      await loadLandingMonitor(page, plan.baseUrl);
      await page.waitForTimeout(1200);

      // Glide over the hero MODE: MONITOR pill, then frame the full monitor workbench cleanly
      await pointer.move('#wm-mode-pill');
      await page.waitForTimeout(800);

      await smoothFrame(page, '#microgrid-workbench', 76);
      await pointer.move('.wm-source-badge');
      await page.waitForTimeout(900);
      await pointer.move('#wm-ceiling-range');
      await page.waitForTimeout(800);

      const mode = await page.locator('body').getAttribute('data-wwaw-mode');
      if (mode !== 'monitor') throw new Error(`Expected monitor mode in s1, got ${mode}`);
      const pill = (await page.locator('#wm-mode-pill').textContent())?.trim();
      if (pill !== 'MODE: MONITOR') throw new Error(`Expected MODE: MONITOR pill, got ${pill}`);
    },
    {
      reset: async () => {
        await loadLandingMonitor(page, plan.baseUrl);
      },
    },
  );

  // S2 — Spec §7 Non-Chatbot Physical Morph (monitor -> negotiate)
  await scene(
    's2',
    async () => {
      await smoothFrame(page, '#microgrid-workbench', 76);
      await page.waitForTimeout(1100);

      // Click 17:00 peak hour bar -> triggers physical morph from pale-sage monitor into deep forest-green arena
      await pointer.click('[data-wm-hour="17"] rect');
      await page.locator('body[data-wwaw-mode="negotiate"]').waitFor({state: 'attached'});
      await page.waitForTimeout(1600);

      // Toggle Zero Diesel Priority ON -> luminous botanical-lime active state (ON · 0 kW DIESEL)
      const zeroDieselBtn = page.locator('[data-wm-action="zero-diesel"]');
      const pressed = await zeroDieselBtn.getAttribute('aria-pressed');
      if (pressed !== 'true') {
        await pointer.click(zeroDieselBtn);
      } else {
        await pointer.move(zeroDieselBtn);
      }
      await page.locator('[data-wm-action="zero-diesel"][aria-pressed="true"]').waitFor({state: 'visible'});
      await page.waitForTimeout(800);

      // Nudge heatwave target peak shaving to 142 kW so both Solar Co-op and EV Fleet co-dispatch
      await pointer.move('#wm-deficit-range');
      await page.locator('#wm-deficit-range').evaluate((el) => {
        const input = /** @type {HTMLInputElement} */ (el);
        input.value = '142';
        input.dispatchEvent(new Event('change', {bubbles: true}));
      });
      await page.waitForTimeout(800);

      // Frame upper controls + newly morphed 3-peer strip together
      await smoothFrame(page, '.wm-wb-grid', 74);

      const pill = (await page.locator('#wm-mode-pill').textContent())?.trim();
      if (pill !== 'MODE: NEGOTIATE') throw new Error(`Expected MODE: NEGOTIATE pill, got ${pill}`);
    },
    {
      reset: async () => {
        await loadLandingMonitor(page, plan.baseUrl);
        await smoothFrame(page, '#microgrid-workbench', 76);
      },
    },
  );

  // S3 — 3 Live Peers, Interactive CRUSE Pareto Frontier & sly_data Privacy Audit Drawer
  await scene(
    's3',
    async () => {
      await smoothFrame(page, '.wm-arena-section', 74);
      const cards = page.locator('.wm-peer-strip .wm-offer-card');
      if ((await cards.count()) !== 3) {
        throw new Error(`Expected 3 peer offer cards, found ${await cards.count()}`);
      }

      // Sweep across the 3 live peer origin cards
      await pointer.move(cards.nth(0));
      await page.waitForTimeout(900);
      await pointer.move(cards.nth(1));
      await page.waitForTimeout(900);
      await pointer.move(cards.nth(2));
      await page.waitForTimeout(1000);

      // Interact with the CRUSE v1 SVG Pareto frontier bars
      const paretoBars = page.locator('g[data-wm-frontier-id]');
      const barCount = await paretoBars.count();
      if (barCount < 1) throw new Error('Expected Pareto frontier SVG bars to be rendered');
      if (barCount > 1) {
        await pointer.click(paretoBars.nth(Math.min(2, barCount - 1)).locator('rect').first());
        await smoothFrame(page, '.wm-arena-section', 74);
        await page.waitForTimeout(1100);
        await pointer.click(paretoBars.nth(0).locator('rect').first());
        await smoothFrame(page, '.wm-arena-section', 74);
      } else {
        await pointer.move(paretoBars.first());
      }
      await page.waitForTimeout(900);

      // Highlight the dark #090F05 sly_data Privacy Audit Drawer (0 PRIVATE FIELDS LEAKED + honest scope)
      const auditBadge = page.locator('.wm-audit-badge');
      await pointer.move(auditBadge);
      const badgeText = (await auditBadge.textContent()) ?? '';
      if (!badgeText.includes('0 PRIVATE FIELDS LEAKED')) {
        throw new Error(`Expected 0 PRIVATE FIELDS LEAKED badge, got ${badgeText}`);
      }
    },
    {
      reset: async () => {
        await loadLandingMonitor(page, `${plan.baseUrl}?peak=17&zeroDiesel=1`);
        await smoothFrame(page, '.wm-arena-section', 74);
      },
    },
  );

  // S4 — Real P4 Browser Confirmation Modal (effect: "irreversible")
  await scene(
    's4',
    async () => {
      await smoothFrame(page, '.wm-arena-section', 74);
      await pointer.click('[data-wm-action="settle"]');

      const dialog = page.locator('[role="dialog"][aria-label="Confirm Irreversible Dispatch Settlement"]');
      await dialog.waitFor({state: 'visible'});

      // Hold the P4 modal visibly on screen across the scene midpoint so viewers & QC frames read every detail
      await pointer.move('[data-wm-confirm="decline"]');
      await page.waitForTimeout(1400);
      await pointer.move('[data-wm-confirm="accept"]');
      await page.waitForTimeout(3600);

      await pointer.click('[data-wm-confirm="accept"]');
      await dialog.waitFor({state: 'detached'});
      await page.locator('body[data-wwaw-mode="settled"]').waitFor({state: 'attached'});
      await page.locator('.wm-receipt-card').waitFor({state: 'visible'});
    },
    {
      reset: async () => {
        await loadLandingMonitor(page, `${plan.baseUrl}?peak=17&zeroDiesel=1`);
        await smoothFrame(page, '.wm-arena-section', 74);
      },
    },
  );

  // S5 — Signed Web Crypto ECDSA P-256 + SHA-256 Receipt & Live Verification
  await scene(
    's5',
    async () => {
      await smoothFrame(page, '.wm-receipt-card', 88);
      await pointer.move('.wm-receipt-hash');
      await page.waitForTimeout(2200);

      await pointer.click('[data-wm-action="verify-receipt"]');
      await smoothFrame(page, '.wm-receipt-card', 88);

      const headerText = (await page.locator('.wm-receipt-card .wm-bracket').first().textContent()) ?? '';
      if (!headerText.includes('VERIFIED')) {
        throw new Error(`Expected receipt bracket to report VERIFIED, got ${headerText}`);
      }
    },
    {
      reset: async () => {
        await loadLandingMonitor(page, `${plan.baseUrl}?peak=17&zeroDiesel=1`);
        await smoothFrame(page, '.wm-arena-section', 74);
        await page.locator('[data-wm-action="settle"]').click();
        await page.locator('[data-wm-confirm="accept"]').click();
        await page.locator('.wm-receipt-card').waitFor({state: 'visible'});
      },
    },
  );

  // S6 — Full Console (/console.html), WWAW 0.3 Light-DOM BYOK Runtime & Apache-2.0 Toolkit
  await scene(
    's6',
    async () => {
      // Briefly highlight the 4-origin federated mesh + Apache-2.0 OSS toolkit cards on landing, then launch /console.html
      await smoothFrame(page, '#mesh', 76);
      await page.waitForTimeout(1500);
      await smoothFrame(page, 'footer.wm-footer', 80);
      await page.waitForTimeout(1400);

      // Click Launch Full Workbench CTA in the footer to enter /console.html (Cloudflare Pages pretty-URLs /console.html -> /console)
      await pointer.click('footer.wm-footer a.wm-btn-primary[href="./console.html"]');
      try {
        await page.locator('#wattmesh-console-root').waitFor({state: 'visible', timeout: 5000});
      } catch {
        await page.goto(new URL('./console.html', plan.baseUrl).href, {waitUntil: 'domcontentloaded'});
        await page.locator('#wattmesh-console-root').waitFor({state: 'visible'});
      }
      await page.locator('#agent-app').waitFor({state: 'visible'});
      await page.locator('svg[aria-label="24-hour microgrid feeder shortfall chart"]').waitFor({state: 'visible'});

      // Activate morphed arena beside the docked light-DOM WWAW 0.3 BYOK runtime (zero keys entered!)
      await pointer.click('[data-wm-hour="17"] rect');
      await page.locator('body[data-wwaw-mode="negotiate"]').waitFor({state: 'attached'});
      await page.waitForTimeout(800);
      await pointer.move('#agent-app');

      // Hard safety assertion: ensure #ns-key input (if rendered by runtime) is strictly empty
      const keyInputs = page.locator('#ns-key');
      if ((await keyInputs.count()) > 0) {
        const val = await keyInputs.first().inputValue();
        if (val && val.trim().length > 0) {
          throw new Error('Security invariant failed: #ns-key must remain empty during demo capture');
        }
      }
    },
    {
      reset: async () => {
        await loadLandingMonitor(page, plan.baseUrl);
      },
    },
  );

  // S7 — Outro Card
  await scene('s7', async () => {
    await showCard(page, 'outro', {
      repo: 'https://github.com/Dotman-Bei/wattmesh',
      track: 'Live: https://wattmesh.pages.dev · Open Agentic Web Challenge',
    });
    await page.locator('.qr svg').waitFor({state: 'visible'});
  });
});
