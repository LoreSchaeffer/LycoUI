import './ColorPicker.scss';
import {BaseController} from '../../vanilla/BaseController';
import {controllerRegistry} from '../../vanilla/controller-registry';
import {elementsInRoot} from '../../vanilla/scoped-dom';
import {focusPickerContents, isPickerTabBoundary} from '../DatePicker/picker-popover-focus';
import {getPickerPopoverStyles, observePickerPopoverPosition} from '../DatePicker/picker-popover-position';
import {defaultColor, normalizeColor, normalizeSwatches} from './color-model';

const selector = 'input[data-lyco-colorpicker]';
let nextPopoverId = 0;

export function initLycoColorPickers(root: ParentNode = document): void {
    const inputs = elementsInRoot<HTMLInputElement>(root, selector);
    for (const input of inputs) {
        if (input.namespaceURI === 'http://www.w3.org/1999/xhtml' &&
            input.getAttribute('type')?.toLowerCase() === 'color' &&
            input.parentNode && !controllerRegistry.get(input, 'colorpicker')) {
            controllerRegistry.register(input, 'colorpicker', new LycoColorPickerController(input));
        }
    }
}

export class LycoColorPickerController extends BaseController {
    private readonly source: HTMLInputElement;
    private readonly root: HTMLSpanElement;
    private readonly preview: HTMLSpanElement;
    private readonly editor: HTMLInputElement | null;
    private readonly button: HTMLButtonElement | null;
    private readonly dialog: HTMLDivElement | null;
    private readonly nativeChoice: HTMLInputElement | null;
    private readonly doc: Document;
    private stopTracking: (() => void) | undefined;
    private opening = 0;

    constructor(source: HTMLInputElement) {
        super();
        this.source = source;
        this.doc = source.ownerDocument;
        const compact = source.hasAttribute('data-lyco-compact') && source.getAttribute('data-lyco-compact') !== 'false';
        const swatches = normalizeSwatches((source.getAttribute('data-lyco-swatches') ?? '').split(/,(?![^()]*\))/));
        const native = source.type === 'color';
        const hasDialog = swatches.length > 0 || (compact && !native);
        const directNative = native && !hasDialog;
        const label = source.getAttribute('aria-label') || source.labels?.[0]?.textContent?.trim() || 'Choose color';
        const labelledBy = source.getAttribute('aria-labelledby');
        const originalClass = source.getAttribute('class');
        const originalTabIndex = source.getAttribute('tabindex');
        const originalAriaHidden = source.getAttribute('aria-hidden');

        this.root = this.doc.createElement('span');
        this.root.className = compact ? 'color-picker is-compact' : 'color-picker';
        this.preview = this.doc.createElement('span');
        this.preview.className = 'color-picker-preview';
        this.preview.setAttribute('aria-hidden', 'true');
        this.editor = !compact || !native ? this.doc.createElement('input') : null;
        this.button = hasDialog ? this.doc.createElement('button') : null;
        this.dialog = hasDialog ? this.doc.createElement('div') : null;
        this.nativeChoice = hasDialog && native ? this.doc.createElement('input') : null;

        source.before(this.root);
        if (directNative) {
            const slot = this.doc.createElement('span');
            slot.className = 'color-picker-native-slot';
            source.classList.add('color-picker-native-trigger');
            // Preserve the source as the first labelable element for an enclosing <label>.
            slot.append(source, this.preview);
            this.root.append(slot);
        } else {
            source.classList.add('color-picker-source');
            source.tabIndex = -1;
            source.setAttribute('aria-hidden', 'true');
            this.root.append(source);
            if (!compact) this.root.append(this.preview);
            this.listen(source, 'click', event => {
                if (this.disabled) return;
                event.preventDefault();
                if (this.button) this.open();
                else this.editor?.focus();
            });
        }

        if (this.editor) {
            this.editor.className = 'color-picker-input';
            this.editor.setAttribute('aria-label', 'Color value');
            for (const type of ['input', 'change']) this.listen(this.editor, type, event => event.stopPropagation());
            const commitText = () => this.commit(this.editor!.value);
            this.listen(this.editor, 'blur', commitText);
            this.listen(this.editor, 'keydown', event => {
                if ((event as KeyboardEvent).key !== 'Enter') return;
                event.preventDefault();
                commitText();
            });
            if (!compact) this.root.append(this.editor);
        }

