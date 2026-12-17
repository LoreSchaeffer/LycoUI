import {setAriaActiveDescendant} from '../../utils/aria';
import {createSafeSvg} from '../../utils/safe-content';
import {getVariantColor} from '../../utils/theme';
import {BaseController} from '../../vanilla/BaseController';
import {controllerRegistry} from '../../vanilla/controller-registry';
import {elementsInRoot} from '../../vanilla/scoped-dom';
import {createDismissableLayer} from '../../interaction/dismissable-layer';
import {floatingPortalHost, watchFloatingPosition} from '../../interaction/floating-position';
import {
    filterSelectOptions, findSelectableOption, isSelectableOption, resolveSelectDraft, selectOptionLabel,
    SELECT_CHEVRON_POINTS, type SelectModelOption, type SelectValidator,
} from './select-model';

interface NativeOption extends SelectModelOption {
    element: HTMLOptionElement;
    icon?: string;
    variant?: string;
}

const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';
let nextId = 0;

function uniqueId(document: Document, suffix: string): string {
    let id: string;
    do id = `lyco-select-${++nextId}-${suffix}`; while (document.getElementById(id));
    return id;
}

function selectIcon(document: Document, className: string, markup: string | undefined): HTMLSpanElement | null {
    if (!markup) return null;
    const safe = createSafeSvg(markup.replace(/^(\s*<svg\b[^>]*?)\s+xmlns\s*=\s*(['"])http:\/\/www\.w3\.org\/2000\/svg\2/, '$1'));
    if (!safe) return null;
    // The shared parser validates XML tags and attributes. Import namespace-less
    // snippets as SVG elements so pasted HTML icons render as graphics.
    const importSvg = (element: Element): SVGElement => {
        const copy = document.createElementNS(SVG_NAMESPACE, element.localName);
        for (const {name, value} of element.attributes) copy.setAttribute(name, value);
        for (const child of element.childNodes) {
            if (child.nodeType === 1) copy.append(importSvg(child as Element));
            else if (child.nodeType === 3) copy.append(child.textContent ?? '');
        }
        return copy;
    };
    const icon = document.createElement('span');
    icon.className = `select-icon ${className}`;
    icon.setAttribute('aria-hidden', 'true');
    icon.append(importSvg(safe));
    return icon;
}

function createChevron(document: Document): SVGSVGElement {
    const chevron = document.createElementNS(SVG_NAMESPACE, 'svg');
    chevron.classList.add('select-chevron');
    chevron.setAttribute('aria-hidden', 'true');
    chevron.setAttribute('viewBox', '0 0 24 24');
    chevron.setAttribute('fill', 'none');
    chevron.setAttribute('stroke', 'currentColor');
    chevron.setAttribute('stroke-width', '2');
    chevron.setAttribute('stroke-linecap', 'round');
    chevron.setAttribute('stroke-linejoin', 'round');
    const line = document.createElementNS(SVG_NAMESPACE, 'polyline');
    line.setAttribute('points', SELECT_CHEVRON_POINTS);
    chevron.append(line);
    return chevron;
}

function createValidator(select: HTMLSelectElement): SelectValidator | undefined {
    const {validatePattern, validateMessage, validationFn} = select.dataset;
    if (validatePattern === undefined && !validationFn) return undefined;
    const message = validateMessage || 'Invalid value';
    let pattern: RegExp | undefined;
    if (validatePattern !== undefined) {
        try {
            pattern = new RegExp(`^(?:${validatePattern})$`);
        } catch {
            return () => message;
        }
    }
    return value => {
        if (pattern && !pattern.test(value)) return message;
        const validators = select.ownerDocument.defaultView?.lycoValidators;
        const validate = validationFn && validators && Object.prototype.hasOwnProperty.call(validators, validationFn)
            ? validators[validationFn] : undefined;
        return typeof validate === 'function' ? validate(value) : null;
    };
}

export function initLycoSelects(root: ParentNode = document): void {
    const selects = elementsInRoot<HTMLSelectElement>(root, 'select.select-custom');
    selects.forEach(select => {
        if (!select.parentNode || controllerRegistry.get(select, 'select')) return;
        const controller = new LycoSelectController(select);
        controllerRegistry.register(select, 'select', controller);
        select.dataset.lycoInitialized = 'true';
    });
}

export class LycoSelectController extends BaseController {
    private readonly nativeSelect: HTMLSelectElement;
    private readonly document: Document;
    private readonly container: HTMLDivElement;
    private readonly trigger: HTMLDivElement | HTMLButtonElement;
    private readonly control: HTMLInputElement | HTMLButtonElement;
    private readonly content: HTMLSpanElement;
    private readonly dropdown: HTMLUListElement;
    private readonly input: HTMLInputElement | null;
    private readonly value: HTMLSpanElement | null;
    private readonly error: HTMLDivElement;
    private readonly allowCustomValues: boolean;
    private readonly validate?: SelectValidator;
    private readonly describedBy: string | null;
    private readonly authoredInvalid: string | null;
    private visibleOptions: NativeOption[] = [];
    private customOption: HTMLOptionElement | null = null;
    private draft: string | null = null;
    private focusedIndex = -1;
    private openState = false;
    private stopPosition?: () => void;
    private releaseLayer?: () => void;

    constructor(nativeSelect: HTMLSelectElement) {
        super();
        this.nativeSelect = nativeSelect;
        this.document = nativeSelect.ownerDocument;
        const {dataset} = nativeSelect;
        this.container = this.document.createElement('div');
        this.trigger = this.document.createElement(dataset.searchable === 'true' ? 'div' : 'button');
        this.input = dataset.searchable === 'true' ? this.document.createElement('input') : null;
        this.value = this.input ? null : this.document.createElement('span');
        this.control = this.input ?? this.trigger as HTMLButtonElement;
        this.content = this.document.createElement('span');
        this.dropdown = this.document.createElement('ul');
        this.error = this.document.createElement('div');
        this.allowCustomValues = dataset.allowCustom === 'true';
        this.validate = createValidator(nativeSelect);
        this.describedBy = nativeSelect.getAttribute('aria-describedby');
        this.authoredInvalid = nativeSelect.getAttribute('aria-invalid');
        this.build();
        this.syncFromNative();
        this.bindEvents();
    }

    private build(): void {
        const {dataset} = this.nativeSelect;
        this.container.className = `select${dataset.size && dataset.size !== 'md' ? ` select-${dataset.size}` : ''}`;
        if (dataset.variant && dataset.variant !== 'default') {
            const color = getVariantColor(dataset.variant);
            this.container.style.setProperty('--select-color-base', color);
            this.dropdown.style.setProperty('--select-color-base', color);
        }
        this.trigger.className = 'select-trigger';
        this.content.className = 'select-content';
        this.dropdown.className = 'select-dropdown';
        this.dropdown.id = uniqueId(this.document, 'listbox');
        this.dropdown.setAttribute('role', 'listbox');
        this.error.className = 'select-error-message';
        this.error.id = uniqueId(this.document, 'error');
        this.error.setAttribute('role', 'alert');
        this.control.setAttribute('role', 'combobox');
        this.control.setAttribute('aria-haspopup', 'listbox');
        this.control.setAttribute('aria-expanded', 'false');
        this.control.title = this.nativeSelect.title;
        this.control.tabIndex = this.nativeSelect.tabIndex;
        for (const {name, value} of this.nativeSelect.attributes) {
            if (name.startsWith('aria-') && !['aria-hidden', 'aria-haspopup', 'aria-expanded', 'aria-controls', 'aria-activedescendant'].includes(name)) {
                this.control.setAttribute(name, value);
            }
        }
        if (this.nativeSelect.required) this.control.setAttribute('aria-required', 'true');

        if (this.input) {
            this.input.type = 'text';
            this.input.className = 'select-input';
            this.input.placeholder = dataset.placeholder || 'Select an option...';
            this.input.autocomplete = 'off';
            this.input.setAttribute('aria-autocomplete', 'list');
            this.content.append(this.input);
            const chevron = this.document.createElement('button');
            chevron.type = 'button';
            chevron.className = 'select-chevron-btn';
            chevron.tabIndex = -1;
            chevron.setAttribute('aria-label', 'Toggle dropdown');
            chevron.append(createChevron(this.document));
            this.listen(chevron, 'click', event => {
                event.stopPropagation();
                this.toggle();
            });
            this.trigger.append(this.content, chevron);
        } else if (this.value) {
            (this.trigger as HTMLButtonElement).type = 'button';
            this.value.className = 'select-value';
            this.content.append(this.value);
            const chevron = this.document.createElement('span');
            chevron.className = 'select-chevron-btn';
            chevron.setAttribute('aria-hidden', 'true');
            chevron.append(createChevron(this.document));
            this.trigger.append(this.content, chevron);
        }

        this.container.append(this.trigger);
        this.connectLabels();
        const wrappingLabel = this.nativeSelect.closest('label');
        (wrappingLabel ?? this.nativeSelect).after(this.container);

        const tabIndex = this.nativeSelect.getAttribute('tabindex');
        const ariaHidden = this.nativeSelect.getAttribute('aria-hidden');
        const hadHiddenClass = this.nativeSelect.classList.contains('select-native');
        this.nativeSelect.classList.add('select-native');
        this.nativeSelect.tabIndex = -1;
        this.nativeSelect.setAttribute('aria-hidden', 'true');
        this.addCleanup(() => {
            if (!hadHiddenClass) this.nativeSelect.classList.remove('select-native');
            if (tabIndex === null) this.nativeSelect.removeAttribute('tabindex');
            else this.nativeSelect.setAttribute('tabindex', tabIndex);
            if (ariaHidden === null) this.nativeSelect.removeAttribute('aria-hidden');
            else this.nativeSelect.setAttribute('aria-hidden', ariaHidden);
        });
    }

    private connectLabels(): void {
        const labels = Array.from(this.nativeSelect.labels ?? []);
        if (!this.control.hasAttribute('aria-label') && !this.control.hasAttribute('aria-labelledby') && labels.length) {
            const ids = labels.map(label => {
                if (label.id) return label.id;
                const id = uniqueId(this.document, 'label');
                label.id = id;
                this.addCleanup(() => {if (label.id === id) label.removeAttribute('id');});
                return id;
            });
            this.control.setAttribute('aria-labelledby', ids.join(' '));
        }
        for (const label of labels) {
            this.listen(label, 'click', event => {
                const target = event.target as Element;
                if (event.defaultPrevented || target.closest?.('button, input, select, textarea, a[href], [contenteditable]')) return;
                event.preventDefault();
                this.control.focus();
            });
        }
    }

    private bindEvents(): void {
        this.listen(this.nativeSelect, 'change', () => this.syncFromNative());
        this.listen(this.nativeSelect, 'focus', () => this.control.focus());
        this.listen(this.nativeSelect, 'invalid', () => this.control.focus());
        const resetTimers = new Set<ReturnType<typeof setTimeout>>();
        this.listen(this.nativeSelect.getRootNode(), 'reset', event => {
            if (event.target !== this.nativeSelect.form) return;
            const timer = setTimeout(() => {
                resetTimers.delete(timer);
                if (event.defaultPrevented || event.target !== this.nativeSelect.form || !this.container.parentNode) return;
                this.close();
                this.customOption?.remove();
                this.customOption = null;
                this.syncFromNative();
            }, 0);
            resetTimers.add(timer);
        }, true);
        this.addCleanup(() => resetTimers.forEach(timer => clearTimeout(timer)));
        this.listen(this.control, 'keydown', event => this.handleKey(event as KeyboardEvent));
        this.listen(this.trigger, 'click', () => {
            if (this.input) {
                this.input.focus();
                this.open();
            } else this.toggle();
        });
        if (this.input) {
            this.listen(this.input, 'input', () => {
                this.draft = this.input!.value;
                this.showError(null);
                if (!this.openState) this.open();
                else this.renderOptions();
                this.setFocus(findSelectableOption(this.visibleOptions, -1, 1));
            });
        }
        this.listen(this.dropdown, 'click', event => {
            const index = this.getEntryIndex(event);
            const option = this.visibleOptions[index];
            if (isSelectableOption(option)) this.select(option.element);
        });
        this.listen(this.dropdown, 'mouseover', event => {
            const index = this.getEntryIndex(event);
            if (isSelectableOption(this.visibleOptions[index])) this.setFocus(index, false);
        });
    }

    private getEntryIndex(event: Event): number {
        const element = (event.target as Element).closest('li');
        return element?.dataset.index === undefined ? -1 : Number(element.dataset.index);
    }

    private options(): NativeOption[] {
        return Array.from(this.nativeSelect.options, (element, index) => ({
            id: String(index),
            element,
            label: element.label,
            value: element.value,
            icon: element.dataset.icon,
            variant: element.dataset.variant,
            isSpacer: element.hasAttribute('data-spacer'),
            disabled: element.disabled || (element.parentElement?.localName === 'optgroup' && element.parentElement.hasAttribute('disabled')),
        })).filter(option => option.element !== this.customOption);
    }

    private renderOptions(): void {
        this.visibleOptions = filterSelectOptions(this.options(), this.draft ?? '');
        if (!this.visibleOptions.some(option => !option.isSpacer)) {
            const empty = this.document.createElement('li');
            empty.className = 'select-option is-disabled';
            empty.setAttribute('role', 'option');
            empty.setAttribute('aria-disabled', 'true');
            empty.textContent = 'No options found';
            this.dropdown.replaceChildren(empty);
            return;
        }
        this.dropdown.replaceChildren(...this.visibleOptions.map((option, index) => {
            const entry = this.document.createElement('li');
            if (option.isSpacer) {
                entry.className = 'select-spacer';
                entry.setAttribute('role', 'separator');
                return entry;
            }
            entry.id = `${this.dropdown.id}-option-${option.id}`;
            entry.dataset.index = String(index);
            entry.className = 'select-option';
            entry.setAttribute('role', 'option');
            entry.setAttribute('aria-selected', String(option.element.selected));
            entry.classList.toggle('is-selected', option.element.selected);
            if (!isSelectableOption(option)) {
                entry.classList.add('is-disabled');
                entry.setAttribute('aria-disabled', 'true');
            }
            if (option.variant) {
                entry.classList.add('select-option-variant');
                entry.style.setProperty('--select-option-color', getVariantColor(option.variant));
            }
            const icon = selectIcon(this.document, 'select-icon-option', option.icon);
            if (icon) entry.append(icon);
            const label = this.document.createElement('span');
            label.textContent = selectOptionLabel(option);
            entry.append(label);
            return entry;
        }));
    }

    private setFocus(index: number, scroll = true): void {
        this.focusedIndex = index;
        Array.from(this.dropdown.children).forEach((entry, itemIndex) => entry.classList.toggle('is-focused', itemIndex === index));
        const active = this.dropdown.children[index];
        setAriaActiveDescendant(this.control, active?.id || null);
        if (scroll) active?.scrollIntoView?.({block: 'nearest'});
    }

    private isDisabled(): boolean {
        return this.nativeSelect.matches(':disabled');
    }

    private open(direction: 1 | -1 = 1): void {
        if (this.isDisabled() || this.openState) return;
        this.openState = true;
        this.container.classList.add('is-open');
        this.control.setAttribute('aria-expanded', 'true');
        this.control.setAttribute('aria-controls', this.dropdown.id);
        floatingPortalHost(this.container).append(this.dropdown);
        this.renderOptions();
        this.stopPosition = watchFloatingPosition(this.dropdown, this.container, {
            placement: 'bottom', align: 'start', gap: 8, matchAnchorWidth: true, maxHeight: 250,
        });
        this.releaseLayer = createDismissableLayer({
            owner: this.document,
            contains: target => this.container.contains(target) || this.dropdown.contains(target),
            onDismiss: reason => {
                if (reason === 'escape') {
                    this.close();
                    this.syncFromNative();
                } else this.finishEditing();
            },
        });
        const selected = this.visibleOptions.findIndex(option => option.element.selected);
        this.setFocus(findSelectableOption(this.visibleOptions, selected, direction, true));
    }

    private close(): void {
        this.stopPosition?.();
        this.releaseLayer?.();
        this.stopPosition = undefined;
        this.releaseLayer = undefined;
        this.openState = false;
        this.container.classList.remove('is-open');
        this.control.setAttribute('aria-expanded', 'false');
        this.control.removeAttribute('aria-controls');
        this.setFocus(-1, false);
        this.dropdown.remove();
    }

    private toggle(): void {
        if (this.isDisabled()) return;
        this.control.focus();
        if (this.openState) this.finishEditing();
        else this.open();
    }

    private select(option: HTMLOptionElement, custom = false): void {
        if (this.isDisabled()) return;
        const changed = custom || !option.selected;
        option.selected = true;
        if (this.customOption && this.customOption !== option) {
            this.customOption.remove();
        }
        this.customOption = custom ? option : null;
        this.close();
        this.syncFromNative();
        if (changed) {
            const SelectEvent = this.document.defaultView?.Event ?? Event;
            this.nativeSelect.dispatchEvent(new SelectEvent('input', {bubbles: true}));
            this.nativeSelect.dispatchEvent(new SelectEvent('change', {bubbles: true}));
        }
    }

    private commitDraft(): boolean {
        if (this.draft === null || this.draft === this.nativeSelect.selectedOptions[0]?.label) {
            this.syncFromNative();
            return true;
        }
        const result = resolveSelectDraft(this.options(), this.draft, this.allowCustomValues, this.validate);
        if (result && 'error' in result) {
            this.showError(result.error);
            return false;
        }
        if (result && 'option' in result) {
            this.select(result.option.element);
        } else if (result) {
            const option = this.document.createElement('option');
            option.value = result.value;
            option.text = result.value;
            this.nativeSelect.add(option);
            this.select(option, true);
        } else {
            this.syncFromNative();
        }
        return true;
    }

    private finishEditing(): void {
        if (this.input) this.commitDraft();
        this.close();
    }

    private showError(message: string | null): void {
        this.container.classList.toggle('is-error', Boolean(message));
        if (message) {
            this.error.textContent = message;
            this.container.append(this.error);
            this.control.setAttribute('aria-invalid', 'true');
            this.control.setAttribute('aria-describedby', [this.describedBy, this.error.id].filter(Boolean).join(' '));
        } else {
            this.error.remove();
            if (this.authoredInvalid === null) this.control.removeAttribute('aria-invalid');
            else this.control.setAttribute('aria-invalid', this.authoredInvalid);
            if (this.describedBy === null) this.control.removeAttribute('aria-describedby');
            else this.control.setAttribute('aria-describedby', this.describedBy);
        }
    }

    private syncFromNative(): void {
        const selected = this.nativeSelect.selectedOptions[0];
        const disabled = this.isDisabled();
        this.draft = null;
        this.showError(null);
        this.control.disabled = disabled;
        this.container.classList.toggle('is-disabled', disabled);
        const chevron = this.trigger.querySelector<HTMLButtonElement>('button.select-chevron-btn');
        if (chevron) chevron.disabled = disabled;
        if (this.input) this.input.value = selected?.disabled && selected.value === '' ? '' : selected?.label ?? '';
        if (this.value) {
            this.value.textContent = selected?.label || this.nativeSelect.dataset.placeholder || 'Select an option...';
            this.value.classList.toggle('select-placeholder', !selected?.label);
        }
        this.content.querySelector('.select-icon-start')?.remove();
        const icon = selectIcon(this.document, 'select-icon-start', selected?.dataset.icon || this.nativeSelect.dataset.icon);
        if (icon) this.content.prepend(icon);
        if (this.openState) {
            this.renderOptions();
            this.setFocus(this.visibleOptions.findIndex(option => option.element.selected && isSelectableOption(option)), false);
        }
    }

    private handleKey(event: KeyboardEvent): void {
        if (this.isDisabled() || event.isComposing) return;
        switch (event.key) {
            case 'Enter':
            case ' ': {
                if (event.key === ' ' && this.input) return;
                event.preventDefault();
                const option = this.visibleOptions[this.focusedIndex];
                if (!this.openState) this.open();
                else if (isSelectableOption(option)) this.select(option.element);
                else if (this.input && this.allowCustomValues && this.commitDraft()) this.close();
                break;
            }
            case 'ArrowDown':
            case 'ArrowUp': {
                event.preventDefault();
                const direction = event.key === 'ArrowDown' ? 1 : -1;
                if (!this.openState) this.open(direction);
                else this.setFocus(findSelectableOption(this.visibleOptions, this.focusedIndex, direction));
                break;
            }
            case 'Escape':
                if (!this.openState && this.draft === null) return;
                event.preventDefault();
                this.close();
                this.syncFromNative();
                break;
            case 'Tab':
                if (this.openState) this.finishEditing();
                break;
        }
    }

    public override destroy(): void {
        this.close();
        super.destroy();
        this.container.remove();
        delete this.nativeSelect.dataset.lycoInitialized;
    }
}
