import {readFileSync} from 'node:fs';
import {expect, test, type Page} from '@playwright/test';

async function mountNavbar(page: Page, html: string) {
  await page.goto('/');
  await page.evaluate((markup) => {
    document.body.insertAdjacentHTML('beforeend', markup);
    window.lycoHarness!.init();
  }, html);
  return page.getByRole('navigation');
}

test('the published Vanilla Navbar opens its collapse and dropdown on mobile', async ({page}) => {
  await page.setViewportSize({width: 667, height: 375});
  const source = readFileSync(new URL(
    '../../packages/docs/src/pages/components/Navbar/examples/CollapsedExample.tsx',
    import.meta.url
  ), 'utf8');
  const html = source.match(/export const vanillaHtml\s*=\s*`([^`]*)`/)?.[1];
  if (html === undefined) throw new Error('Collapsed Navbar example is missing its Vanilla snippet');
  const navbar = await mountNavbar(page, html);

  const toggle = navbar.locator('.navbar-toggle');
  const panel = navbar.locator('.navbar-collapse');
  await expect(panel).toHaveAttribute('inert', '');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(panel).toBeVisible();
  await expect(panel).not.toHaveAttribute('inert', '');

  const trigger = navbar.getByRole('button', {name: /Rick A/});
  const menu = navbar.locator('.navbar-dropdown > .navbar-dropdown-menu');
  await trigger.click();
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await expect(menu).toBeVisible();
  await expect(menu).not.toHaveAttribute('inert', '');
  await expect(navbar.getByRole('link', {name: 'Settings'})).toBeVisible();

  await trigger.press('Escape');
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await expect(menu).toBeHidden();
  await expect(menu).toHaveAttribute('inert', '');
});

test('a responsive Vanilla Navbar keeps the desktop panel interactive and restores the mobile toggle state', async ({page}) => {
  await page.setViewportSize({width: 1100, height: 700});
  const navbar = await mountNavbar(page, `
    <nav class="navbar navbar-expand-lg">
      <div class="navbar-container">
        <button type="button" class="navbar-toggle" aria-controls="responsive-panel">Navigation</button>
        <div id="responsive-panel" class="navbar-collapse">
          <div class="navbar-collapse-inner">
            <a class="navbar-link" href="#docs">Docs</a>
            <div class="navbar-dropdown">
              <button type="button" class="navbar-link navbar-dropdown-trigger">Account</button>
              <div class="navbar-dropdown-menu">
                <a class="navbar-dropdown-item" href="#settings">Settings</a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </nav>
  `);

  const panel = navbar.locator('#responsive-panel');
  const toggle = navbar.locator('.navbar-toggle');
  const trigger = navbar.locator('.navbar-dropdown-trigger');
  const menu = navbar.locator('.navbar-dropdown-menu');
  const docs = panel.getByRole('link', {name: 'Docs'});
  await expect(toggle).toBeHidden();
  await expect(panel).not.toHaveAttribute('hidden', '');
  await expect(panel).not.toHaveAttribute('inert', '');
  await docs.focus();
  await expect(docs).toBeFocused();
  await trigger.click();
  await expect(menu).toHaveCSS('visibility', 'visible');
  await expect(menu).toHaveCSS('opacity', '1');
  await trigger.press('Escape');

  await page.setViewportSize({width: 320, height: 568});
  await expect(toggle).toBeVisible();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(panel).toHaveAttribute('inert', '');
  await toggle.click();
  await expect(panel).toBeVisible();
  await trigger.click();
  await expect(menu).toBeVisible();
  await docs.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(panel).toHaveAttribute('inert', '');
  await expect(menu).toBeHidden();
});

test('destroying a desktop Vanilla Navbar restores the authored mobile collapse state', async ({page}) => {
  await page.setViewportSize({width: 1100, height: 700});
  const navbar = await mountNavbar(page, `
    <nav class="navbar navbar-expand-lg">
      <div class="navbar-container">
        <button type="button" class="navbar-toggle" aria-expanded="false" aria-controls="restored-panel">Navigation</button>
        <div id="restored-panel" class="navbar-collapse">
          <div class="navbar-collapse-inner"><a class="navbar-link" href="#docs">Docs</a></div>
        </div>
      </div>
    </nav>
  `);

  const toggle = navbar.locator('.navbar-toggle');
  const panel = navbar.locator('#restored-panel');
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await page.evaluate(() => window.lycoHarness!.destroy());
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(panel).not.toHaveClass(/\bis-open\b/);

  await page.evaluate(() => window.lycoHarness!.init());
  await page.setViewportSize({width: 320, height: 568});
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(panel).toBeHidden();
});

test('a collapsed default Navbar stays above positioned page elements when opened', async ({page}) => {
  await page.setViewportSize({width: 375, height: 667});
  const navbar = await mountNavbar(page, `
    <div style="display: grid; grid-template-rows: 64px 1fr;">
      <nav class="navbar navbar-base" style="height: 64px;">
        <div class="navbar-container">
          <a class="navbar-brand" href="#">Brand</a>
          <button type="button" class="navbar-toggle" aria-expanded="false" aria-controls="stack-panel">
            <span></span><span></span><span></span>
          </button>
          <div id="stack-panel" class="navbar-collapse">
            <div class="navbar-collapse-inner">
              <ul class="navbar-nav">
                <li class="navbar-item"><a class="navbar-link is-active" href="#urls">My URLs</a></li>
              </ul>
            </div>
          </div>
        </div>
      </nav>
      <main style="padding: 8px;">
        <div class="card card-padding-sm">
          <div class="input-wrapper">
            <div class="input" style="z-index: 100;">
              <input class="input-field" type="text" placeholder="Paste destination URL" />
            </div>
          </div>
        </div>
      </main>
    </div>
  `);

  await navbar.locator('.navbar-toggle').click();
  const link = navbar.getByRole('link', {name: 'My URLs'});
  await expect(link).toBeVisible();

  const box = await link.boundingBox();
  if (!box) throw new Error('Expected opened navbar link to have a bounding box');
  const topHit = await page.evaluate(({x, y}) => {
    const element = document.elementFromPoint(x, y);
    return element?.closest('.navbar-link')?.textContent?.trim() ?? element?.className ?? null;
  }, {x: box.x + box.width / 2, y: box.y + box.height / 2});

  expect(topHit).toBe('My URLs');
});