        if (this.button && this.dialog) {
            const {button, dialog} = this;
            let id: string;
            do { id = 'lyco-color-dialog-' + ++nextPopoverId; } while (this.doc.getElementById(id));
            dialog.id = id;
            dialog.className = 'color-picker-dropdown';
            dialog.setAttribute('role', 'dialog');
            dialog.tabIndex = -1;
            dialog.setAttribute('aria-label', label);
            dialog.hidden = true;
            button.type = 'button';
            button.className = 'color-picker-trigger';
            button.setAttribute('aria-label', label);
            if (labelledBy) {
                button.setAttribute('aria-labelledby', labelledBy);
                dialog.setAttribute('aria-labelledby', labelledBy);
            }
            button.setAttribute('aria-controls', id);
            button.setAttribute('aria-haspopup', 'dialog');
            button.setAttribute('aria-expanded', 'false');
            if (compact) button.append(this.preview);
            else button.innerHTML = '<svg class="color-picker-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"/></svg>';
            this.root.append(button);
            (this.root.closest('dialog') ?? this.doc.body).append(dialog);

            if (swatches.length) {
                const grid = this.doc.createElement('div');
                grid.className = 'color-picker-swatches';
                for (const swatch of swatches) {
                    const option = this.doc.createElement('button');
                    option.type = 'button';
                    option.className = 'color-picker-swatch';
                    option.dataset.color = swatch;
                    option.style.backgroundColor = swatch;
                    option.setAttribute('aria-label', 'Select ' + swatch);
                    this.listen(option, 'click', () => {
                        if (this.disabled) return;
                        this.commit(swatch);
                        this.close(true);
                    });
                    grid.append(option);
                }
                dialog.append(grid);
            }

            if (this.nativeChoice) {
                this.nativeChoice.type = 'color';
                this.nativeChoice.className = 'color-picker-native';
                this.nativeChoice.setAttribute('aria-label', 'Custom color');
                let pendingNativeChange = false;
                const forwardInput = (event: Event) => {
                    event.stopPropagation();
                    if (this.writeColor((event.target as HTMLInputElement).value)) {
                        pendingNativeChange = true;
                        this.source.dispatchEvent(new Event('input', {bubbles: true, composed: true}));
                    }
                };
                this.listen(this.nativeChoice, 'input', forwardInput);
                this.listen(this.nativeChoice, 'change', event => {
                    if (this.disabled) {
                        pendingNativeChange = false;
                        event.stopPropagation();
                        return;
                    }
                    forwardInput(event);
                    if (pendingNativeChange) {
                        pendingNativeChange = false;
                        this.source.dispatchEvent(new Event('change', {bubbles: true}));
                    }
                });
                dialog.append(this.nativeChoice);
            }
            if (compact && this.editor) dialog.append(this.editor);

            this.listen(button, 'click', () => dialog.hidden ? this.open() : this.close(true));
            this.listen(dialog, 'keydown', event => {
                const keyEvent = event as KeyboardEvent;
                if (keyEvent.key === 'Escape') {
                    keyEvent.preventDefault();
                    keyEvent.stopPropagation();
                } else if (keyEvent.key === 'Tab' && isPickerTabBoundary(dialog, keyEvent.shiftKey)) {
                    if (keyEvent.shiftKey) keyEvent.preventDefault();
                } else {
                    return;
                }
                this.close(true);
            });
        }

        this.listen(source, 'input', () => this.sync());
        this.listen(source, 'change', () => this.sync());
        const resetTimers = new Set<ReturnType<typeof setTimeout>>();
        this.listen(source.getRootNode(), 'reset', event => {
            if (event.target !== source.form) return;
            const opening = this.opening;
            const timer = setTimeout(() => {
                resetTimers.delete(timer);
                if (event.defaultPrevented || event.target !== source.form) return;
                this.sync();
                if (opening === this.opening) this.close(this.dialog?.contains(this.doc.activeElement));
            }, 0);
            resetTimers.add(timer);
        }, true);

