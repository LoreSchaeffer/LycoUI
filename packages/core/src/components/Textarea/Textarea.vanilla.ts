import {BaseController} from '../../vanilla/BaseController';
import {controllerRegistry} from '../../vanilla/controller-registry';
import {elementsInRoot} from '../../vanilla/scoped-dom';
import {createFieldLabel, NativeFieldValidation} from '../Input/InputRenderer';

export function initLycoTextareas(root: ParentNode = document): void {
    elementsInRoot<HTMLTextAreaElement>(root, 'textarea.textarea-custom').forEach(textarea => {
        if (!textarea.parentNode || controllerRegistry.get(textarea, 'textarea')) return;
        controllerRegistry.register(textarea, 'textarea', new LycoTextareaController(textarea));
        textarea.dataset.lycoInitialized = 'true';
    });
}

export class LycoTextareaController extends BaseController {
    private readonly textarea: HTMLTextAreaElement;
    private readonly wrapper: HTMLDivElement;
    private readonly field: HTMLDivElement;
    private readonly originalId: string | null;
    private readonly originallyField: boolean;
    private readonly validation: NativeFieldValidation;

    constructor(textarea: HTMLTextAreaElement) {
        super();
        this.textarea = textarea;
        const document = textarea.ownerDocument;
        this.wrapper = document.createElement('div');
        this.field = document.createElement('div');
        this.originalId = textarea.getAttribute('id');
        this.originallyField = textarea.classList.contains('textarea-field');
        const {label, resize, flat, size, variant = 'primary'} = textarea.dataset;
        const direction = resize === 'none' || resize === 'horizontal' || resize === 'vertical' ? resize : 'both';
        this.wrapper.className = 'textarea-wrapper';
        this.field.className = `textarea textarea-resize-${direction}`;
        if (size === 'sm' || size === 'lg') this.field.classList.add(`textarea-${size}`);
        this.field.classList.toggle('textarea-flat', flat === 'true');
        this.field.classList.toggle('is-disabled', textarea.disabled);
        this.field.classList.toggle('is-readonly', textarea.readOnly);
        this.field.style.setProperty('--textarea-color-base', `var(--${variant}-500, var(--color-${variant}))`);

        textarea.before(this.wrapper);
        textarea.classList.remove('textarea-custom');
        textarea.classList.add('textarea-field');
        this.wrapper.append(this.field);
        this.field.append(textarea);
        if (label) this.field.append(createFieldLabel('textarea-label', textarea, label));
        this.validation = new NativeFieldValidation(textarea, this.wrapper, this.field, 'textarea-message');
        this.syncFilledState();

        this.listen(textarea, 'focus', () => this.field.classList.add('is-focused'));
        this.listen(textarea, 'blur', () => {
            this.field.classList.remove('is-focused');
            this.syncFilledState();
            this.validation.blur();
        });
        this.listen(textarea, 'input', () => {
            this.syncFilledState();
            this.validation.input();
        });
        this.listen(textarea, 'invalid', () => this.validation.invalid());
    }

    private syncFilledState(): void {
        this.field.classList.toggle('is-filled', Boolean(this.textarea.value));
    }

    public override destroy(): void {
        super.destroy();
        this.validation.destroy();
        if (this.originalId === null) this.textarea.removeAttribute('id');
        else this.textarea.setAttribute('id', this.originalId);
        this.textarea.classList.toggle('textarea-field', this.originallyField);
        this.textarea.classList.add('textarea-custom');
        this.wrapper.before(this.textarea);
        this.wrapper.remove();
        delete this.textarea.dataset.lycoInitialized;
    }
}
