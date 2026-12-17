import {readFileSync} from 'node:fs';
import {expect, test, type Page} from '@playwright/test';
import type {PickerFixtureOptions} from '../fixtures/pickers';

async function initializeVanillaExample(page: Page, html: string) {
  await page.goto('/');
  const initializationError = await page.evaluate((markup) => {
    document.body.insertAdjacentHTML('beforeend', markup);
    try {
      window.lycoHarness!.init();
      return null;
    } catch (error) {
      return String(error);
    }
  }, html);
  expect(initializationError).toBeNull();
}

async function initializeReactPickers(page: Page, options?: PickerFixtureOptions) {
  await page.goto('/');
  await page.evaluate(async ({url, options}) => {
    const {mountPickerFixture} = await import(url);
    mountPickerFixture(options);
  }, {url: '/pickers.tsx', options});
}

async function suppressNativePickerSupport(page: Page, types: string[]) {
  await page.addInitScript((unsupported) => {
    const descriptor = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'type')!;
    Object.defineProperty(HTMLInputElement.prototype, 'type', {
      ...descriptor,
      get() {
        const type = descriptor.get!.call(this);
        return unsupported.includes(type) ? 'text' : type;
      },
    });
  }, types);
}

function readPickerExample(name: string) {
  const example = readFileSync(new URL(
    `../../packages/docs/src/pages/components/DateTimePicker/examples/${name}.tsx`,
    import.meta.url
  ), 'utf8');
  const html = example.match(/export const vanillaHtml\s*=\s*`([^`]*)`/)?.[1];
  if (html === undefined) throw new Error(`${name} is missing its Vanilla snippet`);
  return html;
}

test('the published Vanilla DateTimePicker example initializes its input', async ({page}) => {
  await initializeVanillaExample(page, readPickerExample('DateTimePickerLayoutExample'));

  const input = page.getByLabel('Select date and time');
  await expect(input).toHaveAttribute('aria-haspopup', 'dialog');
  await input.press('Enter');
  await expect(page.getByRole('dialog', {name: 'Date and time picker'}).getByRole('button', {name: 'Apply'})).toBeVisible();
});

test('desktop React and Vanilla date pickers render matching calendar and trigger styles', async ({page}) => {
  await page.setViewportSize({width: 1100, height: 800});
  await page.clock.setFixedTime(new Date(2026, 2, 10, 12));
  await initializeVanillaExample(page, '<input type="date" aria-label="HTML date" value="2026-03-10" data-lyco-datepicker>');
  await page.evaluate(async () => {
    const url = '/pickers.tsx';
    const {mountPickerFixture} = await import(url);
    mountPickerFixture();
  });
  const html = page.getByLabel('HTML date');
  const react = page.locator('#react-picker-form input[placeholder="Date"]');
  const triggerIcon = (field: typeof html) => field.locator('..').locator('.datepicker-icon svg');
  await expect(triggerIcon(html)).toHaveCSS('width', '16px');
  await expect(triggerIcon(react)).toHaveCSS('width', '16px');

  const readCalendar = async (field: typeof html) => {
    await field.press('Enter');
    const dialog = page.getByRole('dialog', {name: 'Date picker calendar'});
    await expect(dialog.getByRole('button', {name: 'Previous month'}).locator('svg')).toHaveCSS('width', '16px');
    const day = dialog.locator('.is-today[aria-selected="true"]');
    await expect(day).toHaveText('10');
    const appearance = await day.evaluate(node => {
      const style = getComputedStyle(node);
      const marker = getComputedStyle(node, '::after');
      return {font: style.fontFamily, color: style.color, background: style.backgroundColor, marker: marker.content};
    });
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    return appearance;
  };
  const htmlAppearance = await readCalendar(html);
  expect(await readCalendar(react)).toEqual(htmlAppearance);
});

test('Vanilla startup skips non-HTML-input DateTimePicker targets and initializes the rest of the page', async ({page}) => {
  await initializeVanillaExample(page, `
    <div data-lyco-datetimepicker><input type="datetime-local"></div>
    <svg><input data-lyco-datetimepicker></input></svg>
    ${readPickerExample('DateTimePickerLayoutExample')}
    <section id="startup-carousel" class="carousel" data-lyco-carousel>
      <article class="carousel-slide">One</article>
      <article class="carousel-slide">Two</article>
    </section>
    <label id="startup-upload" class="fileupload">
      Upload a file
      <input type="file">
    </label>
  `);

  await expect(page.getByLabel('Select date and time')).toHaveAttribute('aria-haspopup', 'dialog');
  await expect(page.locator('#startup-carousel .carousel-arrow-next')).toBeEnabled();
  const dropzone = page.locator('#startup-upload');
  await dropzone.dispatchEvent('dragenter');
  await expect(dropzone).toHaveClass(/\bis-drag-active\b/);
});

test('published Vanilla date and time examples initialize labeled native inputs', async ({page}) => {
  const examples = [
    {file: 'BasicDatePickerExample', label: 'Select date', type: 'date'},
    {file: 'FormattingExample', label: 'Select date', type: 'date'},
    {file: 'TimePicker24Example', label: 'Select time', type: 'time', columns: 2},
    {file: 'TimePicker12Example', label: 'Select time', type: 'time', columns: 3},
  ];

  for (const {file, label, type, columns} of examples) {
    await initializeVanillaExample(page, readPickerExample(file));
    const input = page.getByLabel(label, {exact: true});
    await expect(input).toHaveAttribute('type', type);
    await expect(input).toHaveAttribute(`data-lyco-${type}picker`);
    await expect(input).toHaveAttribute('aria-haspopup', 'dialog');
    await input.press('Enter');
    const dialog = page.getByRole('dialog', {name: type === 'date' ? 'Date picker calendar' : 'Time picker'});
    await expect(dialog).toBeVisible();
    if (columns) await expect(dialog.getByRole('listbox')).toHaveCount(columns);
  }
});

test('the published Vanilla date constraints apply to the picker and the submitted field', async ({page}) => {
  await initializeVanillaExample(page, `<form id="date-constraints">${readPickerExample('MinMaxExample')}</form>`);
  const input = page.getByLabel('Select a date in September 2026');
  await expect(input).toHaveAttribute('min', '2026-09-01');
  await expect(input).toHaveAttribute('max', '2026-09-30');
  await input.press('Enter');
  const calendar = page.getByRole('dialog', {name: 'Date picker calendar'});
  await expect(calendar.getByRole('gridcell', {name: '31', exact: true})).toBeDisabled();
  await calendar.getByRole('gridcell', {name: '20', exact: true}).click();
  await expect(calendar).toBeHidden();
  await expect(input).toHaveValue('2026-09-20');
  const fields = await page.locator('form#date-constraints').evaluate((form: HTMLFormElement) => [...new FormData(form)]);
  expect(fields).toEqual([['date', '2026-09-20']]);
});

test('Vanilla DatePicker and TimePicker ignore non-input and incompatible targets', async ({page}) => {
  const markup = ['date', 'time'].map((type) => `
    <div data-bad-picker data-lyco-${type}picker><input type="${type}"></div>
    <svg><input data-bad-picker data-lyco-${type}picker></input></svg>
    <input data-bad-picker type="file" data-lyco-${type}picker>
    <input data-bad-picker type="number" data-lyco-${type}picker>
    <input id="${type}-native" type="${type}" data-lyco-${type}picker>
    <input id="${type}-text" type="text" data-lyco-${type}picker>
  `).join('');
  await initializeVanillaExample(page, markup);

  await expect(page.locator('[data-bad-picker][aria-haspopup]')).toHaveCount(0);
  await expect(page.locator('.datepicker-popover')).toHaveCount(4);
  for (const id of ['date-native', 'date-text', 'time-native', 'time-text']) {
    await expect(page.locator(`#${id}`)).toHaveAttribute('aria-haspopup', 'dialog');
  }
});

