import {act, useState} from 'react';
import {createRoot, hydrateRoot} from 'react-dom/client';
import {renderToString} from 'react-dom/server';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {Select} from '../../packages/core/src/components/Select/Select';
import {initLycoSelects} from '../../packages/core/src/components/Select/Select.vanilla';
import {controllerRegistry} from '../../packages/core/src/vanilla/controller-registry';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const options = [
    {label: 'First', value: 'first'},
    {label: 'Second', value: 'second'},
];

function type(input: HTMLInputElement, value: string) {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(input, value);
    input.dispatchEvent(new Event('input', {bubbles: true}));
}

function press(element: HTMLElement, key: string) {
    const event = new KeyboardEvent('keydown', {key, bubbles: true, cancelable: true});
    element.dispatchEvent(event);
    return event;
}

describe('Select component contracts', () => {
    let fixture: HTMLDivElement;
    let root: ReturnType<typeof createRoot> | undefined;

    beforeEach(() => {
        fixture = document.createElement('div');
        document.body.append(fixture);
        Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', {configurable: true, value: () => undefined});
    });

    afterEach(async () => {
        if (root) await act(() => root?.unmount());
        root = undefined;
        controllerRegistry.destroy(fixture);
        fixture.remove();
        delete (HTMLElement.prototype as {scrollIntoView?: unknown}).scrollIntoView;
    });

    it.each([false, true])('handles Enter without a matching option (allowCustomValues=%s)', async (allowCustomValues) => {
        const onChange = vi.fn();
        root = createRoot(fixture);
        await act(() => root?.render(<Select searchable allowCustomValues={allowCustomValues} options={options} onChange={onChange}/>));
        const input = fixture.querySelector('input')!;

        await act(() => type(input, 'unknown'));
        await act(() => press(input, 'Enter'));

        expect(input.getAttribute('aria-activedescendant')).toBeNull();
        expect(onChange.mock.calls).toEqual(allowCustomValues ? [['unknown']] : []);
    });

    it('keeps the combobox name and active option on the focused React input', async () => {
        root = createRoot(fixture);
        await act(() => root?.render(
            <><label htmlFor="project">Project</label><Select id="project" aria-label="Project" aria-describedby="hint" searchable options={options}/><span id="hint">Choose one</span></>
        ));
        const input = fixture.querySelector('input')!;
        input.focus();
        await act(() => press(input, 'ArrowDown'));

        expect(fixture.querySelector('[role="combobox"]')).toBe(document.activeElement);
        expect(fixture.querySelector('label')?.control).toBe(input);
        expect(input.getAttribute('aria-label')).toBe('Project');
        expect(input.getAttribute('aria-describedby')).toBe('hint');
        expect(document.getElementById(input.getAttribute('aria-activedescendant') ?? '')?.textContent).toBe('First');
    });

    it('hydrates unique IDs and can add or remove an explicit ID after hydration', async () => {
        const examples = (id?: string) => <><Select id={id} searchable options={options}/><Select searchable options={options}/></>;
        fixture.innerHTML = renderToString(examples());
        const [first, second] = Array.from(fixture.querySelectorAll('input'));
        const generatedId = first.id;
        expect(generatedId).toBeTruthy();
        expect(second.id).not.toBe(generatedId);
        const hydrationError = vi.fn();

        await act(() => { root = hydrateRoot(fixture, examples(), {onRecoverableError: hydrationError}); });
        expect(hydrationError).not.toHaveBeenCalled();
        expect(fixture.querySelector('input')).toBe(first);
        await act(() => root?.render(examples('explicit-select')));
        expect(first.id).toBe('explicit-select');
        await act(() => press(first, 'ArrowDown'));
        expect(document.getElementById(first.getAttribute('aria-controls') ?? '')?.getAttribute('role')).toBe('listbox');
        await act(() => root?.render(examples()));
        expect(first.id).toBe(generatedId);
        expect(document.getElementById(first.getAttribute('aria-controls') ?? '')?.getAttribute('role')).toBe('listbox');
    });

    it('cancels edited text on Escape and commits it on Tab in React', async () => {
        const onChange = vi.fn();
        function Example() {
            const [value, setValue] = useState<string | number>('first');
            return <Select searchable allowCustomValues options={options} value={value} onChange={next => {onChange(next); setValue(next);}}/>;
        }
        root = createRoot(fixture);
        await act(() => root?.render(<Example/>));
        const input = fixture.querySelector('input')!;

        await act(() => type(input, 'abandon draft'));
        await act(() => press(input, 'Escape'));
        expect(onChange).not.toHaveBeenCalled();
        expect(input.value).toBe('First');
        expect(input.getAttribute('aria-expanded')).toBe('false');

        await act(() => type(input, 'commit draft'));
        const tab = new KeyboardEvent('keydown', {key: 'Tab', bubbles: true, cancelable: true});
        await act(() => input.dispatchEvent(tab));
        expect(tab.defaultPrevented).toBe(false);
        expect(onChange.mock.calls).toEqual([['commit draft']]);
        expect(input.value).toBe('commit draft');
    });

    it('names and focuses each Vanilla combobox without changing its form field identity', () => {
        fixture.innerHTML = '<form><label for="project">Project</label><select id="project" name="project" class="select-custom" data-searchable="true"><option value="first">First</option></select><label>Region <select name="region" class="select-custom"><option>North</option></select></label><label>Team <select name="team" class="select-custom"><option>Design</option></select></label></form>';
        const form = fixture.querySelector('form')!;
        initLycoSelects(form);
        const [project, region, team] = fixture.querySelectorAll<HTMLElement>('[role="combobox"]');
        const label = fixture.querySelector('label')!;
        label.click();
        press(project, 'ArrowDown');

        expect(project.localName).toBe('input');
        expect(document.activeElement).toBe(project);
        expect(document.getElementById(project.getAttribute('aria-labelledby') ?? '')).toBe(label);
        expect(document.getElementById(project.getAttribute('aria-activedescendant') ?? '')?.textContent).toBe('First');

        press(region, 'Enter');
        const regionListbox = region.getAttribute('aria-controls');
        press(team, ' ');
        expect(regionListbox).toBeTruthy();
        expect(team.getAttribute('aria-controls')).toBeTruthy();
        expect(team.getAttribute('aria-controls')).not.toBe(regionListbox);
        expect(new FormData(form).get('project')).toBe('first');

        controllerRegistry.destroy(form);
        expect(label.id).toBe('');
        expect(label.control?.id).toBe('project');
    });

    it('validates Vanilla custom values and preserves the form value until a valid commit', () => {
        fixture.innerHTML = '<form><select name="contact" class="select-custom" data-searchable="true" data-allow-custom="true" data-validate-pattern="[^@]+@example[.]com" data-validate-message="Use a work email"><option value="default@example.com">Default</option></select></form>';
        const form = fixture.querySelector('form')!;
        const select = form.querySelector('select')!;
        const onChange = vi.fn();
        select.addEventListener('change', onChange);
        initLycoSelects(form);
        const input = fixture.querySelector('input.select-input') as HTMLInputElement;

        type(input, 'invalid');
        press(input, 'Enter');
        expect(fixture.querySelector('[role="alert"]')?.textContent).toBe('Use a work email');
        expect(input.getAttribute('aria-invalid')).toBe('true');
        expect(new FormData(form).get('contact')).toBe('default@example.com');
        expect(onChange).not.toHaveBeenCalled();

        press(input, 'Escape');
        expect(input.value).toBe('Default');
        expect(fixture.querySelector('[role="alert"]')).toBeNull();
        expect(onChange).not.toHaveBeenCalled();

        type(input, 'new@example.com');
        expect(press(input, 'Tab').defaultPrevented).toBe(false);
        expect(input.getAttribute('aria-expanded')).toBe('false');
        expect(new FormData(form).get('contact')).toBe('new@example.com');
        expect(onChange).toHaveBeenCalledOnce();
    });

    it('renders Vanilla authored icons and option variants through declarative markup', () => {
        fixture.innerHTML = `<select class="select-custom" data-icon="<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><circle cx='4' cy='4' r='2'/></svg>"><option value="one">One</option><option value="two" data-variant="success" data-icon="<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><path d='M0 0L10 10'/></svg>">Two</option></select>`;
        initLycoSelects(fixture);
        const trigger = fixture.querySelector<HTMLElement>('[role="combobox"]')!;
        const triggerIcon = trigger.querySelector('.select-icon-start svg');
        expect(triggerIcon?.namespaceURI).toBe('http://www.w3.org/2000/svg');
        trigger.click();

        const two = Array.from(document.querySelectorAll<HTMLElement>('[role="option"]')).find(option => option.textContent === 'Two');
        expect(two?.querySelector('.select-icon-option svg path')).not.toBeNull();
        expect(two?.style.getPropertyValue('--select-option-color')).toContain('--success-500');
    });
});
