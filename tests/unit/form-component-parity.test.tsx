import React, {act} from 'react';
import {createRoot, type Root} from 'react-dom/client';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {Button, ButtonGroup} from '../../packages/core/src/components/Button';
import {FileUpload} from '../../packages/core/src/components/FileUpload';
import {LycoFileUploadController} from '../../packages/core/src/components/FileUpload/FileUpload.vanilla';
import {Range} from '../../packages/core/src/components/Range';
import {initLycoRanges} from '../../packages/core/src/components/Range/Range.vanilla';
import {controllerRegistry} from '../../packages/core/src/vanilla/controller-registry';

function fileList(files: File[]): FileList {
    return Object.assign([...files], {item: (index: number) => files[index] ?? null});
}

class Transfer {
    private selected: File[] = [];
    readonly items = {add: (file: File) => this.selected.push(file)};
    get files() { return fileList(this.selected); }
}

function drop(element: Element, files: File[]): void {
    const event = new Event('drop', {bubbles: true, cancelable: true});
    Object.defineProperty(event, 'dataTransfer', {value: {files: fileList(files)}});
    element.dispatchEvent(event);
}

describe('Range, FileUpload and Button state contracts', () => {
    let root: Root | undefined;
    let container: HTMLDivElement;

    beforeEach(() => {
        (globalThis as typeof globalThis & {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;
        container = document.createElement('div');
        document.body.append(container);
    });

    afterEach(async () => {
        if (root) await act(async () => root?.unmount());
        root = undefined;
        controllerRegistry.destroy(container);
        container.remove();
        vi.unstubAllGlobals();
    });

    async function render(element: React.ReactElement): Promise<void> {
        root ??= createRoot(container);
        await act(async () => root?.render(element));
    }

    it('uses the browser’s initial range value for ARIA, tooltip and progress', async () => {
        await render(<Range/>);

        const input = container.querySelector('input')!;
        expect(input.value).toBe('50');
        expect(input.getAttribute('aria-valuenow')).toBe('50');
        expect(container.querySelector('.range-tooltip-value')?.textContent).toBe('50');
        expect(input.parentElement?.style.getPropertyValue('--range-progress')).toBe('50%');
    });

    it('uses the sanitized native value of a controlled range', async () => {
        await render(<Range min={0} max={10} value={25} readOnly/>);

        const input = container.querySelector('input')!;
        expect(input.value).toBe('10');
        expect(input.getAttribute('aria-valuenow')).toBe('10');
        expect(container.querySelector('.range-tooltip-value')?.textContent).toBe('10');
    });

    it('respects a zero maximum and uses finite progress when bounds coincide', () => {
        container.innerHTML = '<input class="range-custom" type="range" min="-10" max="0" value="-5"><input class="range-custom" type="range" min="0" max="0" value="0">';
        initLycoRanges();

        const [range, zero] = container.querySelectorAll('input');
        expect(range.getAttribute('aria-valuemax')).toBe('0');
        expect(range.parentElement?.style.getPropertyValue('--range-progress')).toBe('50%');
        expect(zero.parentElement?.style.getPropertyValue('--range-progress')).toBe('0%');
    });

    it.each(['React', 'Vanilla'])('updates %s Range when its external owner form resets', async (surface) => {
        if (surface === 'React') {
            await render(<><form id="range-owner"/><Range form="range-owner" defaultValue={25}/></>);
        } else {
            container.innerHTML = '<form id="range-owner"></form><input class="range-custom" type="range" form="range-owner" value="25">';
            initLycoRanges();
        }
        const input = container.querySelector('input')!;
        const owner = container.querySelector('form')!;
        const wrapper = input.parentElement!;
        await act(async () => {
            Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(input, '75');
            input.dispatchEvent(new Event('input', {bubbles: true}));
        });
        expect(wrapper.style.getPropertyValue('--range-progress')).toBe('75%');

        owner.addEventListener('reset', event => event.preventDefault(), {once: true});
        await act(async () => {
            owner.reset();
            await new Promise(resolve => setTimeout(resolve, 0));
        });
        expect(input.value).toBe('75');
        expect(input.getAttribute('aria-valuenow')).toBe('75');

        await act(async () => {
            owner.reset();
            await new Promise(resolve => setTimeout(resolve, 0));
        });
        expect(input.value).toBe('25');
        expect(input.getAttribute('aria-valuenow')).toBe('25');
        expect(wrapper.style.getPropertyValue('--range-progress')).toBe('25%');
        expect(wrapper.querySelector('.range-tooltip-value')?.textContent).toBe('25');
    });

    it('cancels pending Vanilla Range reset work when the controller is destroyed', async () => {
        container.innerHTML = '<form id="range-owner"></form><input class="range-custom" type="range" form="range-owner" value="25">';
        initLycoRanges();
        const input = container.querySelector('input')!;
        const wrapper = input.parentElement!;
        input.value = '75';
        input.dispatchEvent(new Event('input', {bubbles: true}));

        input.form!.reset();
        controllerRegistry.destroy(container);
        await new Promise(resolve => setTimeout(resolve, 0));

        expect(input.parentElement).toBe(container);
        expect(wrapper.style.getPropertyValue('--range-progress')).toBe('75%');
    });

    it('reports one normalized React drop and one native change when assignment works', async () => {
        vi.stubGlobal('DataTransfer', Transfer);
        const onFiles = vi.fn();
        const onChange = vi.fn();
        await render(<FileUpload accept=".png" onDropFiles={onFiles} onChange={onChange}/>);
        const input = container.querySelector('input')!;
        let assigned = fileList([]);
        Object.defineProperty(input, 'files', {
            get: () => assigned,
            set: (files: FileList) => { assigned = files; },
        });
        const rejected = new File(['text'], 'readme.txt', {type: 'text/plain'});
        const accepted = new File(['png'], 'photo.PNG', {type: 'image/png'});
        const extra = new File(['png'], 'extra.png', {type: 'image/png'});

        await act(async () => drop(container.querySelector('label')!, [rejected, accepted, extra]));

        expect(onFiles.mock.calls).toEqual([[[accepted], 'drop']]);
        expect(onChange).toHaveBeenCalledTimes(1);
        expect(Array.from(input.files!)).toEqual([accepted]);
    });

    it('reports normalized Vanilla picker and read-only drop files through the same event', () => {
        vi.stubGlobal('DataTransfer', Transfer);
        container.innerHTML = '<label class="fileupload"><input type="file" accept="image/*"></label>';
        const zone = container.querySelector('label')!;
        const input = zone.querySelector('input')!;
        const controller = new LycoFileUploadController(zone);
        const accepted = new File(['jpeg'], 'photo.jpg', {type: 'image/jpeg'});
        const rejected = new File(['text'], 'readme.txt', {type: 'text/plain'});
        const selections: unknown[] = [];
        zone.addEventListener('lyco:file-upload', (event) => selections.push((event as CustomEvent).detail));
        Object.defineProperty(input, 'files', {
            get: () => fileList([accepted]),
            set: () => { throw new TypeError('FileList is read-only'); },
        });

        input.dispatchEvent(new Event('change', {bubbles: true}));
        drop(zone, [rejected, accepted]);
        controller.destroy();
        input.dispatchEvent(new Event('change', {bubbles: true}));

        expect(selections).toEqual([
            {files: [accepted], source: 'picker', inputSynced: true},
            {files: [accepted], source: 'drop', inputSynced: false},
        ]);
    });

    it.each(['React', 'Vanilla'])('blocks %s FileUpload in a disabled fieldset', async (surface) => {
        const onFiles = vi.fn();
        const onChange = vi.fn();
        const onDragStateChange = vi.fn();
        if (surface === 'React') {
            await render(<fieldset disabled>
                <FileUpload onDropFiles={onFiles} onChange={onChange} onDragStateChange={onDragStateChange}/>
            </fieldset>);
        } else {
            container.innerHTML = '<fieldset disabled><label class="fileupload"><input type="file"></label></fieldset>';
        }
        const zone = container.querySelector('label')!;
        const input = zone.querySelector('input')!;
        const controller = surface === 'Vanilla' ? new LycoFileUploadController(zone) : undefined;
        zone.addEventListener('lyco:file-upload', onFiles);
        const picked = new File(['picked'], 'picked.txt');
        const dropped = new File(['dropped'], 'dropped.txt');
        let assigned = fileList([picked]);
        Object.defineProperty(input, 'files', {
            get: () => assigned,
            set: (files: FileList) => { assigned = files; },
        });

        expect(input.disabled).toBe(false);
        expect(input.matches(':disabled')).toBe(true);
        await act(async () => {
            zone.dispatchEvent(new Event('dragenter', {bubbles: true, cancelable: true}));
            input.dispatchEvent(new Event('change', {bubbles: true}));
            drop(zone, [dropped]);
        });
        expect(onFiles).not.toHaveBeenCalled();
        expect(onChange).not.toHaveBeenCalled();
        expect(onDragStateChange).not.toHaveBeenCalled();
        expect(zone.classList.contains('is-drag-active')).toBe(false);
        expect(assigned[0]).toBe(picked);
        controller?.destroy();
    });

    it('keeps a loading submit button disabled and exposes its busy status in a group', async () => {
        const onClick = vi.fn();
        await render(<form><ButtonGroup aria-label="Actions">
            <Button type="submit" isLoading onClick={onClick}>Saving</Button>
        </ButtonGroup></form>);

        const button = container.querySelector('button')!;
        button.click();
        expect(onClick).not.toHaveBeenCalled();
        expect(button.disabled).toBe(true);
        expect(button.type).toBe('submit');
        expect(button.getAttribute('aria-busy')).toBe('true');
        expect(button.querySelector('.btn-spinner')?.getAttribute('aria-hidden')).toBe('true');
    });
});