test('Vanilla pickers respect the disabled state of a parent fieldset before and after opening', async ({page}) => {
  await initializeVanillaExample(page, `<fieldset disabled>
    <input name="date" type="date" value="2026-09-15" data-lyco-datepicker>
    <input name="time" type="time" value="09:30" data-lyco-timepicker>
    <output>0</output>
  </fieldset>`);
  const fieldset = page.locator('fieldset');
  await fieldset.evaluate((element) => {
    const output = element.querySelector('output')!;
    element.addEventListener('lyco:picker-change', () => { output.value = String(Number(output.value) + 1); });
  });

  for (const [name, value] of [['date', '2026-09-15'], ['time', '09:30']]) {
    const input = fieldset.locator(`input[name="${name}"]`);
    const chevron = input.locator('..').locator('.datepicker-chevron');
    const dialog = page.getByRole('dialog', {name: name === 'date' ? 'Date picker calendar' : 'Time picker'});
    await expect(input).toBeDisabled();
    await chevron.click();
    await expect(input).toHaveAttribute('aria-expanded', 'false');

    await fieldset.evaluate((element: HTMLFieldSetElement) => { element.disabled = false; });
    await chevron.click();
    await expect(dialog).toBeVisible();
    await fieldset.evaluate((element: HTMLFieldSetElement) => { element.disabled = true; });
    const selection = name === 'date'
      ? dialog.getByRole('gridcell', {name: '20', exact: true})
      : dialog.getByRole('listbox', {name: 'Hours'}).getByRole('option', {name: '11', exact: true});
    await selection.click();
    await expect(dialog).toBeHidden();
    await expect(input).toHaveValue(value);
  }
  await expect(fieldset.locator('output')).toHaveText('0');
});

test('real Vanilla pickers build desktop popovers, preserve form identity, and restore native inputs', async ({page}) => {
  await page.goto('/');
  await page.evaluate(() => {
    document.body.insertAdjacentHTML('beforeend', `<form id="picker-form">
      <input id="date" type="date" name="date" value="2026-03-10" min="2026-03-01" data-lyco-datepicker>
      <input id="time" type="time" name="time" value="09:30" data-lyco-timepicker data-use-12-hour="true">
      <input id="when" type="datetime-local" name="when" value="2026-03-10T09:30" data-lyco-datetimepicker>
    </form>`);
    window.lycoHarness?.init();
  });

  const date = page.locator('#date');
  await expect(date).toHaveAttribute('name', 'date');
  await expect(date).toHaveAttribute('aria-haspopup', 'dialog');
  await date.click();
  await expect(page.locator('.datepicker-popover[aria-label="Date picker calendar"]')).toBeVisible();
  await expect(page.locator('.datepicker-popover[aria-label="Date picker calendar"] .datepicker-cal-grid [role="gridcell"]')).toHaveCount(42);
  await date.press('Escape');
  await expect(page.locator('.datepicker-popover[aria-label="Date picker calendar"]')).toBeHidden();

  await page.locator('#time').click();
  await expect(page.locator('.datepicker-popover[aria-label="Time picker"] .datepicker-time-col')).toHaveCount(3);
  await page.locator('#when').click();
  await expect(page.locator('.datepicker-popover[aria-label="Date and time picker"] .datepicker-btn-primary')).toHaveText('Apply');

  await page.evaluate(() => window.lycoHarness?.destroy());
  await expect(date).toHaveAttribute('type', 'date');
  await expect(page.locator('#time')).toHaveAttribute('type', 'time');
  await expect(page.locator('#when')).toHaveAttribute('type', 'datetime-local');
});

