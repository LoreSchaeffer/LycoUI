import {BaseController} from '../../vanilla/BaseController';
import {controllerRegistry} from '../../vanilla/controller-registry';
import {elementsInRoot} from '../../vanilla/scoped-dom';
import {createSafeSvg} from '../../utils/safe-content';
import {createFieldLabel, NativeFieldValidation} from './InputRenderer';

export function initLycoInputs(root: ParentNode = document): void {
    const nativeInputs = elementsInRoot<HTMLInputElement>(root, 'input.input-custom');
    nativeInputs.forEach(input => {
        if (input.parentNode && !controllerRegistry.get(input, 'input')) {
            const controller = new LycoInputController(input);
            controllerRegistry.register(input, 'input', controller);
            input.dataset.lycoInitialized = 'true';
        }
    });
}

class LycoInputController extends BaseController {
    private readonly nativeInput: HTMLInputElement;
    private readonly wrapper: HTMLDivElement;
    private readonly container: HTMLDivElement;
    private readonly spinner: HTMLSpanElement;
    private readonly spinnerAdornment: HTMLSpanElement;
    private readonly originalId: string | null;
    private readonly originallyField: boolean;
    private readonly iconStart: HTMLSpanElement | undefined;
    private readonly iconEnd: HTMLSpanElement | undefined;
    private readonly steps: HTMLDivElement | undefined;
    private readonly validation: NativeFieldValidation;
    private loadingSnapshot?: {disabled: boolean; ariaBusy: string | null};

    constructor(nativeInput: HTMLInputElement) {
        super();
        this.nativeInput = nativeInput;
        const document = nativeInput.ownerDocument;
        this.wrapper = document.createElement('div');
        this.container = document.createElement('div');
        this.spinner = document.createElement('span');
        this.spinnerAdornment = document.createElement('span');
        this.originalId = nativeInput.getAttribute('id');
        this.originallyField = nativeInput.classList.contains('input-field');
        this.iconStart = this.buildIcon('start');
        this.iconEnd = this.buildIcon('end');
        if (nativeInput.type === 'number' && nativeInput.dataset.showStepButtons !== 'false') {
            this.steps = this.buildSteps();
        }
        this.spinner.setAttribute('role', 'status');
        this.spinner.setAttribute('aria-label', 'Loading');
        this.spinnerAdornment.append(this.spinner);
        this.buildUI();
        this.syncLoading();
        this.validation = new NativeFieldValidation(nativeInput, this.wrapper, this.container, 'input-message');
        this.bindEvents();
        this.syncFilledState();

        const Observer = document.defaultView?.MutationObserver;
        const observer = Observer && new Observer(() => this.syncLoading());
        observer?.observe(nativeInput, {attributes: true, attributeFilter: ['data-loading', 'data-spinner-placement', 'data-spinner-type']});
        this.addCleanup(() => observer?.disconnect());
    }

    private buildUI(): void {
        const {variant = 'primary', size = 'md', label, flat} = this.nativeInput.dataset;
        this.wrapper.className = 'input-wrapper';
        this.container.className = 'input';
        if (size === 'sm' || size === 'lg') this.container.classList.add(`input-${size}`);
        this.container.classList.toggle('input-flat', flat === 'true');
        this.container.style.setProperty('--input-color-base', `var(--${variant}-500, var(--color-${variant}))`);

        this.nativeInput.before(this.wrapper);
        this.nativeInput.classList.remove('input-custom');
        this.nativeInput.classList.add('input-field');
        this.container.append(this.nativeInput);
        if (label) this.container.append(createFieldLabel('input-label', this.nativeInput, label));
        this.wrapper.append(this.container);
    }

    private buildIcon(position: 'start' | 'end'): HTMLSpanElement | undefined {
        const source = this.nativeInput.getAttribute(`data-icon-${position}`);
        if (!source) return undefined;
        const icon = this.nativeInput.ownerDocument.createElement('span');
        icon.className = `input-icon input-icon-${position}`;
        const svg = createSafeSvg(source);
        if (svg) icon.append(svg);
        return icon;
    }

