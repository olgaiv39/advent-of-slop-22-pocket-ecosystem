const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const { chromium } = require('playwright');

const site = process.env.PLAY_URL || 'http://127.0.0.1:4173/advent-of-slop-22-pocket-ecosystem/';
const capture = process.env.CAPTURE === '1';

function pngSize(data) {
  assert.equal(data.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  return [data.readUInt32BE(16), data.readUInt32BE(20)];
}

async function main() {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN || undefined });
  const errors = [];
  if (capture) await fs.mkdir('qa-output', { recursive: true });

  async function open(viewport, mobile = false, reducedMotion = 'reduce') {
    const page = await browser.newPage({ viewport, reducedMotion, isMobile: mobile, hasTouch: mobile });
    page.setDefaultTimeout(8500);
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => {
      if (response.url().startsWith(site) && response.status() >= 400) errors.push(`${response.status()} ${response.url()}`);
    });
    await page.goto(site, { waitUntil: 'networkidle' });
    await page.getByRole('heading', { level: 1 }).waitFor();
    await page.locator('.scene.painted').waitFor();
    assert(await page.locator('.scene-art').evaluate(image => image.complete && image.naturalWidth >= 1500));
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    return page;
  }
  async function capturePage(page, name, fullPage = false) {
    if (!capture) return;
    await page.screenshot({ path: `qa-output/${name}.jpg`, quality: 84, fullPage });
  }

  try {
    const desktop = await open({ width: 1440, height: 1000 });
    await capturePage(desktop, 'desktop');
    const methodology = desktop.locator('#sources');
    await methodology.getByText('About the pond', { exact: true }).click();
    await methodology.getByText('Readings come from the simulation.', { exact: false }).waitFor();
    assert.match(await desktop.locator('#keeper .section-title').textContent(), /Model values.*relative indices/);
    assert.match(await methodology.getByRole('link', { name: /BioBlitz 2025/ }).getAttribute('href'), /#page=62$/);
    await methodology.getByText('About the pond', { exact: true }).click();
    const oxygen = desktop.locator('#value-oxygen');
    const clarity = desktop.locator('#value-clarity');
    assert.equal(await oxygen.textContent(), '8.3');
    assert.equal(await desktop.locator('#scene-time').textContent(), '09:15');
    assert.equal(await desktop.locator('[data-specimen]').count(), 14);

    await desktop.getByRole('button', { name: 'Underwater', exact: true }).click();
    assert.equal(await desktop.getByRole('button', { name: 'Underwater', exact: true }).getAttribute('aria-pressed'), 'true');
    await desktop.getByRole('button', { name: 'Pond bottom', exact: true }).click();
    await desktop.locator('[data-camera="bottom"]').waitFor();
    await desktop.locator('#pond-art').scrollIntoViewIfNeeded();
    await capturePage(desktop, 'bottom-day');
    const canvas = desktop.locator('#pond-art');
    const rect = await canvas.boundingBox();
    await canvas.click({ position: { x: rect.width * .506, y: rect.height * .695 } });
    const dialog = desktop.getByRole('dialog');
    await dialog.getByRole('heading', { name: 'Brown bullhead' }).waitFor();
    assert.match(await dialog.textContent(), /Ameiurus nebulosus/);
    assert.match(await dialog.textContent(), /Southern Canal/);
    assert.match(await dialog.textContent(), /four pairs of barbels/);
    assert.match(await dialog.textContent(), /widely spread invasive alien species/);
    await capturePage(desktop, 'bullhead-entry');
    await dialog.getByRole('button', { name: 'Follow this animal' }).click();
    await desktop.getByText('Following · Brown bullhead', { exact: false }).waitFor();
    await desktop.locator('#scene-dusk').waitFor({ state: 'hidden' });
    await desktop.getByRole('button', { name: 'Stop following' }).click();
    await desktop.locator('#scene-dusk').click();
    assert.match(await desktop.locator('#scene-day').textContent(), /Dusk/);
    await desktop.evaluate(() => scrollTo(0, 0));
    await capturePage(desktop, 'bottom-dusk');
    await desktop.getByRole('button', { name: 'Observe', exact: true }).click();
    await desktop.getByRole('button', { name: 'Exit observation' }).waitFor();
    assert.equal(await desktop.getByRole('heading', { name: 'Pond keeper' }).count(), 0);
    await desktop.keyboard.press('Escape');
    await desktop.getByRole('heading', { name: 'Pond keeper' }).waitFor();
    const sound = desktop.getByRole('button', { name: 'Sound', exact: true });
    await sound.click();
    assert.equal(await sound.getAttribute('aria-pressed'), 'true');
    await sound.click();
    assert.equal(await sound.getAttribute('aria-pressed'), 'false');

    await desktop.getByRole('button', { name: 'Palace', exact: true }).click();
    await desktop.getByRole('link', { name: 'Explore the pond' }).click();
    await desktop.getByLabel('Starting conditions').selectOption('morning');
    const originalLight = parseInt(await desktop.locator('#driver-light').textContent(), 10);
    await desktop.getByLabel('Shade over the water').fill('85');
    assert(parseInt(await desktop.locator('#driver-light').textContent(), 10) < originalLight - 20);
    const clarityBefore = parseInt(await clarity.textContent(), 10);
    const nutrientsBefore = parseInt(await desktop.locator('#driver-nutrients').textContent(), 10);
    await desktop.getByRole('button', { name: /Add runoff/ }).click();
    assert(parseInt(await clarity.textContent(), 10) < clarityBefore - 10);
    assert(parseInt(await desktop.locator('#driver-nutrients').textContent(), 10) > nutrientsBefore + 10);
    await desktop.getByRole('button', { name: 'Sample the water' }).click();
    assert.match(await desktop.locator('#notes li').first().textContent(), /Water sampled.*mg\/L/);
    await desktop.getByLabel('Starting conditions').selectOption('runoff');
    assert(parseInt(await desktop.locator('#value-algae').textContent(), 10) > 40);
    await desktop.getByLabel('Starting conditions').selectOption('heatwave');
    assert(parseFloat(await desktop.locator('#value-temperature').textContent()) > 25);
    await desktop.getByLabel('Starting conditions').selectOption('restoration');
    assert.equal(await oxygen.textContent(), '4.3');
    const cover = parseInt((await desktop.locator('#actual-cover').textContent()).match(/\d+/)[0], 10);
    await desktop.getByLabel('Target plant cover').fill('85');
    await desktop.getByRole('button', { name: /Aerate/ }).click();
    assert.equal(await desktop.getByRole('button', { name: /Aerate/ }).getAttribute('aria-pressed'), 'true');
    await desktop.getByRole('button', { name: '24×' }).click();
    await desktop.getByRole('button', { name: 'Play', exact: true }).click();
    await desktop.waitForFunction(() => Number(document.querySelector('#value-oxygen').textContent) > 5.2);
    await desktop.waitForFunction(start => parseInt(document.querySelector('#actual-cover').textContent.match(/\d+/)[0], 10) > start + 3, cover);
    await desktop.getByRole('button', { name: 'Pause', exact: true }).click();
    const pausedAt = await desktop.locator('#scene-time').textContent();
    await desktop.waitForTimeout(500);
    assert.equal(await desktop.locator('#scene-time').textContent(), pausedAt);
    await desktop.getByRole('button', { name: 'Reset pond' }).click();
    assert.equal(await oxygen.textContent(), '4.3');
    await desktop.getByRole('button', { name: 'Restore balanced pond' }).click();
    assert.equal(await oxygen.textContent(), '8.3');
    await desktop.getByLabel('Season', { exact: true }).selectOption('winter');
    assert.match(await desktop.locator('#scene-day').textContent(), /Winter/);
    await desktop.getByRole('button', { name: 'Rain', exact: true }).click();
    assert.match(await desktop.locator('#notes li').first().textContent(), /Weather changed · Rain/);
    await capturePage(desktop, 'keeper');

    await desktop.getByRole('link', { name: 'Field guide' }).click();
    const carp = desktop.locator('[data-specimen="carp"]');
    await carp.click();
    await dialog.getByRole('heading', { name: 'Common carp' }).waitFor();
    await desktop.keyboard.press('Escape');
    assert.equal(await dialog.count(), 0);
    assert(await carp.evaluate(button => button === document.activeElement));
    await desktop.locator('[data-web-species="mussel"]').click();
    assert.equal(await desktop.locator('[data-web-species="mussel"]').getAttribute('aria-pressed'), 'true');
    await desktop.getByRole('button', { name: 'Show all connections' }).click();
    await desktop.getByLabel('Find the Palace reflected in the water').check();
    assert.match(await desktop.locator('#walk-count').textContent(), /^1 \/ 5/);
    assert.match(await desktop.locator('#discovered-count').textContent(), /^2 \/ 14/);

    const englishDownload = desktop.waitForEvent('download');
    await desktop.getByRole('button', { name: 'Save postcard' }).click();
    const englishCard = await englishDownload;
    assert.equal(englishCard.suggestedFilename(), 'beneath-the-palace-postcard.png');
    assert.deepEqual(pngSize(await fs.readFile(await englishCard.path())), [1440, 1000]);

    await desktop.getByRole('button', { name: 'Po polsku' }).click();
    assert.equal(await desktop.locator('html').getAttribute('lang'), 'pl');
    assert.match(await desktop.locator('h1').textContent(), /Pod powierzchniąŁazienek/);
    await desktop.locator('[data-specimen="bullhead"]').click();
    await dialog.getByRole('heading', { name: 'Sumik karłowaty' }).waitFor();
    assert.match(await dialog.textContent(), /Kanale Południowym/);
    assert.match(await dialog.textContent(), /Brown bullhead/);
    await desktop.keyboard.press('Escape');
    const download = desktop.waitForEvent('download');
    await desktop.getByRole('button', { name: 'Zapisz pocztówkę' }).click();
    const file = await download;
    assert.equal(file.suggestedFilename(), 'pod-powierzchnia-lazienek-pocztowka.png');
    assert.deepEqual(pngSize(await fs.readFile(await file.path())), [1440, 1000]);
    if (capture) await file.saveAs('qa-output/postcard.png');
    await desktop.reload({ waitUntil: 'networkidle' });
    assert.equal(await desktop.locator('html').getAttribute('lang'), 'pl');
    assert.match(await desktop.locator('#discovered-count').textContent(), /^2 \/ 14/);
    assert(await desktop.getByLabel('Znajdź odbicie Pałacu na Wyspie w wodzie').isChecked());
    assert.equal(await desktop.getByLabel('Pora roku', { exact: true }).inputValue(), 'winter');
    assert.equal(await desktop.getByRole('button', { name: '24×' }).getAttribute('aria-pressed'), 'true');

    const mobile = await open({ width: 390, height: 844 }, true);
    await capturePage(mobile, 'mobile');
    await mobile.getByRole('button', { name: 'Find the brown bullhead' }).tap();
    assert.equal(await mobile.getByRole('button', { name: 'Pond bottom', exact: true }).getAttribute('aria-pressed'), 'true');
    await capturePage(mobile, 'mobile-bottom');
    await mobile.getByRole('button', { name: 'Palace', exact: true }).tap();
    await mobile.getByRole('button', { name: 'Po polsku' }).tap();
    assert(await mobile.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await capturePage(mobile, 'mobile-polish');
    const mobileExport = mobile.waitForEvent('download');
    await mobile.getByRole('button', { name: 'Zapisz pocztówkę' }).tap();
    assert.deepEqual(pngSize(await fs.readFile(await (await mobileExport).path())), [1440, 1000]);
    assert.match(await mobile.locator('#discovered-count').textContent(), /^0 \/ 14/);
    const narrow = await open({ width: 320, height: 750 }, true);
    await narrow.getByRole('button', { name: 'Po polsku' }).tap();
    assert(await narrow.evaluate(() => document.documentElement.scrollWidth <= innerWidth));

    const animated = await open({ width: 1200, height: 780 }, false, 'no-preference');
    const pondCanvas = animated.locator('#pond-art');
    const first = await pondCanvas.evaluate(c => c.toDataURL('image/webp'));
    await animated.waitForTimeout(850);
    const second = await pondCanvas.evaluate(c => c.toDataURL('image/webp'));
    assert.notEqual(first, second, 'the canvas should depict animated movement');

    if (capture) {
      const preview = await open({ width: 1200, height: 630 });
      await preview.addStyleTag({ content: 'advent-badge { visibility: hidden } .masthead { min-height: 53px; padding-top: 6px; } .scene { height: 577px; min-height: 0; }' });
      await preview.screenshot({ path: 'qa-output/preview.png' });
    }
    assert.deepEqual(errors, []);
    console.log('Passed both languages, desktop and touch layouts, three camera views, direct bullhead interaction, follow, observation, sound, daylight, time controls, interventions, guide, food web, local persistence, and 1440×1000 PNG exports.');
  } finally {
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