test('destroy restores adjacent Vanilla picker inputs in their current order', async ({page}) => {
  await initializeVanillaExample(page, [
    '<form id="adjacent-pickers">',
    '<input name="date" type="date" data-lyco-datepicker>',
    '<input name="time" type="time" data-lyco-timepicker>',
    '<input name="when" type="datetime-local" data-lyco-datetimepicker>',
    '</form>',
  ].join(''));

  const pickerPopovers = page.locator('.datepicker-popover');
  await expect(pickerPopovers).toHaveCount(3);
  const form = page.locator('#adjacent-pickers');
  const restored = await form.evaluate((element) => {
    const [date, time, dateTime] = element.querySelectorAll('input');
    element.insertBefore(time.closest('.datepicker')!, date.closest('.datepicker'));

    window.lycoHarness!.destroy();
    window.lycoHarness!.destroy();

    return {
      originalInputs: [time, date, dateTime].every((input, index) => element.children[index] === input),
      fields: [...element.children].map((input) => [input.getAttribute('name'), input.getAttribute('type')]),
    };
  });

  expect(restored).toEqual({
    originalInputs: true,
    fields: [['time', 'time'], ['date', 'date'], ['when', 'datetime-local']],
  });
  await expect(pickerPopovers).toHaveCount(0);
});

test('the Vanilla picker stays anchored across scroll and resize and dismisses on outside click', async ({page}) => {
  await page.setViewportSize({width: 1000, height: 650});
  await initializeVanillaExample(page, `
    <div style="height:1500px"></div>
    <div style="position:absolute;top:550px;right:20px;width:180px">
      <input name="edge" type="text" value="2026-12-31" data-lyco-datepicker>
    </div>
    <button style="position:fixed;top:12px;left:12px">Outside</button>
  `);
  const input = page.locator('input[name="edge"]');
  const trigger = input.locator('..');
  const dialog = page.getByRole('dialog', {name: 'Date picker calendar'});
  await input.click();

  await expect.poll(async () => {
    const [field, popup] = await Promise.all([trigger.boundingBox(), dialog.boundingBox()]);
    return !!field && !!popup && popup.y + popup.height <= field.y && popup.x + popup.width <= 1000;
  }).toBe(true);

  await page.evaluate(() => window.scrollTo(0, 480));
  await expect.poll(async () => {
    const [field, popup] = await Promise.all([trigger.boundingBox(), dialog.boundingBox()]);
    return !!field && !!popup && popup.y >= field.y + field.height && popup.y + popup.height <= 650;
  }).toBe(true);

  await page.setViewportSize({width: 850, height: 220});
  await expect.poll(async () => {
    const popup = await dialog.boundingBox();
    return !!popup && popup.x >= 0 && popup.y >= 0 && popup.x + popup.width <= 850 && popup.y + popup.height <= 220;
  }).toBe(true);

  await page.evaluate(() => {
    const visual = Object.assign(new EventTarget(), {offsetLeft: 570, offsetTop: 0, width: 240, height: 220});
    Object.defineProperty(window, 'visualViewport', {value: visual});
    window.dispatchEvent(new Event('resize'));
  });
  await expect.poll(async () => {
    const popup = await dialog.boundingBox();
    return !!popup && popup.x >= 570 && popup.x + popup.width <= 810;
  }).toBe(true);

  await page.evaluate(() => {
    Object.assign(window.visualViewport!, {offsetLeft: 0, width: 850});
    window.dispatchEvent(new Event('resize'));
  });
  await expect.poll(async () => {
    const popup = await dialog.boundingBox();
    return !!popup && popup.width >= 280 && popup.x + popup.width <= 850;
  }).toBe(true);

  await page.getByRole('button', {name: 'Outside'}).click();
  await expect(dialog).toBeHidden();
  await expect(input).toHaveAttribute('aria-expanded', 'false');
});

test('Vanilla pickers have distinct dialog IDs and restore keyboard focus on Escape', async ({page}) => {
  await initializeVanillaExample(page, `
    <div id="date-picker-popover"></div>
    <div id="authored-popover"></div>
    <input name="first" type="text" value="2026-09-15" data-lyco-datepicker>
    <input name="second" type="text" value="2026-09-16" data-lyco-datepicker>
    <input id="authored" type="text" data-lyco-datepicker>
    <button>Next field</button>
  `);
  const inputs = page.locator('input[data-lyco-datepicker]');
  const ids = await inputs.evaluateAll((fields) => fields.map((field) => field.getAttribute('aria-controls')));
  expect(new Set(ids).size).toBe(3);
  for (const id of ids) {
    const dialog = page.locator(`[id="${id}"]`);
    await expect(dialog).toHaveCount(1);
    await expect(dialog).toHaveAttribute('role', 'dialog');
  }

  const input = inputs.first();
  await input.press('Enter');
  const dialog = page.getByRole('dialog', {name: 'Date picker calendar'});
  await expect(dialog.getByRole('gridcell', {selected: true})).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(input).toBeFocused();

  await input.press('Enter');
  const next = page.getByRole('button', {name: 'Next field'});
  await next.focus();
  await expect(dialog).toBeHidden();
  await expect(next).toBeFocused();
  await page.evaluate(() => window.lycoHarness!.destroy());
  await expect(inputs.first()).not.toHaveAttribute('aria-controls');
  await expect(page.locator('.datepicker-popover')).toHaveCount(0);
});

test('Vanilla picker keyboard traversal returns to the position of the field in the form', async ({page}) => {
  await initializeVanillaExample(page, `
    <input name="before" type="text">
    <input name="time" type="text" value="09:30" data-lyco-timepicker>
    <input name="after" type="text">
  `);
  const input = page.locator('input[name="time"]');
  const dialog = page.getByRole('dialog', {name: 'Time picker', exact: true});
  await input.click();
  await page.keyboard.press('Tab');
  await expect(dialog.getByRole('listbox', {name: 'Hours'})).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(dialog.getByRole('listbox', {name: 'Minutes'})).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.locator('input[name="after"]')).toBeFocused();
  await expect(dialog).toBeHidden();

  await input.press('Alt+ArrowDown');
  await expect(dialog.getByRole('listbox', {name: 'Hours'})).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(input).toBeFocused();
  await expect(dialog).toBeHidden();
  await page.keyboard.press('Shift+Tab');
  await expect(page.locator('input[name="before"]')).toBeFocused();
});

