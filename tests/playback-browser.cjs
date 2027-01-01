const assert = require('node:assert/strict');
const { chromium } = require('playwright');

async function main() {
  const url = process.env.PLAY_URL || process.argv[2];
  assert(url, 'Provide a served Pages-compatible URL');
  const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN });
  try {
    for (const mobile of [false, true]) {
      const page = await browser.newPage({ viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
        hasTouch: mobile, isMobile: mobile, reducedMotion: 'reduce' });
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.addInitScript(() => {
        let now = 0, hidden = false, callback;
        Object.defineProperty(performance, 'now', { value: () => now });
        Object.defineProperty(document, 'hidden', { get: () => hidden });
        window.requestAnimationFrame = next => { callback = next; return 1; };
        window.stepTestFrame = at => { now = at; callback(at); };
        window.setTestHidden = value => {
          hidden = value;
          document.dispatchEvent(new Event('visibilitychange'));
        };
      });
      await page.goto(url);
      const act = locator => mobile ? locator.tap() : locator.click();
      const frame = ms => page.evaluate(at => window.stepTestFrame(at), ms);
      await act(page.getByRole('button', { name: '24×' }));
      await frame(1000);
      await act(page.getByRole('button', { name: 'Play', exact: true }));
      await frame(3500);
      assert.equal(await page.locator('#scene-time').textContent(), '12:27', 'Draw once after the first bounded catch-up batch');
      for (let i=0; i<5; i++) await frame(3500);
      await act(page.getByRole('button', { name: 'Pause', exact: true }));
      assert.equal(await page.locator('#scene-time').textContent(), '00:51', 'Process all 312 steps after the stall');
      await frame(9000);
      assert.equal(await page.locator('#scene-time').textContent(), '00:51', 'User pause adds no time');
      await act(page.getByRole('button', { name: 'Play', exact: true }));
      await frame(9000);
      await page.evaluate(() => window.setTestHidden(true));
      await frame(19000);
      await page.evaluate(() => window.setTestHidden(false));
      await frame(19000);
      assert.equal(await page.locator('#scene-time').textContent(), '00:51', 'Background interval adds no time');
      await act(page.getByRole('button', { name: 'Reset pond' }));
      assert.equal(await page.locator('#scene-time').textContent(), '09:15');
      assert.deepEqual(errors, []);
      await page.close();
    }
  } finally { await browser.close(); }
  console.log('Passed deterministic foreground catch-up, pause, hidden interval and reset in desktop and touch-emulated Chromium.');
}
main().catch(error => { console.error(error); process.exitCode = 1; });
