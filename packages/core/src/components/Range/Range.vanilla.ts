import {controllerRegistry} from '../../vanilla/controller-registry';
import {elementsInRoot, preserveDomAttributes} from '../../vanilla/scoped-dom';
import {getRangeState, listenForRangeReset} from './range-value';

export function initLycoRanges(root: ParentNode = document): void {
    const nativeRanges = elementsInRoot<HTMLInputElement>(root, 'input[type="range"].range-custom');
    nativeRanges.forEach(range => {
        if (range.parentNode && !controllerRegistry.get(range, 'range')) {
            controllerRegistry.register(range, 'range', new LycoRangeController(range));
            range.dataset.lycoInitialized = 'true';
        }
    });
}

class LycoRangeController {
    private readonly nativeInput: HTMLInputElement;
    private readonly customContainer: HTMLDivElement;
    private tooltipValue?: HTMLSpanElement;

    private readonly _onInput: () => void;
    private readonly removeResetListener: () => void;
    private readonly restoreAttributes: () => void;

    constructor(nativeInput: HTMLInputElement) {
        this.nativeInput = nativeInput;
        this.customContainer = nativeInput.ownerDocument.createElement('div');
        this.restoreAttributes = preserveDomAttributes(nativeInput, ['class', 'aria-valuemin', 'aria-valuemax', 'aria-valuenow']);
        this._onInput = () => this.sync();

        this.buildUI();
        this.bindEvents();
        this.removeResetListener = listenForRangeReset(nativeInput, this._onInput);
        this.sync();
    }

    private buildUI(): void {
        const document = this.nativeInput.ownerDocument;
        const variant = this.nativeInput.getAttribute('data-variant') || 'primary';
        const size = this.nativeInput.getAttribute('data-size') || 'md';
        const tooltipSize = this.nativeInput.getAttribute('data-tooltip-size') || 'md';
        const filled = this.nativeInput.getAttribute('data-filled') !== 'false';
        const showTooltip = this.nativeInput.getAttribute('data-show-tooltip') !== 'false';

        this.customContainer.className = `range ${size !== 'md' ? `range-${size}` : ''} range-tooltip-${tooltipSize}`;
        this.customContainer.style.setProperty('--range-color-base', `var(--${variant}-500, var(--color-${variant}))`);
        if (!filled) {
            this.customContainer.classList.add('range-unfilled');
        }
        if (this.nativeInput.disabled) {
            this.customContainer.classList.add('is-disabled');
        }

        this.nativeInput.parentNode?.insertBefore(this.customContainer, this.nativeInput);

        this.nativeInput.classList.remove('lyco-range-custom');
        this.nativeInput.classList.add('range-input');

        this.customContainer.appendChild(this.nativeInput);

        if (showTooltip) {
            const tooltip = document.createElement('div');
            tooltip.className = 'range-tooltip';
            tooltip.setAttribute('aria-hidden', 'true');

            this.tooltipValue = document.createElement('span');
            this.tooltipValue.className = 'range-tooltip-value';

            tooltip.appendChild(this.tooltipValue);
            this.customContainer.appendChild(tooltip);
        }
    }

    private bindEvents(): void {
        this.nativeInput.addEventListener('input', this._onInput);
    }

    private sync(): void {
        const {min, max, value, percent} = getRangeState(this.nativeInput.min, this.nativeInput.max, this.nativeInput.valueAsNumber);

        this.customContainer.style.setProperty('--range-progress', `${percent}%`);
        this.customContainer.style.setProperty('--range-progress-ratio', `${percent / 100}`);
        this.nativeInput.setAttribute('aria-valuenow', value.toString());
        this.nativeInput.setAttribute('aria-valuemin', min.toString());
        this.nativeInput.setAttribute('aria-valuemax', max.toString());

        let displayValue: string | number = value;

        const formatterName = this.nativeInput.getAttribute('data-tooltip-format');
        const formatter = formatterName ? this.nativeInput.ownerDocument.defaultView?.lycoFormatters?.[formatterName] : undefined;
        if (typeof formatter === 'function') {
            displayValue = formatter(value);
        }

        const displayString = String(displayValue);
        if (this.tooltipValue) {
            this.tooltipValue.textContent = displayString;
            this.customContainer.style.setProperty('--char-count', displayString.length.toString());
        }
    }

    public destroy(): void {
        this.removeResetListener();
        this.nativeInput.removeEventListener('input', this._onInput);
        this.restoreAttributes();
        this.customContainer.parentNode?.insertBefore(this.nativeInput, this.customContainer);
        this.customContainer.remove();
        delete this.nativeInput.dataset.lycoInitialized;
    }
}


