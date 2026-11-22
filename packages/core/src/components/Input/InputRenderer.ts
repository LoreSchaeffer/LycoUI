import {resolveFieldValidation, type FieldValidationMode} from '../../interaction/field-validation';

type NativeField = HTMLInputElement | HTMLTextAreaElement;

let fieldId = 0;

export function ensureFieldId(field: NativeField): string {
    if (!field.id) {
        let id: string;
        do {
            id = `lyco-${field.localName}-${++fieldId}`;
        } while (field.ownerDocument.getElementById(id));
        field.id = id;
    }
    return field.id;
}

export function createFieldLabel(className: string, field: NativeField, text: string): HTMLLabelElement {
    const document = field.ownerDocument;
    const label = document.createElement('label');
    label.className = className;
    label.htmlFor = ensureFieldId(field);
    label.append(text);
    if (field.required) {
        const required = document.createElement('span');
        required.className = className.replace(/-label$/, '-required');
        required.setAttribute('aria-hidden', 'true');
        required.textContent = ' *';
        label.append(required);
    }
    return label;
}

export function fieldDescription(describedBy?: string | null, messageId?: string): string | undefined {
    if (!messageId) return describedBy ?? undefined;
    return [...new Set([...(describedBy?.match(/\S+/g) ?? []), messageId])].join(' ');
}

function setAttribute(element: HTMLElement, name: string, value: string | null | undefined): void {
    if (value == null) element.removeAttribute(name);
    else element.setAttribute(name, value);
}

export class NativeFieldValidation {
    private readonly field: NativeField;
    private readonly wrapper: HTMLElement;
    private readonly container: HTMLElement;
    private readonly className: string;
    private readonly originalDescription: string | null;
    private readonly originalInvalid: string | null;
    private hasBlurred = false;
    private message?: HTMLDivElement;

    constructor(
        field: NativeField,
        wrapper: HTMLElement,
        container: HTMLElement,
        className: string,
    ) {
        this.field = field;
        this.wrapper = wrapper;
        this.container = container;
        this.className = className;
        this.originalDescription = field.getAttribute('aria-describedby');
        this.originalInvalid = field.getAttribute('aria-invalid');
        this.render();
    }

    blur(): void {
        this.hasBlurred = true;
        this.render();
    }

    input(): void {
        if (this.hasBlurred) this.render();
    }

    private render(): void {
        const {field} = this;
        const requestedMode = field.dataset.validation;
        const mode: FieldValidationMode = requestedMode === 'valid' || requestedMode === 'invalid' || requestedMode === 'auto'
            ? requestedMode : 'disabled';
        const nativeValid = field.validity.valid;
        const validatorName = field.dataset.validationFn;
        const validator = validatorName ? field.ownerDocument.defaultView?.lycoValidators?.[validatorName] : undefined;
        const customMessage = mode === 'auto' && this.hasBlurred && nativeValid && typeof validator === 'function'
            ? validator(field.value) : undefined;
        const result = resolveFieldValidation({
            mode, hasBlurred: this.hasBlurred, nativeValid, nativeMessage: field.validationMessage,
            customMessage, explicitMessage: field.dataset.validationMessage,
        });

        this.container.classList.toggle('is-valid', result.state === 'valid');
        this.container.classList.toggle('is-invalid', result.state === 'invalid');
        setAttribute(field, 'aria-invalid', result.state === 'invalid' ? 'true' : this.originalInvalid);
        if (!result.message) {
            this.message?.remove();
            this.message = undefined;
            setAttribute(field, 'aria-describedby', this.originalDescription);
            return;
        }

        const message = this.message ?? field.ownerDocument.createElement('div');
        message.id = `${ensureFieldId(field)}-message`;
        message.className = result.state ? `${this.className} ${this.className}-${result.state}` : this.className;
        message.setAttribute('role', result.state === 'invalid' ? 'alert' : 'status');
        message.textContent = result.message;
        if (!this.message) this.wrapper.append(message);
        this.message = message;
        setAttribute(field, 'aria-describedby', fieldDescription(this.originalDescription, message.id));
    }

    destroy(): void {
        this.message?.remove();
        setAttribute(this.field, 'aria-describedby', this.originalDescription);
        setAttribute(this.field, 'aria-invalid', this.originalInvalid);
    }
}
