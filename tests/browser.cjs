const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const { chromium } = require('playwright');

const site = process.env.PLAY_URL || 'http://127.0.0.1:4173/advent-of-slop-22-pocket-ecosystem/';
const capture = process.env.CAPTURE === '1';

async function main() {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN || undefined });
  const errors = [];
  if (capture) await fs.mkdir('qa-output', { recursive: true });

  async function open(viewport, mobile = false) {
    const page = await browser.newPage({ viewport, reducedMotion: 'reduce', isMobile: mobile, hasTouch: mobile });
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => {
      if (response.url().startsWith(site) && response.status() >= 400) errors.push(`${response.status()} ${response.url()}`);
    });
    await page.goto(site, { waitUntil: 'networkidle' });
    await page.getByRole('heading', { level: 1 }).waitFor();
    assert(await page.locator('.scene-art').evaluate(image => image.complete && image.naturalWidth > 1000));
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    return page;
  }

  try {
    const desktop = await open({ width: 1440, height: 960 });
    if (capture) await desktop.screenshot({ path: 'qa-output/desktop.jpg', quality: 81, fullPage: true });
    const oxygen = desktop.locator('#value-oxygen');
    const clarity = desktop.locator('#value-clarity');
    assert.equal(await oxygen.textContent(), '8.3');
    assert.equal(await desktop.locator('#scene-time').textContent(), '09:15');
    await desktop.getByRole('link', { name: 'Explore the pond' }).click();
    assert(await desktop.evaluate(() => scrollY > 200));
    const clarityBefore = Number(await clarity.textContent());
    await desktop.getByRole('button', { name: /Add runoff/ }).click();
    assert(Number(await clarity.textContent()) < clarityBefore - 10);
    await desktop.getByRole('button', { name: 'Sample the water' }).click();
    assert.match(await desktop.locator('#notes li').first().textContent(), /Water sampled.*mg\/L/);
    await desktop.getByLabel('Starting conditions').selectOption('restoration');
    assert.equal(await oxygen.textContent(), '4.3');
    await desktop.getByRole('button', { name: /Aerate/ }).click();
    assert.equal(await desktop.getByRole('button', { name: /Aerate/ }).getAttribute('aria-pressed'), 'true');
    await desktop.getByRole('button', { name: '24×' }).click();
    await desktop.getByRole('button', { name: 'Play', exact: true }).click();
    await desktop.waitForFunction(() => Number(document.querySelector('#value-oxygen').textContent) > 5.2);
    await desktop.getByRole('button', { name: 'Pause', exact: true }).click();
    const pausedAt = await desktop.locator('#scene-time').textContent();
    await desktop.waitForTimeout(500);
    assert.equal(await desktop.locator('#scene-time').textContent(), pausedAt);
    await desktop.getByRole('button', { name: 'Reset pond' }).click();
    assert.equal(await oxygen.textContent(), '4.3');
    await desktop.getByRole('button', { name: 'Rain', exact: true }).click();
    assert.match(await desktop.locator('#notes li').first().textContent(), /Weather changed · Rain/);
    await desktop.getByRole('link', { name: 'Field guide' }).click();
    const carp = desktop.getByRole('button', { name: /Pond floor Common carp/ });
    await carp.click();
    assert.equal(await desktop.getByRole('dialog').getByRole('heading').textContent(), 'Common carp');
    await desktop.keyboard.press('Escape');
    assert.equal(await desktop.getByRole('dialog').count(), 0);
    assert(await carp.evaluate(button => button === document.activeElement));
    await desktop.getByRole('button', { name: 'Po polsku' }).click();
    assert.equal(await desktop.locator('html').getAttribute('lang'), 'pl');
    assert.match(await desktop.locator('h1').textContent(), /Pod powierzchniąŁazienek/);
    await desktop.reload({ waitUntil: 'networkidle' });
    assert.equal(await desktop.locator('html').getAttribute('lang'), 'pl');

    const mobile = await open({ width: 390, height: 844 }, true);
    if (capture) await mobile.screenshot({ path: 'qa-output/mobile.jpg', quality: 79, fullPage: true });
    await mobile.getByRole('button', { name: 'Common carp', exact: true }).tap();
    assert.equal(await mobile.getByRole('dialog').getByRole('heading').textContent(), 'Common carp');
    await mobile.getByRole('button', { name: 'Close', exact: true }).tap();
    await mobile.getByRole('button', { name: 'Po polsku' }).tap();
    assert(await mobile.evaluate(() => document.documentElement.scrollWidth <= innerWidth));

    const narrow = await open({ width: 320, height: 750 }, true);
    await narrow.getByRole('button', { name: 'Po polsku' }).tap();
    assert(await narrow.evaluate(() => document.documentElement.scrollWidth <= innerWidth));

    if (capture) {
      const preview = await open({ width: 1200, height: 630 });
      await preview.addStyleTag({ content: 'advent-badge { visibility: hidden } .masthead { min-height: 53px; padding-top: 6px; } .scene { height: 577px; min-height: 0; }' });
      await preview.screenshot({ path: 'qa-output/preview.png' });
    }
    assert.deepEqual(errors, []);
    console.log('Passed desktop, mobile, ecological interventions, time controls, keyboard dialog, and language persistence.');
  } finally {
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
