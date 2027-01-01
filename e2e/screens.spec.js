// HT-4: the page holds in every window: the owner's (1280 x 890, half screens 960 and 640, 1900 x 870) and, because the
// site is public, 360 to 2560 px wide. Rules: calendarkit's docs/NARROW.md. A new screen of the app goes in SCREENS.
// Each test has its own browser context, so its timers vanish with it.
import { test, expect } from '@playwright/test';
import { misfits, smallTargets } from './fit.js';

const WIDTHS = [360, 390, 430, 600, 640, 768, 960, 1024, 1280, 1366, 1536, 1900, 1920, 2560];
const HEIGHTS = [640, 650, 870, 890];
const LONG = 'e2e A much longer timer name for the second half of the game';
const TIMERS = [
  { id: 'tea', name: 'e2e Tea', ms: 180000 },
  { id: 'nap', name: 'e2e Nap', at: '17:00' },
  { id: 'long', name: LONG, ms: 99 * 3600000 + 59 * 60000 + 59000 },
  { id: 'word', name: 'e2e' + 'Supercalifragilistic'.repeat(3), ms: 60000 },
];
const fill = page => page.addInitScript(t => localStorage.setItem('timers', JSON.stringify(t)), TIMERS);

const SCREENS = {
  'Halftime': { at: 'timer=halftime' },
  'a long name and a long time': { at: 'timer=long' },
  'a name that is one long word': { at: 'timer=word' },
  'a timer that is running': { at: 'timer=nap' },
  'a link that already ended': { at: 'end=2026-01-01T20:00:00Z&name=e2e%20BOS%20%40%20DET' },
  'the list of timers': { at: 'timer=long', open: page => page.getByTestId('crumb-btn').last().click() },
  'the search': { at: 'timer=tea', open: page => page.getByTestId('go-anywhere').click() },
  'a search that finds nothing': { at: 'timer=tea', open: async page => { await page.getByTestId('go-anywhere').click(); await page.getByTestId('go-input').fill('zzz'); } },
  'the clock is in the floating window': { at: 'timer=tea', open: page => page.locator('#popBtn').click() },
};
// headless browsers have no floating window: a frame outside the page stands in for it
const fakePopOut = page => page.addInitScript(() => {
  window.documentPictureInPicture = { requestWindow: async () => {
    const f = document.createElement('iframe');
    f.style.cssText = 'position:fixed;left:-999px;width:240px;height:324px;border:0';
    document.body.append(f);
    return f.contentWindow;
  } };
});

for (const phone of [true, false]) {
  test.describe(phone ? 'phones and half of a small screen' : 'wider windows', () => {
    test.use({ isMobile: phone, hasTouch: phone });
    for (const width of WIDTHS.filter(w => w < 760 === phone)) {
      test(`every screen fits ${width} px`, async ({ page }) => {
        await fill(page);
        await fakePopOut(page);
        for (const [name, { at, open }] of Object.entries(SCREENS)) {
          await page.setViewportSize({ width, height: HEIGHTS[0] });
          await page.goto('/?' + at);
          await open?.(page);
          for (const height of HEIGHTS) {
            await page.setViewportSize({ width, height });
            expect.soft(await misfits(page, phone ? 104 : 93), `${name} at ${width} x ${height}`).toEqual([]);
          }
          if (phone) expect.soft(await smallTargets(page), `what is tapped on ${name} at ${width}`).toEqual([]);
        }
      });
    }
  });
}

test('with a mouse, half of the small screen (640) fits too', async ({ page }) => {
  await fill(page);
  for (const { at } of Object.values(SCREENS).slice(0, 5)) {
    await page.setViewportSize({ width: 640, height: 870 });
    await page.goto('/?' + at);
    expect.soft(await misfits(page, 104), at).toEqual([]);
  }
});

test('"Add a timer" is beside the clock with nothing to scroll; in half of the small screen it is under it', async ({ page }) => {
  for (const [width, height] of [[1280, 890], [960, 870], [1900, 870]]) {
    await page.setViewportSize({ width, height });
    await page.goto('/?timer=halftime');
    const [clock, form] = [await page.locator('#slot').boundingBox(), await page.locator('.card').boundingBox()];
    expect(form.y, `${width}: same height`).toBe(clock.y);
    expect(form.x, `${width}: beside it`).toBeGreaterThan(clock.x + clock.width);
    expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight), `${width} x ${height}: nothing to scroll`).toBeLessThanOrEqual(0);
  }
  await page.setViewportSize({ width: 640, height: 870 });
  const [clock, form] = [await page.locator('#slot').boundingBox(), await page.locator('.card').boundingBox()];
  expect(form.y).toBeGreaterThan(clock.y + clock.height);
});

test.describe('a finger', () => {
  test.use({ isMobile: true, hasTouch: true, viewport: { width: 360, height: 640 } });
  test('a tap on the version shows its commit and build time, a second tap puts it back', async ({ page }) => {
    await page.goto('/');
    const v = page.locator('#siteVersion'), short = await v.textContent();
    await v.tap();
    await expect(v).toHaveText(/^Version .+ · commit .+, built /);
    expect(await misfits(page, 104)).toEqual([]);
    await v.tap();
    await expect(v).toHaveText(short);
  });
  test('the list of timers says a long name in full', async ({ page }) => {
    await fill(page);
    await page.goto('/?timer=long');
    await page.getByTestId('crumb-btn').last().tap();
    const item = page.getByRole('menuitem', { name: LONG });
    await expect(item).toBeVisible();
    expect(await item.evaluate(e => e.scrollWidth <= e.clientWidth && e.scrollHeight <= e.clientHeight)).toBe(true);
  });
  test('the 40 px around the thin bar drag the clock', async ({ page }) => {
    await page.goto('/?timer=halftime');
    const b = await page.locator('#slider').boundingBox();
    await page.touchscreen.tap(b.x + b.width / 2, b.y + 4);
    await expect(page.locator('#time')).toHaveText(/^0[78]:/);
  });
});

// Build report: SHOTS=<folder> saves the page at the owner's sizes and on a phone.
test('screenshots for the build report (HT-4)', async ({ page }) => {
  test.skip(!process.env.SHOTS, 'set SHOTS=<folder> to save them');
  await page.addInitScript(t => localStorage.setItem('timers', JSON.stringify(t)), [
    { id: 'tea', name: 'Tea', ms: 180000 }, { id: 'nap', name: 'Nap', ms: 1200000 }, { id: 'long', name: 'Second half of the late game', ms: 2700000 }]);
  for (const [width, height] of [[1280, 890], [960, 870], [640, 870], [1900, 870], [360, 640]]) {
    await page.setViewportSize({ width, height });
    await page.goto('/?timer=halftime');
    await page.screenshot({ path: `${process.env.SHOTS}/${width}.png` });
  }
});