test('the Vanilla calendar navigates across years and respects constraints on keyboard selection', async ({page}) => {
  await initializeVanillaExample(page, `
    <input name="date" type="text" value="2026-12-31" min="2026-12-28" max="2027-01-10" data-lyco-datepicker>
  `);
  const input = page.locator('input[name="date"]');
  const dialog = page.getByRole('dialog', {name: 'Date picker calendar'});
  await input.press('Enter');
  await expect(dialog.getByRole('gridcell', {selected: true})).toBeFocused();
  await page.keyboard.press('ArrowRight');
  const january = dialog.getByRole('grid', {name: 'January 2027'});
  await expect(january.getByRole('gridcell', {name: '1', exact: true}).and(january.locator(':not(.is-outside)'))).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('End');
  const lastAllowed = dialog.getByRole('gridcell', {name: '10', exact: true});
  await expect(lastAllowed).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(lastAllowed).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(input).toHaveValue('2027-01-10');
  await expect(input).toBeFocused();
});

test('Vanilla time wheels support keyboard selection and preserve focus when redrawn', async ({page}) => {
  await initializeVanillaExample(page, `
    <input name="time" type="text" value="11:59" data-lyco-timepicker data-use-12-hour="true">
    <input name="when" type="text" value="2026-12-31T09:30" data-lyco-datetimepicker>
  `);
  const time = page.locator('input[name="time"]');
  const timeDialog = page.getByRole('dialog', {name: 'Time picker', exact: true});
  await time.press('Enter');
  const hours = timeDialog.getByRole('listbox', {name: 'Hours'});
  await expect(hours).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(hours).toBeFocused();
  const activeHour = await hours.getAttribute('aria-activedescendant');
  await expect(hours.getByRole('option', {name: '12', selected: true})).toHaveAttribute('id', activeHour!);
  await page.keyboard.press('Tab');
  await expect(timeDialog.getByRole('listbox', {name: 'Minutes'})).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Tab');
  await expect(timeDialog.getByRole('listbox', {name: 'AM/PM'})).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(time).toHaveValue('12:00');
  await page.keyboard.press('Escape');
  await expect(time).toBeFocused();

  const dateTime = page.locator('input[name="when"]');
  const dateTimeDialog = page.getByRole('dialog', {name: 'Date and time picker'});
  await dateTime.press('Enter');
  await page.keyboard.press('ArrowRight');
  const january = dateTimeDialog.getByRole('grid', {name: 'January 2027'});
  await expect(january.getByRole('gridcell', {name: '1', exact: true}).and(january.locator(':not(.is-outside)'))).toBeFocused();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  const dateTimeHours = dateTimeDialog.getByRole('listbox', {name: 'Hours'});
  await expect(dateTimeHours).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(dateTimeHours).toBeFocused();
  await expect(dateTime).toHaveValue('2026-12-31T09:30');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await expect(dateTimeDialog.getByRole('button', {name: 'Apply'})).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(dateTime).toHaveValue('2027-01-01T10:30');
  await expect(dateTime).toBeFocused();

  await dateTime.press('Enter');
  await page.keyboard.press('PageDown');
  await expect(dateTimeDialog.getByRole('grid', {name: 'February 2027'})).toBeVisible();
  await dateTimeDialog.getByRole('button', {name: 'Apply'}).press('Enter');
  await expect(dateTime).toHaveValue('2027-01-01T10:30');
});

test('Vanilla picker popups reflect manual edits and the latest input value on reopening', async ({page}) => {
  await initializeVanillaExample(page, `
    <input name="date" type="text" value="2026-03-10" max="2027-10-25" data-lyco-datepicker>
    <input name="time" type="text" value="09:30" data-lyco-timepicker>
    <input name="when" type="text" value="2026-03-10T09:30" data-lyco-datetimepicker>
  `);
  const date = page.locator('input[name="date"]');
  const time = page.locator('input[name="time"]');
  const dateTime = page.locator('input[name="when"]');
  for (const [input, value] of [[date, '2027-06-21'], [time, '02:45 PM'], [dateTime, '2027-06-21T18:05']] as const) {
    await input.fill(value);
    await input.press('Tab');
  }
  await expect(time).toHaveValue('14:45');

  await date.press('Alt+ArrowDown');
  const calendar = page.getByRole('dialog', {name: 'Date picker calendar'}).getByRole('grid', {name: 'June 2027'});
  await expect(calendar.getByRole('gridcell', {selected: true})).toHaveText('21');
  await page.keyboard.press('Escape');
  await date.evaluate((input: HTMLInputElement) => { input.value = '2027-10-08'; });
  await date.press('Alt+ArrowDown');
  await expect(page.getByRole('grid', {name: 'October 2027'}).getByRole('gridcell', {selected: true})).toHaveText('8');
  await page.keyboard.press('Escape');
  await date.click();
  await date.fill('2027-10-19');
  const october = page.getByRole('grid', {name: 'October 2027'});
  await expect(october.getByRole('gridcell', {selected: true})).toHaveText('19');
  await october.getByRole('gridcell', {name: '20', exact: true}).click();
  await expect(date).toHaveValue('2027-10-20');
  await expect(october).toBeHidden();
  await date.click();
  await date.fill('2027-10-29');
  await expect(october.getByRole('gridcell', {selected: true})).toHaveText('25');
  await date.press('Tab');
  await expect(date).toHaveValue('2027-10-25');
  await expect(october.getByRole('gridcell', {selected: true})).toBeFocused();
  await page.keyboard.press('Escape');

  await time.press('Alt+ArrowDown');
  const timeDialog = page.getByRole('dialog', {name: 'Time picker', exact: true});
  await expect(timeDialog.getByRole('listbox', {name: 'Hours'}).getByRole('option', {selected: true})).toHaveText('14');
  await expect(timeDialog.getByRole('listbox', {name: 'Minutes'}).getByRole('option', {selected: true})).toHaveText('45');
  await time.evaluate((input: HTMLInputElement) => {
    input.value = '17:20';
    input.dispatchEvent(new Event('change', {bubbles: true}));
  });
  await expect(timeDialog.getByRole('listbox', {name: 'Hours'})).toBeFocused();
  await expect(timeDialog.getByRole('listbox', {name: 'Hours'}).getByRole('option', {selected: true})).toHaveText('17');
  await page.keyboard.press('Escape');

  await dateTime.press('Alt+ArrowDown');
  const dateTimeDialog = page.getByRole('dialog', {name: 'Date and time picker'});
  await expect(dateTimeDialog.getByRole('grid', {name: 'June 2027'}).getByRole('gridcell', {selected: true})).toHaveText('21');
  await expect(dateTimeDialog.getByRole('listbox', {name: 'Hours'}).getByRole('option', {selected: true})).toHaveText('18');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Escape');
  await dateTime.press('Alt+ArrowDown');
  await expect(dateTimeDialog.getByRole('gridcell', {selected: true})).toHaveText('21');
  await expect(dateTimeDialog.getByRole('listbox', {name: 'Hours'}).getByRole('option', {selected: true})).toHaveText('18');
  await dateTimeDialog.getByRole('button', {name: 'Apply'}).press('Enter');
  await expect(dateTime).toHaveValue('2027-06-21T18:05');
});

