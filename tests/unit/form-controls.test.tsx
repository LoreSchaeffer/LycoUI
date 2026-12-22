import {act, createRef} from 'react';
import {createRoot, type Root} from 'react-dom/client';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {Checkbox} from '../../packages/core/src/components/Checkbox/Checkbox';
import {Input} from '../../packages/core/src/components/Input/Input';
import {initLycoInputs} from '../../packages/core/src/components/Input/Input.vanilla';
import {Textarea} from '../../packages/core/src/components/Textarea/Textarea';
import {initLycoTextareas} from '../../packages/core/src/components/Textarea/Textarea.vanilla';
import {controllerRegistry} from '../../packages/core/src/vanilla/controller-registry';
import {initLycoUI} from '../../packages/core/src/vanilla/init';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

describe('native form control contracts', () => {
    let host: HTMLDivElement;
    let root: Root | undefined;

    beforeEach(() => {
        host = document.createElement('div');
        document.body.append(host);
    });

    afterEach(async () => {
        if (root) await act(async () => root?.unmount());
        root = undefined;
        controllerRegistry.destroy(host);
        host.remove();
    });

    it('keeps a React readonly number focusable and successful in FormData', async () => {
        root = createRoot(host);
        await act(async () => root?.render(<form><Input readOnly type="number" name="count" defaultValue={3}/></form>));
        const form = host.querySelector('form')!;
        const input = form.elements.namedItem('count') as HTMLInputElement;

        expect(input.readOnly).toBe(true);
        expect(input.disabled).toBe(false);
        expect(new FormData(form).get('count')).toBe('3');
        expect(host.querySelector('.input-step-buttons')).toBeNull();
    });

    it('renders one spinner in the requested React loading slot and excludes the value from form data', async () => {
        root = createRoot(host);
        await act(async () => root?.render(<form><Input loading spinnerPlacement="start" name="q" defaultValue="Ada"/></form>));
        const form = host.querySelector('form')!;

        expect(form.querySelectorAll('.input-spinner')).toHaveLength(1);
        expect(form.querySelector('.input-icon-start .input-spinner[role="status"]')).not.toBeNull();
        expect(form.querySelector('input')?.getAttribute('aria-busy')).toBe('true');
        expect(new FormData(form).has('q')).toBe(false);
    });

    it('updates declarative loading without replacing the input or changing its value', async () => {
        host.innerHTML = '<form><input class="input-custom keep" type="number" name="count" value="3" data-loading="true" data-spinner-placement="start" data-spinner-type="growing"></form>';
        const form = host.querySelector('form')!;
        const input = form.querySelector('input')!;
        input.value = '4';
        initLycoInputs(host);

        expect(input.disabled).toBe(true);
        expect(input.getAttribute('aria-busy')).toBe('true');
        expect(form.querySelector('.input-icon-start .input-spinner.spinner-growing[role="status"]')).not.toBeNull();
        expect(form.querySelector('.input-step-buttons')).toBeNull();
        expect(new FormData(form).has('count')).toBe(false);

        input.dataset.loading = 'false';
        await Promise.resolve();
        expect(input.disabled).toBe(false);
        expect(input.hasAttribute('aria-busy')).toBe(false);
        expect(form.querySelector('.input-spinner')).toBeNull();
        expect(form.querySelector('.input-step-buttons')).not.toBeNull();
        expect(new FormData(form).get('count')).toBe('4');

        input.dataset.loading = 'true';
        await Promise.resolve();
        controllerRegistry.destroy(host);
        expect(input.disabled).toBe(false);
        expect([...input.classList].sort()).toEqual(['input-custom', 'keep']);
        expect(input.value).toBe('4');
    });

    it('enhances an authored textarea without replacing it and restores its attributes at teardown', () => {
        host.innerHTML = '<form><p id="hint">Hint</p><textarea name="bio" class="textarea-custom authored" aria-describedby="hint" data-label="Bio" data-size="lg" data-resize="vertical" data-flat="true" required></textarea></form>';
        const form = host.querySelector('form')!;
        const textarea = form.querySelector('textarea')!;
        initLycoTextareas(host);
        textarea.focus();
        textarea.blur();

        expect(form.querySelector('.textarea.textarea-lg.textarea-flat.textarea-resize-vertical .textarea-field')).toBe(textarea);
        expect(textarea.labels?.[0]?.textContent?.trim()).toBe('Bio *');
        expect(textarea.getAttribute('aria-describedby')).toBe('hint');
        expect(textarea.hasAttribute('aria-invalid')).toBe(false);
        expect(form.querySelector('.textarea-message')).toBeNull();

        textarea.value = 'Local edit';
        controllerRegistry.destroy(host);
        expect(textarea.id).toBe('');
        expect([...textarea.classList].sort()).toEqual(['authored', 'textarea-custom']);
        expect(textarea.getAttribute('aria-describedby')).toBe('hint');
        expect(new FormData(form).get('bio')).toBe('Local edit');
    });

    it.each(['input', 'textarea'])('waits for user edit or submit before auto validation and merges/clears descriptions on declarative %s', (tag) => {
        host.innerHTML = `<p id="hint">Hint</p><${tag} id="field" class="${tag}-custom" required aria-describedby="hint" data-validation="auto">${tag === 'textarea' ? '</textarea>' : ''}`;
        const field = host.querySelector<HTMLInputElement | HTMLTextAreaElement>(tag)!;
        const init = tag === 'input' ? initLycoInputs : initLycoTextareas;
        init(host);
        expect(field.getAttribute('aria-describedby')).toBe('hint');

        field.focus();
        field.blur();
        expect(field.getAttribute('aria-describedby')).toBe('hint');
        expect(field.hasAttribute('aria-invalid')).toBe(false);
        expect(host.querySelector('#field-message')).toBeNull();

        field.dispatchEvent(new Event('invalid', {cancelable: true}));
        expect(field.getAttribute('aria-describedby')).toBe('hint field-message');
        expect(field.getAttribute('aria-invalid')).toBe('true');
        expect(host.querySelector('#field-message')?.getAttribute('role')).toBe('alert');

        field.value = 'Ada';
        field.dispatchEvent(new Event('input', {bubbles: true}));
        expect(field.getAttribute('aria-describedby')).toBe('hint');
        expect(field.hasAttribute('aria-invalid')).toBe(false);
    });

    it('keeps a React auto-validated input neutral on focus/blur without edits and validates after edit + blur or invalid submit', async () => {
        root = createRoot(host);
        await act(async () => root?.render(
            <Input
                id="url"
                type="url"
                required
                validation="auto"
                validationFn={(value) => /^https?:\/\//.test(value) ? null : 'Enter a valid HTTP or HTTPS URL'}
            />
        ));
        const input = host.querySelector('input')!;
        const container = host.querySelector('.input')!;

        await act(async () => {
            input.focus();
            input.blur();
        });
        expect(container.classList.contains('is-invalid')).toBe(false);
        expect(input.hasAttribute('aria-invalid')).toBe(false);
        expect(host.querySelector('.input-message')).toBeNull();

        await act(async () => {
            input.dispatchEvent(new Event('invalid', {cancelable: true}));
        });
        expect(container.classList.contains('is-invalid')).toBe(true);
        expect(input.getAttribute('aria-invalid')).toBe('true');
        expect(host.querySelector('.input-message')?.getAttribute('role')).toBe('alert');
    });

    it('associates both the authored description and generated React textarea message', async () => {
        root = createRoot(host);
        await act(async () => root?.render(<Textarea id="bio" aria-describedby="hint" validation="invalid" validationMessage="Required"/>));

        expect(host.querySelector('textarea')?.getAttribute('aria-describedby')).toBe('hint bio-message');
        expect(host.querySelector('#bio-message')?.getAttribute('role')).toBe('alert');
    });

    it.each(['input', 'textarea'])('preserves live description changes and authored IDs on declarative %s', (tag) => {
        host.innerHTML = `<p id="field-message">Existing help</p><p id="new-help">New help</p><${tag} id="field" class="${tag}-custom" required aria-describedby="field-message" aria-invalid="false" data-validation="auto">${tag === 'textarea' ? '</textarea>' : ''}`;
        const field = host.querySelector<HTMLInputElement | HTMLTextAreaElement>(tag)!;
        const init = tag === 'input' ? initLycoInputs : initLycoTextareas;
        init(host);
        field.focus();
        field.dispatchEvent(new Event('invalid', {cancelable: true}));

        const generatedId = host.querySelector('[role="alert"]')!.id;
        expect(generatedId).not.toBe('field-message');
        field.setAttribute('aria-describedby', `new-help ${generatedId}`);
        field.dispatchEvent(new Event('input', {bubbles: true}));
        expect(field.getAttribute('aria-describedby')).toBe(`new-help ${generatedId}`);
        field.value = 'Ada';
        field.dispatchEvent(new Event('input', {bubbles: true}));
        expect(field.getAttribute('aria-describedby')).toBe('new-help');
        expect(field.getAttribute('aria-invalid')).toBe('false');

        field.value = '';
        field.dispatchEvent(new Event('input', {bubbles: true}));
        field.setAttribute('aria-describedby', `field-message ${host.querySelector('[role="alert"]')!.id}`);
        controllerRegistry.destroy(host);
        expect(field.getAttribute('aria-describedby')).toBe('field-message');
        expect(field.getAttribute('aria-invalid')).toBe('false');
    });

    it('uses the React checkbox DOM property while forwarding the native input', async () => {
        const warn = vi.spyOn(console, 'error');
        try {
            root = createRoot(host);
            const ref = createRef<HTMLInputElement>();
            await act(async () => root?.render(<Checkbox ref={ref} label="Select all" indeterminate/>));
            expect(ref.current).toBe(host.querySelector('input'));
            expect(ref.current?.matches(':indeterminate')).toBe(true);
            expect(ref.current?.hasAttribute('indeterminate')).toBe(false);
            expect(warn).not.toHaveBeenCalled();

            await act(async () => root?.render(<Checkbox ref={ref} label="Select all" indeterminate={false}/>));
            expect(ref.current?.indeterminate).toBe(false);
        } finally {
            warn.mockRestore();
        }
    });

    it('applies declarative mixed state and restores it after an uncanceled form reset', async () => {
        host.innerHTML = '<form><label><input type="checkbox" name="all" data-lyco-indeterminate="true">Select all</label></form>';
        const form = host.querySelector('form')!;
        const input = form.querySelector('input')!;
        initLycoUI(host);
        expect(input.matches(':indeterminate')).toBe(true);

        input.click();
        expect(input.checked).toBe(true);
        expect(input.indeterminate).toBe(false);
        expect(new FormData(form).get('all')).toBe('on');

        form.addEventListener('reset', event => event.preventDefault(), {once: true});
        form.reset();
        await new Promise(resolve => setTimeout(resolve, 0));
        expect(input.indeterminate).toBe(false);
        expect(input.checked).toBe(true);

        form.reset();
        await new Promise(resolve => setTimeout(resolve, 0));
        expect(input.indeterminate).toBe(true);
        expect(input.checked).toBe(false);

        controllerRegistry.destroy(host);
        expect(input.indeterminate).toBe(false);
        expect(input.dataset.lycoIndeterminate).toBe('true');
    });
});
