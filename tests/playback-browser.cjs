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
        window.setTestTime = at => { now = at; };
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

      const aerator = page.locator('[data-action="aerate"]');
      const sample = page.locator('#sample');
      const notes = page.locator('#notes li');
      assert(await page.getByRole('button', { name: 'Pause', exact: true }).isVisible(), 'Reset keeps the current transport state');
      await page.evaluate(() => window.setTestTime(21500));
      await act(aerator);
      assert.equal(await aerator.getAttribute('aria-pressed'), 'false', 'Aeration cannot enter the unprocessed interval');
      await act(page.locator('[data-weather="rain"]'));
      await act(sample);
      for (let i=0; i<6; i++) await frame(21500);
      assert.equal(await aerator.getAttribute('aria-pressed'), 'true');
      assert.deepEqual(await notes.locator('time').allTextContents(), [
        'Day 2 · 00:51', 'Day 2 · 00:51', 'Day 2 · 00:51', 'Day 1 · 09:15',
      ]);
      const records = await notes.locator('strong').allTextContents();
      assert.match(records[0], /sampl/i);
      assert.match(records[1], /rain/i);
      assert.match(records[2], /aerat/i);

      await page.evaluate(() => window.setTestTime(26500));
      await act(sample);
      await act(page.getByRole('button', { name: 'Reset pond' }));
      for (let i=0; i<12; i++) await frame(26500);
      assert.equal(await notes.count(), 1, 'Reset cancels queued samples from the previous pond');
      assert.equal(await aerator.getAttribute('aria-pressed'), 'false');

      await page.evaluate(() => window.setTestTime(32500));
      await page.locator('#season').selectOption('winter');
      await page.locator('#shade').focus();
      await page.keyboard.press('End');
      await page.locator('#plant-cover').focus();
      await page.keyboard.press('Home');
      await act(page.locator('[data-action="plant"]'));
      await act(page.locator('[data-action="runoff"]'));
      await act(page.locator('#dusk'));
      await act(sample);
      for (let i=0; i<10; i++) await frame(32500);
      assert.match(await page.locator('#scene-day').textContent(), /Winter.*Dusk/i);
      assert.equal(await page.locator('#shade-value').textContent(), '90%');
      assert.equal(await page.locator('#plant-cover-value').textContent(), '20%');
      const afterDusk = await notes.locator('strong').allTextContents();
      assert.match(afterDusk[0], /sampl/i);
      assert.match(afterDusk[1], /runoff/i);
      assert.match(afterDusk[2], /plant/i);
      assert.equal((await notes.locator('time').first().textContent()).split(' · ')[1], await page.locator('#scene-time').textContent());
      assert.deepEqual(errors, []);
      await page.close();
    }
  } finally { await browser.close(); }
  console.log('Passed deterministic foreground catch-up, pause, hidden interval and reset in desktop and touch-emulated Chromium.');
}
main().catch(error => { console.error(error); process.exitCode = 1; });