test('Vanilla picker reset restores values, validity and draft state only when the form resets', async ({page}) => {
  await initializeVanillaExample(page, `
    <form id="reset-pickers">
      <input name="date" type="text" value="2026-03-10" data-lyco-datepicker>
      <input name="time" type="text" value="09:30" data-lyco-timepicker>
      <output data-picker-events></output>
    </form>
    <input name="when" form="reset-pickers" type="text" value="2026-03-10T09:30" data-lyco-datetimepicker>
  `);
  const form = page.locator('#reset-pickers');
  const date = page.locator('input[name="date"]');
  const time = page.locator('input[name="time"]');
  const dateTime = page.locator('input[name="when"]');
  await date.fill('invalid');
  await date.press('Tab');
  await expect(date).toHaveAttribute('aria-invalid', 'true');
  await time.fill('15:45');
  await time.press('Tab');
  await dateTime.fill('2027-06-21T18:05');
  await dateTime.press('Tab');
  await dateTime.press('Alt+ArrowDown');
  const dialog = page.getByRole('dialog', {name: 'Date and time picker'});
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');

  await form.evaluate(async (element: HTMLFormElement) => {
    element.addEventListener('reset', event => event.preventDefault(), {once: true});
    element.reset();
    await new Promise(resolve => setTimeout(resolve, 0));
  });
  await expect(dialog.getByRole('gridcell', {selected: true})).toHaveText('22');
  await expect(dateTime).toHaveValue('2027-06-21T18:05');

  await form.evaluate(async (element: HTMLFormElement) => {
    const output = element.querySelector('output')!;
    for (const name of ['input', 'change', 'lyco:picker-change']) {
      document.addEventListener(name, () => { output.textContent += name; });
    }
    element.reset();
    await new Promise(resolve => setTimeout(resolve, 0));
  });
  await expect(dialog).toBeHidden();
  await expect(date).toHaveValue('2026-03-10');
  await expect(time).toHaveValue('09:30');
  await expect(dateTime).toHaveValue('2026-03-10T09:30');
  expect(await form.evaluate((element: HTMLFormElement) => element.checkValidity())).toBe(true);
  await expect(form.locator('output')).toHaveText('');
  await dateTime.press('Alt+ArrowDown');
  await expect(dialog.getByRole('grid', {name: 'March 2026'}).getByRole('gridcell', {selected: true})).toHaveText('10');
  await expect(dialog.getByRole('listbox', {name: 'Hours'}).getByRole('option', {selected: true})).toHaveText('09');
  await dialog.getByRole('button', {name: 'Apply'}).press('Enter');
  await expect(dateTime).toHaveValue('2026-03-10T09:30');
  await expect(form.locator('output')).toHaveText('');

  await form.evaluate(async (element: HTMLFormElement) => {
    element.reset();
    element.ownerDocument.querySelector<HTMLInputElement>('input[name="when"]')!.click();
    await new Promise(resolve => setTimeout(resolve, 0));
  });
  await expect(dialog.getByRole('gridcell', {selected: true})).toHaveText('10');
  await expect(form.locator('output')).toHaveText('');
});

