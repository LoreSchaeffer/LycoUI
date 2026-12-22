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
    private savedInvalid?: string | null;
    private linkedDescription?: {original: string | null; combined: string};
    private hasBlurred = false;
    private hasEdited = false;
    private hasSubmitted = false;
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
        this.render();
    }

    blur(): void {
        if (!this.hasEdited && !this.hasSubmitted) return;
        this.hasBlurred = true;
        this.render();
    }

    input(): void {
        this.hasEdited = true;
        if (this.hasBlurred || this.hasSubmitted) this.render();
    }

    invalid(): void {
        this.hasSubmitted = true;
        this.render();
    }

    private render(): void {
        const {field} = this;
        const requestedMode = field.dataset.validation;
        const mode: FieldValidationMode = requestedMode === 'valid' || requestedMode === 'invalid' || requestedMode === 'auto'
            ? requestedMode : 'disabled';
        const nativeValid = field.validity.valid;
        const validatorName = field.dataset.validationFn;
        const validator = validatorName ? field.ownerDocument.defaultView?.lycoValidators?.[validatorName] : undefined;
        const active = (this.hasBlurred && this.hasEdited) || this.hasSubmitted;
        const customMessage = mode === 'auto' && active && nativeValid && typeof validator === 'function'
            ? validator(field.value) : undefined;
        const result = resolveFieldValidation({
            mode, hasBlurred: this.hasBlurred, hasEdited: this.hasEdited, hasSubmitted: this.hasSubmitted,
            nativeValid, nativeMessage: field.validationMessage,
            customMessage, explicitMessage: field.dataset.validationMessage,
        });

        this.container.classList.toggle('is-valid', result.state === 'valid');
        this.container.classList.toggle('is-invalid', result.state === 'invalid');
        this.setInvalid(result.state === 'invalid');
        if (!result.message) {
            this.clearMessage();
            return;
        }

        const message = this.message ?? this.createMessage();
        message.className = result.state ? `${this.className} ${this.className}-${result.state}` : this.className;
        message.setAttribute('role', result.state === 'invalid' ? 'alert' : 'status');
        message.textContent = result.message;
        if (!this.message) this.wrapper.append(message);
        this.message = message;
        this.linkMessage(message.id);
    }

    private setInvalid(invalid: boolean): void {
        const current = this.field.getAttribute('aria-invalid');
        if (invalid) {
            if (this.savedInvalid === undefined || current !== 'true') this.savedInvalid = current;
            this.field.setAttribute('aria-invalid', 'true');
        } else if (this.savedInvalid !== undefined) {
            if (current === 'true') setAttribute(this.field, 'aria-invalid', this.savedInvalid);
            this.savedInvalid = undefined;
        }
    }

    private createMessage(): HTMLDivElement {
        const {field} = this;
        const message = field.ownerDocument.createElement('div');
        const base = `${ensureFieldId(field)}-message`;
        const referencedIds: readonly string[] = field.getAttribute('aria-describedby')?.match(/\S+/g) ?? [];
        let id = base;
        let suffix = 0;
        while (field.ownerDocument.getElementById(id) || referencedIds.includes(id)) id = `${base}-${++suffix}`;
        message.id = id;
        return message;
    }

    private linkMessage(id: string): void {
        const current = this.field.getAttribute('aria-describedby');
        if (current === this.linkedDescription?.combined) return;
        if (current?.match(/\S+/g)?.includes(id)) {
            this.linkedDescription = undefined;
            return;
        }
        const combined = fieldDescription(current, id) ?? id;
        this.linkedDescription = {original: current, combined};
        this.field.setAttribute('aria-describedby', combined);
    }

    private clearMessage(): void {
        if (!this.message) return;
        const current = this.field.getAttribute('aria-describedby');
        const ids: readonly string[] = current?.match(/\S+/g) ?? [];
        if (this.linkedDescription && current === this.linkedDescription.combined) {
            setAttribute(this.field, 'aria-describedby', this.linkedDescription.original);
        } else if (ids.includes(this.message.id)) {
            setAttribute(this.field, 'aria-describedby', ids.filter(id => id !== this.message?.id).join(' ') || null);
        }
        this.message.remove();
        this.message = undefined;
        this.linkedDescription = undefined;
    }

    destroy(): void {
        this.clearMessage();
        this.setInvalid(false);
    }
}
