import {expect, test, type Page} from '@playwright/test';
import {readDocsExampleHtml} from '../fixtures/docs-example-html';
import {loadStaticVanillaPackage} from '../fixtures/static-vanilla-package';

async function mountReact(page: Page) {
  await page.goto('/alert-dialog.html');
}

test('the published Vanilla AlertDialog stays open on Escape and restores focus and scroll on cancel', async ({page}) => {
  await page.setViewportSize({width: 667, height: 375});
  await loadStaticVanillaPackage(page, readDocsExampleHtml('AlertDialog/examples/BasicExample'));
  const body = page.locator('body');
  const scrollBefore = await body.evaluate(element => getComputedStyle(element).overflow);

  const trigger = page.getByRole('button', {name: 'Publish Post'});
  await trigger.click();
  const dialog = page.locator('#publish-post-alert');
  await expect(dialog).toHaveAttribute('open', '');
  await page.keyboard.press('Escape');
  // Native dialog cancellation and close are dispatched asynchronously.
  await expect(dialog.locator('button').first()).toBeFocused();
  await expect(dialog).toHaveAttribute('open', '');
  await expect(dialog).toHaveAccessibleName('Publish this article?');
  await expect(dialog).toHaveAccessibleDescription(/This will make the article visible/);
  await expect(body).toHaveCSS('overflow', 'hidden');

  await dialog.getByRole('button', {name: 'Cancel'}).click();
  await expect(dialog).toBeHidden();
  await expect(body).toHaveCSS('overflow', scrollBefore);
  await expect(trigger).toBeFocused();
});

test('native Vanilla dialog close releases the controller and permits reopening', async ({page}) => {
  await loadStaticVanillaPackage(page, `
    <button id="open-native-modal" type="button" data-lyco-toggle="modal" data-lyco-target="#native-modal">Open native modal</button>
    <dialog id="native-modal" class="modal" aria-label="Native modal">
      <div class="modal-dialog"><div class="modal-content">
        <form method="dialog"><button value="done">Finish</button></form>
      </div></div>
    </dialog>`);
  const dialog = page.locator('#native-modal');
  const trigger = page.locator('#open-native-modal');
  const body = page.locator('body');
  const scrollBefore = await body.evaluate(element => getComputedStyle(element).overflow);
  await trigger.click();
  await dialog.getByRole('button', {name: 'Finish'}).click();
  await expect(dialog).toBeHidden();
  await expect(body).toHaveCSS('overflow', scrollBefore);
  await expect(trigger).toBeFocused();

  await trigger.click();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(body).toHaveCSS('overflow', scrollBefore);
  await expect(trigger).toBeFocused();
});

test('React AlertDialog names the modal, focuses cancel and composes its slotted action once', async ({page}) => {
  await mountReact(page);
  const trigger = page.getByRole('button', {name: 'Open React alert'});
  await expect(trigger).toHaveAttribute('type', 'button');
  await trigger.click();
  await expect(page.getByTestId('trigger-result')).toHaveText('1,1,true,0');
  const dialog = page.getByRole('alertdialog');
  await expect(dialog.locator('button button')).toHaveCount(0);
  await expect(dialog).toHaveAccessibleName('Publish this update?');
  await expect(dialog).toHaveAccessibleDescription('Subscribers will be notified.');
  await expect(dialog).toHaveAttribute('aria-labelledby', 'react-alert-title');
  await expect(dialog.getByRole('button', {name: 'Cancel update'})).toBeFocused();

  await page.keyboard.press('Escape');
  const action = dialog.getByRole('button', {name: 'Publish update'});
  await expect(action).toHaveAttribute('type', 'button');
  await action.click();
  await expect(page.getByTestId('alert-result')).toHaveText('1,1,1,true');
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();
});

test('a controlled React Modal requests closure only once for Escape', async ({page}) => {
  await mountReact(page);
  await page.getByRole('button', {name: 'Open React modal'}).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('escape-requests')).toHaveText('1');
  await expect(page.getByRole('dialog', {name: 'Controlled modal'})).toBeVisible();
  await page.getByRole('button', {name: 'Close React modal'}).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('an open React AlertDialog keeps its accessible name and description after content replacement', async ({page}) => {
  await mountReact(page);
  await page.getByRole('button', {name: 'Open React alert'}).click();
  const dialog = page.getByRole('alertdialog');
  await expect(dialog).toHaveAccessibleName('Publish this update?');
  await dialog.getByRole('button', {name: 'Revise update'}).click();
  await expect(dialog).toHaveAccessibleName('Publish the revised update?');
  await expect(dialog).toHaveAccessibleDescription('All subscribers will be notified.');
});