test('Vanilla picker commits notify form listeners exactly once with the confirmed value', async ({page}) => {
  await initializeVanillaExample(page, `
    <form id="picker-commits">
      <input name="date" type="text" value="2026-03-10" data-lyco-datepicker>
      <input name="time" type="text" value="09:30" data-lyco-timepicker>
      <input name="when" type="text" value="2026-03-10T09:30" data-lyco-datetimepicker>
      <ol></ol>
    </form>
  `);
  const form = page.locator('#picker-commits');
  await form.evaluate((element) => {
    const log = element.querySelector('ol')!;
    for (const name of ['input', 'change', 'lyco:picker-change']) {
      element.addEventListener(name, (event) => {
        if (!(event.target instanceof HTMLInputElement)) return;
        const row = document.createElement('li');
        const detail = event instanceof CustomEvent ? ':' + event.detail.kind + ':' + event.detail.value : '';
        row.textContent = [event.type, event.target.name, event.target.value].join(':') + detail;
        log.append(row);
      });
    }
  });
  const events = form.locator('li');
  const date = page.locator('input[name="date"]');
  await date.press('Alt+ArrowDown');
  await page.keyboard.press('Enter');
  await expect(events).toHaveCount(0);
  await date.press('Alt+ArrowDown');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await expect(events).toHaveCount(3);

  const time = page.locator('input[name="time"]');
  await time.press('Alt+ArrowDown');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Escape');
  await expect(events).toHaveCount(6);

  const dateTime = page.locator('input[name="when"]');
  await dateTime.press('Alt+ArrowDown');
  const dialog = page.getByRole('dialog', {name: 'Date and time picker'});
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await expect(events).toHaveCount(6);
  await dialog.getByRole('button', {name: 'Apply'}).press('Enter');
  await expect(events).toHaveText([
    'input:date:2026-03-11', 'change:date:2026-03-11', 'lyco:picker-change:date:2026-03-11:date:2026-03-11',
    'input:time:10:30', 'change:time:10:30', 'lyco:picker-change:time:10:30:time:10:30',
    'input:when:2026-03-11T09:30', 'change:when:2026-03-11T09:30',
    'lyco:picker-change:when:2026-03-11T09:30:datetime:2026-03-11T09:30',
  ]);

  await time.fill('02:45 PM');
  await time.press('Tab');
  await expect(events).toHaveCount(12);
  await expect(events.nth(9)).toHaveText('input:time:02:45 PM');
  await expect(events.nth(10)).toHaveText('lyco:picker-change:time:14:45:time:14:45');
  await expect(events.nth(11)).toHaveText('change:time:14:45');
});

test('Vanilla time pickers preserve native seconds and milliseconds when selecting hours', async ({page}) => {
  await initializeVanillaExample(page, `
    <input name="time" type="time" step="0.001" value="09:30:45.125" data-lyco-timepicker>
    <input name="when" type="datetime-local" step="0.001" value="2026-03-10T09:30:45.125" data-lyco-datetimepicker>
  `);
  const time = page.locator('input[name="time"]');
  await time.press('Alt+ArrowDown');
  const timeHours = page.getByRole('dialog', {name: 'Time picker', exact: true}).getByRole('listbox', {name: 'Hours'});
  await expect(timeHours.getByRole('option', {selected: true})).toHaveText('09');
  await page.keyboard.press('ArrowDown');
  await expect(time).toHaveValue('10:30:45.125');
  await page.keyboard.press('Escape');

  const dateTime = page.locator('input[name="when"]');
  await dateTime.press('Alt+ArrowDown');
  const dialog = page.getByRole('dialog', {name: 'Date and time picker'});
  await expect(dialog.getByRole('gridcell', {selected: true})).toHaveText('10');
  await dialog.getByRole('button', {name: 'Apply'}).press('Enter');
  await expect(dateTime).toHaveValue('2026-03-10T09:30:45.125');
  await dateTime.press('Alt+ArrowDown');
  await page.keyboard.press('Tab');
  await page.keyboard.press('ArrowDown');
  await dialog.getByRole('button', {name: 'Apply'}).press('Enter');
  await expect(dateTime).toHaveValue('2026-03-10T10:30:45.125');
});

test('React pickers accept the dates and times displayed by the locale formatter', async ({page}) => {
  await page.setViewportSize({width: 1000, height: 700});
  const cases = [
    {locale: 'it-IT', dateFormat: 'medium', use12Hour: false},
    {locale: 'ar-EG', dateFormat: 'short', use12Hour: true},
    {locale: 'ja-JP', dateFormat: 'long', use12Hour: true},
  ] as const;

  for (const options of cases) {
    await test.step(options.locale, async () => {
      await initializeReactPickers(page, options);
      const formatted = await page.evaluate(({locale, dateFormat, use12Hour}) => {
        const value = new Date(2024, 0, 15, 0, 30);
        const date = new Intl.DateTimeFormat(locale, {dateStyle: dateFormat}).format(value);
        const time = new Intl.DateTimeFormat(locale, {hour: 'numeric', minute: '2-digit', hour12: use12Hour}).format(value);
        return {date, dateTime: `${date} ${time}`};
      }, options);

      const date = page.getByPlaceholder('Date', {exact: true});
      await date.fill(formatted.date);
      await date.press('Enter');
      await expect(date).toHaveAttribute('aria-invalid', 'false');
      await expect(date).toHaveValue(formatted.date);

      const dateTime = page.getByPlaceholder('Date and time', {exact: true});
      await dateTime.fill(formatted.dateTime);
      await dateTime.press('Enter');
      await expect(dateTime).toHaveAttribute('aria-invalid', 'false');
      await expect(dateTime).toHaveValue(formatted.dateTime);
    });
  }
});

test('React pickers can be opened and used entirely from the keyboard', async ({page}) => {
  await initializeReactPickers(page);

  const date = page.getByPlaceholder('Date', {exact: true});
  await date.press('Alt+ArrowDown');
  const calendar = page.getByRole('dialog', {name: 'Date picker calendar'}).getByRole('grid');
  await expect(calendar).toBeFocused();
  await page.keyboard.press('ArrowRight');
  const activeDay = await calendar.getAttribute('aria-activedescendant');
  await expect(calendar.getByRole('gridcell', {name: '11', exact: true})).toHaveAttribute('id', activeDay!);
  await page.keyboard.press('Enter');
  await expect(date).toHaveValue('2026-03-11');
  await expect(date).toBeFocused();

  const time = page.getByPlaceholder('Time', {exact: true});
  await time.press('Alt+ArrowDown');
  const timeDialog = page.getByRole('dialog', {name: 'Time picker', exact: true});
  await expect(timeDialog.getByRole('listbox', {name: 'Hours'})).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(time).toHaveValue('10:30');
  await page.keyboard.press('Escape');
  await expect(time).toBeFocused();
  await expect(timeDialog).toBeHidden();

  const dateTime = page.getByPlaceholder('Date and time', {exact: true});
  await dateTime.press('Alt+ArrowDown');
  const dateTimeDialog = page.getByRole('dialog', {name: 'Date and time picker'});
  await expect(dateTimeDialog.getByRole('grid')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dateTime).toBeFocused();
  await expect(dateTimeDialog).toBeHidden();
});