        const Observer = this.doc.defaultView?.MutationObserver;
        const observer = Observer && new Observer(() => this.syncDisabled());
        if (observer) {
            observer.observe(source, {attributes: true, attributeFilter: ['disabled']});
            for (let parent = this.root.parentElement; parent; parent = parent.parentElement) {
                if (parent.localName === 'fieldset') observer.observe(parent, {attributes: true, attributeFilter: ['disabled']});
            }
        }

        this.addCleanup(() => {
            this.close();
            observer?.disconnect();
            resetTimers.forEach(timer => clearTimeout(timer));
            this.dialog?.remove();
            if (originalClass === null) source.removeAttribute('class');
            else source.setAttribute('class', originalClass);
            if (originalTabIndex === null) source.removeAttribute('tabindex');
            else source.setAttribute('tabindex', originalTabIndex);
            if (originalAriaHidden === null) source.removeAttribute('aria-hidden');
            else source.setAttribute('aria-hidden', originalAriaHidden);
            if (this.root.contains(source)) this.root.replaceWith(source);
            else this.root.remove();
        });

        this.sync();
        this.syncDisabled();
    }

    private get disabled(): boolean {
        return this.source.matches(':disabled');
    }

    private syncDisabled(): void {
        const disabled = this.disabled;
        this.root.classList.toggle('is-disabled', disabled);
        if (this.editor) this.editor.disabled = disabled;
        if (this.button) this.button.disabled = disabled;
        if (this.nativeChoice) this.nativeChoice.disabled = disabled;
        if (disabled) this.close();
    }

    private sync(): void {
        const color = normalizeColor(this.source.value) ?? defaultColor;
        if (this.source.type !== 'color') this.source.value = color.toLowerCase();
        this.preview.style.backgroundColor = color;
        if (this.editor) this.editor.value = color;
        if (this.nativeChoice && normalizeColor(this.nativeChoice.value) !== color) this.nativeChoice.value = color;
        for (const swatch of this.dialog?.querySelectorAll<HTMLButtonElement>('.color-picker-swatch') ?? []) {
            swatch.setAttribute('aria-pressed', String(swatch.dataset.color === color));
        }
    }

    private writeColor(raw: string): boolean {
        if (this.disabled) return false;
        const color = normalizeColor(raw);
        const previous = normalizeColor(this.source.value);
        if (!color || color === previous) {
            this.sync();
            return false;
        }
        this.source.value = color.toLowerCase();
        this.sync();
        return true;
    }

    private commit(raw: string): void {
        if (!this.writeColor(raw)) return;
        this.source.dispatchEvent(new Event('input', {bubbles: true, composed: true}));
        this.source.dispatchEvent(new Event('change', {bubbles: true}));
    }

    private open(): void {
        const {button, dialog, doc} = this;
        if (this.disabled || !button || !dialog?.hidden) return;
        this.opening += 1;
        this.sync();
        dialog.hidden = false;
        button.setAttribute('aria-expanded', 'true');
        const updatePosition = () => Object.assign(dialog.style, getPickerPopoverStyles(this.root, dialog, 0));
        updatePosition();
        focusPickerContents(dialog);
        const stopPosition = observePickerPopoverPosition(doc, updatePosition);
        const pressEvents = doc.defaultView && 'PointerEvent' in doc.defaultView ? ['pointerdown'] : ['mousedown', 'touchstart'];
        const dismissOutside = (event: Event) => {
            const target = event.target as Node | null;
            if (!this.root.contains(target) && !dialog.contains(target)) this.close();
        };
        for (const event of [...pressEvents, 'focusin']) doc.addEventListener(event, dismissOutside, true);
        this.stopTracking = () => {
            stopPosition();
            for (const event of [...pressEvents, 'focusin']) doc.removeEventListener(event, dismissOutside, true);
        };
    }

    private close(restoreFocus = false): void {
        if (!this.dialog || this.dialog.hidden) return;
        this.stopTracking?.();
        this.stopTracking = undefined;
        this.dialog.hidden = true;
        this.button?.setAttribute('aria-expanded', 'false');
        if (restoreFocus) this.button?.focus();
    }
}