    private buildSteps(): HTMLDivElement {
        const document = this.nativeInput.ownerDocument;
        const steps = document.createElement('div');
        steps.className = 'input-step-buttons';
        const up = document.createElement('button');
        up.type = 'button';
        up.className = 'input-step-btn input-step-btn-up';
        up.setAttribute('aria-label', 'Increment');
        up.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="18 15 12 9 6 15"/></svg>';
        const down = document.createElement('button');
        down.type = 'button';
        down.className = 'input-step-btn input-step-btn-down';
        down.setAttribute('aria-label', 'Decrement');
        down.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>';
        this.listen(up, 'click', () => this.handleStep(1));
        this.listen(down, 'click', () => this.handleStep(-1));
        steps.append(up, down);
        return steps;
    }

    private syncLoading(): void {
        const input = this.nativeInput;
        const {loading, spinnerType, spinnerPlacement, size} = input.dataset;
        const isLoading = loading === 'true' || loading === '';
        if (isLoading && !this.loadingSnapshot) {
            this.loadingSnapshot = {disabled: input.disabled, ariaBusy: input.getAttribute('aria-busy')};
            input.disabled = true;
            input.setAttribute('aria-busy', 'true');
            this.container.classList.remove('is-focused');
        } else if (!isLoading) {
            this.restoreLoading();
        }

        this.container.classList.toggle('is-loading', isLoading);
        this.container.classList.toggle('is-disabled', this.loadingSnapshot?.disabled ?? input.disabled);
        this.container.classList.toggle('is-readonly', input.readOnly);
        const position = spinnerPlacement === 'start' ? 'start' : 'end';
        this.spinnerAdornment.className = `input-icon input-icon-${position}`;
        this.spinner.className = `spinner spinner-${spinnerType === 'growing' ? 'growing' : 'classic'} input-spinner`;
        if (size === 'sm' || size === 'lg') this.spinner.classList.add(`spinner-${size}`);

        const start = isLoading && position === 'start' ? this.spinnerAdornment : this.iconStart;
        const end = isLoading && position === 'end' ? this.spinnerAdornment : this.iconEnd;
        const steps = !input.disabled && !input.readOnly ? this.steps : undefined;
        this.iconStart?.remove();
        this.iconEnd?.remove();
        this.spinnerAdornment.remove();
        this.steps?.remove();
        if (start) input.before(start);
        if (steps) this.container.append(steps);
        else if (end) this.container.append(end);
        this.container.classList.toggle('input-has-icon-start', Boolean(start));
        this.container.classList.toggle('input-has-icon-end', Boolean(end || steps));
    }

    private restoreLoading(): void {
        if (!this.loadingSnapshot) return;
        this.nativeInput.disabled = this.loadingSnapshot.disabled;
        const {ariaBusy} = this.loadingSnapshot;
        if (ariaBusy === null) this.nativeInput.removeAttribute('aria-busy');
        else this.nativeInput.setAttribute('aria-busy', ariaBusy);
        this.loadingSnapshot = undefined;
    }

    private bindEvents(): void {
        this.listen(this.nativeInput, 'focus', () => this.container.classList.add('is-focused'));
        this.listen(this.nativeInput, 'blur', () => {
            this.container.classList.remove('is-focused');
            this.syncFilledState();
            this.validation.blur();
        });
        this.listen(this.nativeInput, 'input', () => {
            this.syncFilledState();
            this.validation.input();
        });
        this.listen(this.nativeInput, 'invalid', () => this.validation.invalid());
    }

    private handleStep(direction: 1 | -1): void {
        if (this.nativeInput.disabled || this.nativeInput.readOnly) return;
        if (direction === 1) this.nativeInput.stepUp();
        else this.nativeInput.stepDown();
        const InputEvent = this.nativeInput.ownerDocument.defaultView?.Event ?? Event;
        this.nativeInput.dispatchEvent(new InputEvent('input', {bubbles: true}));
        this.nativeInput.dispatchEvent(new InputEvent('change', {bubbles: true}));
    }

    private syncFilledState(): void {
        this.container.classList.toggle('is-filled', this.nativeInput.value.length > 0);
    }

    public override destroy(): void {
        super.destroy();
        this.restoreLoading();
        this.validation.destroy();
        if (this.originalId === null) this.nativeInput.removeAttribute('id');
        else this.nativeInput.setAttribute('id', this.originalId);
        this.nativeInput.classList.toggle('input-field', this.originallyField);
        this.nativeInput.classList.add('input-custom');
        this.wrapper.before(this.nativeInput);
        this.wrapper.remove();
        delete this.nativeInput.dataset.lycoInitialized;
    }
}