test('the React DateTimePicker preserves keyboard focus and page scroll when its fallback changes layout', async ({page}) => {
  await page.setViewportSize({width: 1000, height: 700});
  await suppressNativePickerSupport(page, ['datetime-local']);
  await initializeReactPickers(page);
  await page.evaluate(() => {
    const spacer = document.createElement('div');
    spacer.style.height = '2500px';
    document.body.append(spacer);
  });
  const input = page.getByPlaceholder('Date and time', {exact: true});
  const dialog = page.getByRole('dialog', {name: 'Date and time picker'});
  await input.press('Alt+ArrowDown');
  await expect(dialog.getByRole('grid')).toBeFocused();
  await page.keyboard.press('Tab');
  const hours = dialog.getByRole('listbox', {name: 'Hours'});
  await expect(hours).toBeFocused();

  await page.setViewportSize({width: 667, height: 375});
  await expect(dialog.getByRole('grid')).toBeHidden();
  await expect(hours).toBeFocused();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await expect(dialog.getByRole('button', {name: 'Back'})).toBeFocused();

  const scrollBefore = await page.evaluate(() => window.scrollY);
  await page.setViewportSize({width: 1000, height: 700});
  await expect(dialog.getByRole('button', {name: 'Back'})).toBeHidden();
  await expect(dialog.getByRole('grid')).toBeFocused();
  expect(await page.evaluate(() => window.scrollY)).toBe(scrollBefore);
  await page.keyboard.press('Escape');
  await expect(input).toBeFocused();
});

const reactPickerBaseline = {date: '2026-03-10', time: '09:30', when: '2026-03-10T09:30'};

async function reactPickerFormData(page: Page) {
  return page.locator('#react-picker-form').evaluate((form: HTMLFormElement) => [...new FormData(form)]);
}

test('React picker forms submit only committed local values across layouts', async ({page}) => {
  await page.setViewportSize({width: 1000, height: 700});
  await initializeReactPickers(page, {dateFormat: 'dd/MM/yyyy', locale: 'en-US', use12Hour: true});
  const date = page.getByPlaceholder('Date', {exact: true});
  const time = page.getByPlaceholder('Time', {exact: true});
  const when = page.getByPlaceholder('Date and time', {exact: true});
  await expect(date).toHaveValue('10/03/2026');
  await expect(time).toHaveValue('9:30 AM');
  expect(await reactPickerFormData(page)).toEqual(Object.entries(reactPickerBaseline));

  await date.fill('12/03/2026');
  expect(await reactPickerFormData(page)).toEqual(Object.entries(reactPickerBaseline));
  await date.press('Enter');
  await time.fill('8:45 PM');
  expect(await reactPickerFormData(page)).toEqual(Object.entries({...reactPickerBaseline, date: '2026-03-12'}));
  await time.press('Tab');

  await when.press('Alt+ArrowDown');
  const dialog = page.getByRole('dialog', {name: 'Date and time picker'});
  await dialog.getByRole('gridcell', {name: '14', exact: true}).click();
  expect(await reactPickerFormData(page)).toEqual(Object.entries({
    date: '2026-03-12', time: '20:45', when: reactPickerBaseline.when,
  }));
  await dialog.getByRole('button', {name: 'Apply'}).click();
  const committed = {date: '2026-03-12', time: '20:45', when: '2026-03-14T09:30'};
  expect(await reactPickerFormData(page)).toEqual(Object.entries(committed));

  const hasNativeDate = await page.evaluate(() => {
    const input = document.createElement('input');
    input.type = 'date';
    input.value = 'invalid';
    return input.type === 'date' && input.value === '';
  });
  await page.setViewportSize({width: 375, height: 667});
  await expect(date).toHaveAttribute('type', hasNativeDate ? 'date' : 'text');
  expect(await reactPickerFormData(page)).toEqual(Object.entries(committed));
  await date.fill(hasNativeDate ? '2026-04-01' : '01/04/2026');
  if (!hasNativeDate) await date.press('Enter');
  const mobileChange = {...committed, date: '2026-04-01'};
  expect(await reactPickerFormData(page)).toEqual(Object.entries(mobileChange));
  await page.locator('#react-picker-form').evaluate((form: HTMLFormElement) => form.reset());
  expect(await reactPickerFormData(page)).toEqual(Object.entries(mobileChange));
  await expect(date).toHaveValue(hasNativeDate ? '2026-04-01' : '01/04/2026');
});

test('React picker forms reset uncontrolled values and localized drafts', async ({page}) => {
  await suppressNativePickerSupport(page, ['date', 'time', 'datetime-local']);
  await page.setViewportSize({width: 375, height: 667});
  await initializeReactPickers(page, {dateFormat: 'dd/MM/yyyy', uncontrolled: true});
  const date = page.getByPlaceholder('Date', {exact: true});
  const when = page.getByPlaceholder('Date and time', {exact: true});
  const form = page.locator('#react-picker-form');
  await expect(date).toHaveValue('10/03/2026');
  await date.fill('15/03/2026');
  await date.press('Enter');
  const beforeReset = {...reactPickerBaseline, date: '2026-03-15'};
  expect(await reactPickerFormData(page)).toEqual(Object.entries(beforeReset));
  await when.fill('uncommitted');
  await form.evaluate((element: HTMLFormElement) => {
    element.addEventListener('reset', (event) => event.preventDefault(), {once: true});
    element.reset();
  });
  expect(await reactPickerFormData(page)).toEqual(Object.entries(beforeReset));
  await expect(when).toHaveValue('uncommitted');

  const afterReset = await form.evaluate((element: HTMLFormElement) => {
    element.reset();
    return [...new FormData(element)];
  });
  expect(afterReset).toEqual(Object.entries(reactPickerBaseline));
  await expect(date).toHaveValue('10/03/2026');
  await expect(when).toHaveValue(/^10\/03\/2026 /);

  await when.press('Alt+ArrowDown');
  const dialog = page.getByRole('dialog', {name: 'Date and time picker'});
  await expect(dialog.getByRole('grid')).toBeFocused();
  await form.evaluate((element: HTMLFormElement) => element.reset());
  await expect(dialog).toBeHidden();
  await expect(when).toBeFocused();
});

