/** AqarPro brand guidelines v1.0 (GEM-01/03/22, change 0032): colour, type, logo, buttons, icons. */
import {expect, test, type Locator, type Page} from '@playwright/test';

const deepGreen = 'rgb(4, 33, 30)', green = 'rgb(34, 197, 94)', teal = 'rgb(14, 107, 99)';
const css = (target: Locator, name: string) => target.evaluate((el, property) => getComputedStyle(el).getPropertyValue(property), name);

/** Text under 4.5:1 (3:1 when large) on a plain background. Text over photos and gradients is left to the visual review. */
const faintText = (page: Page) => page.evaluate(() => {
  const ctx = document.createElement('canvas').getContext('2d', {willReadFrequently: true})!;
  const rgba = (value: string) => {ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = value; ctx.fillRect(0, 0, 1, 1); const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data; return [r, g, b, a / 255];};
  const light = (c: number[]) => {const [r, g, b] = c.map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b;};
  const over = (top: number[], under: number[]) => [0, 1, 2].map(i => top[i] * top[3] + under[i] * (1 - top[3]));
  const found = new Set<string>();
  for (const el of document.querySelectorAll<HTMLElement>('body *')) {
    if (![...el.childNodes].some(n => n.nodeType === 3 && n.textContent!.trim()) || !el.checkVisibility({opacityProperty: true, visibilityProperty: true})) continue;
    if (el.closest(':disabled,[aria-disabled=true],[aria-hidden=true],dialog:not([open]),.mk-skip')) continue;
    const layers: number[][] = [];
    let picture = false, faded = false;
    for (let at: HTMLElement | null = el; at; at = at.parentElement) {
      const style = getComputedStyle(at);
      if (Number(style.opacity) < 1) faded = true;
      if (style.backgroundImage !== 'none' || at !== el && [...at.children].some(c => !c.contains(el) && /absolute|fixed/.test(getComputedStyle(c).position) && (c.matches('img,picture') || c.querySelector('img')))) {picture = true; break;}
      const back = rgba(style.backgroundColor);
      if (back[3]) layers.push(back);
      if (back[3] === 1) break;
    }
    if (picture || faded) continue;
    const back = layers.reverse().reduce((under, top) => over(top, under), [255, 255, 255]);
    const style = getComputedStyle(el), text = over(rgba(style.color), back), size = parseFloat(style.fontSize);
    const [a, b] = [light(text), light(back)].sort((x, y) => y - x), ratio = (a + .05) / (b + .05);
    if (ratio < (size >= 24 || size >= 18.66 && Number(style.fontWeight) >= 700 ? 3 : 4.5)) found.add(`${ratio.toFixed(2)} ${el.tagName}.${el.className} "${el.textContent!.trim().slice(0, 30)}"`);
  }
  return [...found];
});

for (const locale of ['en', 'ar'] as const) {
  const ar = locale === 'ar', font = ar ? 'Cairo' : 'Poppins';

  test(`brand ${locale}: fonts, page title and labels`, async ({page}, info) => {
    await page.goto(`/${locale}/pricing`);
    await page.evaluate(() => document.fonts.ready);
    const title = page.locator('main h1');
    for (const text of [title, page.locator('main p').first(), page.locator('.mk-button').first()]) expect((await css(text, 'font-family')).split(',')[0]).toBe(font);
    // The family name alone proves nothing: the files must have been used.
    expect(await page.evaluate(name => [...document.fonts].some(f => f.family === name && f.status === 'loaded'), font)).toBe(true);
    expect(await css(title, 'font-size')).toBe(info.project.name === 'mobile-chromium' ? '36px' : '56px');
    expect(await css(title, 'font-weight')).toBe('700');
  });

  test(`brand ${locale}: buttons are green with deep green text, links are teal`, async ({page}) => {
    for (const [path, button] of [['', 'main .mk-primary'], ['/workspace/inventory', 'main .px-button-dark'], ['/workspace/inventory/AQ-10233/edit', '.px-button-dark:enabled']]) {
      await page.goto(`/${locale}${path}`);
      const main = page.locator(button).filter({visible: true}).first();
      await expect(main).toBeVisible();
      expect(await css(main, 'background-color'), path).toBe(green);
      expect(await css(main, 'color'), path).toBe(deepGreen);
      expect(await css(main, 'border-top-left-radius'), path).toBe('12px');
      expect((await css(main, 'font-weight')), path).toBe('600');
    }
    await page.goto(`/${locale}/solutions`);
    expect(await css(page.locator('main .mk-text-link').first(), 'color')).toBe(teal);
  });

  test(`brand ${locale}: the logo keeps its shape and its smallest size`, async ({page}) => {
    for (const path of ['', '/sign-in', '/workspace']) for (const width of [320, 430, 1024, 1440]) {
      await page.setViewportSize({width, height: 900});
      await page.goto(`/${locale}${path}`);
      if (path === '/workspace' && await page.locator('.mobile-open').isVisible()) await page.locator('.mobile-open').click();
      const logos = page.locator('.brand-logo').filter({visible: true});
      await expect(logos.first()).toBeVisible();
      for (const logo of await logos.all()) {
        await logo.scrollIntoViewIfNeeded();
        await expect.poll(() => logo.evaluate((img: HTMLImageElement) => img.naturalWidth), path).toBeGreaterThan(0);
        const box = (await logo.boundingBox())!;
        expect(box.width, path).toBeGreaterThanOrEqual(140);
        expect(Math.abs(box.width / box.height - 1275 / 380), path).toBeLessThan(.03);
      }
    }
  });

  test(`brand ${locale}: text is readable and Arabic is not letter-spaced on every kind of page`, async ({page}) => {
    test.setTimeout(90_000);
    for (const path of ['', '/pricing', '/solutions', '/integrations', '/features/ai-assistance', '/roadmap', '/contact', '/sign-in', '/register', '/workspace', '/workspace/inventory', '/workspace/inventory/AQ-10233/edit', '/workspace/publish?property=AQ-10233&goal=portals', '/workspace/leads', '/workspace/inbox?lead=LE-2101', '/workspace/hub/marketplace', '/workspace/hub/feeds', '/workspace/analytics', '/workspace/settings']) {
      await page.goto(`/${locale}${path}`);
      await expect(page.locator('h1').first()).toBeVisible();
      expect(await faintText(page), path).toEqual([]);
      expect(await page.evaluate(() => [...document.querySelectorAll('body :lang(ar):not(.auth-mono)')].filter(el => getComputedStyle(el).letterSpacing !== 'normal').map(el => el.className)), path).toEqual([]);
    }
  });
}

test('brand: share image, icons and manifest are served at their sizes', async ({page, request}) => {
  await page.goto('/en');
  const share = new URL((await page.locator('meta[property="og:image"]').getAttribute('content'))!).pathname;
  const manifest = await (await request.get('/manifest.webmanifest')).json() as {name: string; icons: {src: string; sizes: string}[]};
  expect(manifest.name).toBe('AqarPro');
  const apple = (await page.locator('link[rel="apple-touch-icon"]').getAttribute('href'))!;
  for (const [src, size] of [[share, '1200x630'], [apple, '180x180'], ...manifest.icons.map(i => [i.src, i.sizes])]) {
    const size_ = await page.evaluate(async url => {const picture = new Image(); picture.src = url; await picture.decode(); return `${picture.naturalWidth}x${picture.naturalHeight}`;}, src);
    expect(size_, src).toBe(size);
  }
});