test('React picker forms omit disabled picker values', async ({page}) => {
  await initializeReactPickers(page, {disabled: true});
  const form = page.locator('#react-picker-form');
  await form.locator('fieldset').evaluate((fieldset: HTMLFieldSetElement) => {
    fieldset.disabled = true;
  });
  expect(await reactPickerFormData(page)).toEqual([['when', reactPickerBaseline.when]]);
});

const placeholders: Record<string, string> = {date: 'Date', time: 'Time', when: 'Date and time'};

const pickerFields = [
  {name: 'date', type: 'date', dialog: 'Date picker calendar'},
  {name: 'time', type: 'time', dialog: 'Time picker'},
  {name: 'when', type: 'datetime-local', dialog: 'Date and time picker'},
];

for (const stack of ['React', 'Vanilla']) {
  async function mountPickers(page: Page) {
    if (stack === 'React') {
      await initializeReactPickers(page);
    } else {
      await initializeVanillaExample(page, `
        <input name="date" aria-label="Date" type="date" value="2026-03-10" data-lyco-datepicker>
        <input name="time" aria-label="Time" type="time" value="09:30" data-lyco-timepicker>
        <input name="when" aria-label="Date and time" type="datetime-local" value="2026-03-10T09:30" data-lyco-datetimepicker>
      `);
    }
  }

  test(`${stack} pickers keep their custom controls at mobile widths when native types are unavailable`, async ({page}) => {
    await suppressNativePickerSupport(page, pickerFields.map(({type}) => type));
    await page.setViewportSize({width: 320, height: 420});
    await mountPickers(page);

    for (const {name, dialog: label} of pickerFields) {
      const input = stack === 'React'
        ? page.getByPlaceholder(placeholders[name], {exact: true})
        : page.locator(`input[name="${name}"]`);
      await expect(input).toHaveAttribute('aria-haspopup', 'dialog');
      await input.click();
      const dialog = page.getByRole('dialog', {name: label});
      await expect(dialog).toBeVisible();

      for (const viewport of [{width: 320, height: 420}, {width: 667, height: 280}]) {
        await page.setViewportSize(viewport);
        await expect.poll(async () => {
          const box = await dialog.boundingBox();
          return !!box && box.x >= 0 && box.y >= 0 && box.x + box.width <= viewport.width && box.y + box.height <= viewport.height;
        }).toBe(true);
      }

      await input.press('Escape');
      await expect(dialog).toBeHidden();
      await expect(input).toBeFocused();

      await input.click();
      if (name !== 'time') {
        await dialog.getByRole('gridcell', {name: '12', exact: true}).click();
      }
      if (name === 'when' && stack === 'React') {
        await dialog.getByRole('button', {name: 'Next', exact: true}).click();
      }
      if (name !== 'date') {
        await dialog.getByRole('listbox', {name: 'Hours'}).getByRole('option', {name: '11', exact: true}).click();
      }
      if (name === 'when') {
        await dialog.getByRole('button', {name: 'Apply'}).click();
      }
      const expectedValue = name === 'date' ? '2026-03-12' : name === 'time' ? '11:30' : /^2026-03-12[ T]11:30$/;
      await expect(input).toHaveValue(expectedValue);
      await input.press('Escape');
    }
  });

  test(`${stack} pickers yield to supported native controls at mobile widths`, async ({page}) => {
    await page.setViewportSize({width: 1000, height: 700});
    await mountPickers(page);
    const nativeTypes = await page.evaluate((types) => types.filter((type) => {
      const input = document.createElement('input');
      input.type = type;
      input.value = 'invalid';
      return input.type === type && input.value === '';
    }), pickerFields.map(({type}) => type));

    for (const {name, type, dialog: label} of pickerFields) {
      const input = stack === 'React'
        ? page.getByPlaceholder(placeholders[name], {exact: true})
        : page.locator(`input[name="${name}"]`);
      const dialog = page.getByRole('dialog', {name: label});
      await input.click();
      await expect(dialog).toBeVisible();

      const hasNativeType = nativeTypes.includes(type);
      if (hasNativeType) {
        const control = name !== 'date'
          ? dialog.getByRole('listbox', {name: 'Hours'})
          : dialog.getByRole('button', {name: 'Previous month'});
        await control.focus();
        await expect(control).toBeFocused();
      }
      await page.setViewportSize({width: 375, height: 667});
      if (hasNativeType) {
        await expect(input).toHaveAttribute('type', type);
        await expect(input).not.toHaveAttribute('aria-haspopup');
        await expect(input.locator('..').locator('.datepicker-chevron')).toBeHidden();
        await expect(dialog).toBeHidden();
        await expect(input).toBeFocused();
        const allowsEnter = await input.evaluate((element) => element.dispatchEvent(
          new KeyboardEvent('keydown', {key: 'Enter', bubbles: true, cancelable: true}),
        ));
        expect(allowsEnter).toBe(true);
      } else {
        await expect(input).toHaveAttribute('aria-haspopup', 'dialog');
        await expect(dialog).toBeVisible();
        await input.press('Escape');
      }

      await page.setViewportSize({width: 1000, height: 700});
      await expect(input).toHaveAttribute('aria-haspopup', 'dialog');
      await expect(dialog).toBeHidden();
    }
  });
}
