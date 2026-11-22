import {controllerRegistry} from '../../vanilla/controller-registry';
import {elementsInRoot} from '../../vanilla/scoped-dom';
import {dispatchDropChange, isDropChange, selectDroppedFiles, selectPickedFiles, type FileUploadDetail} from './file-selection';

export function initLycoFileUploads(root: ParentNode = document): void {
    const selector = 'label.fileupload, label[data-lyco-file-upload]';
    const dropzones = elementsInRoot<HTMLLabelElement>(root, selector);

    dropzones.forEach(dropzone => {
        if (!controllerRegistry.get(dropzone, 'file-upload')) {
            controllerRegistry.register(dropzone, 'file-upload', new LycoFileUploadController(dropzone));
            dropzone.dataset.lycoInitialized = 'true';
        }
    });
}

/**
 * Controller for the Vanilla JS LycoFileUpload component.
 */
export class LycoFileUploadController {
    private readonly container: HTMLLabelElement;
    private readonly input: HTMLInputElement | null;
    private readonly originalDragActive: boolean;
    private isDragActive = false;

    private readonly _onDragEnter: (e: DragEvent) => void;
    private readonly _onDragLeave: (e: DragEvent) => void;
    private readonly _onDragOver: (e: DragEvent) => void;
    private readonly _onDrop: (e: DragEvent) => void;
    private readonly _onKeyDown: (e: KeyboardEvent) => void;
    private readonly _onChange: (e: Event) => void;

    constructor(container: HTMLLabelElement) {
        this.container = container;
        this.input = container.querySelector<HTMLInputElement>('input[type="file"]');
        this.originalDragActive = container.classList.contains('is-drag-active');

        this._onDragEnter = (e) => this.handleDragEnter(e);
        this._onDragLeave = (e) => this.handleDragLeave(e);
        this._onDragOver = (e) => this.handleDragOver(e);
        this._onDrop = (e) => this.handleDrop(e);
        this._onKeyDown = (e) => this.handleKeyDown(e);
        this._onChange = (e) => {
            if (this.input && !this.isDisabled() && !isDropChange(e)) {
                this.publish(selectPickedFiles(this.input));
            }
        };

        this.bindEvents();
    }

    private bindEvents(): void {
        this.container.addEventListener('dragenter', this._onDragEnter);
        this.container.addEventListener('dragleave', this._onDragLeave);
        this.container.addEventListener('dragover', this._onDragOver);
        this.container.addEventListener('drop', this._onDrop);
        this.container.addEventListener('keydown', this._onKeyDown);
        this.input?.addEventListener('change', this._onChange);
    }

    private handleDragEnter(e: DragEvent): void {
        e.preventDefault();
        e.stopPropagation();
        if (this.isDisabled()) return;
        this.setDragActive(true);
    }

    private handleDragLeave(e: DragEvent): void {
        e.preventDefault();
        e.stopPropagation();
        if (this.isDisabled()) return;

        // Prevent flickering when dragging over child elements
        if (this.container.contains(e.relatedTarget as Node)) {
            return;
        }
        this.setDragActive(false);
    }

    private handleDragOver(e: DragEvent): void {
        e.preventDefault();
        e.stopPropagation();
        if (this.isDisabled()) return;
        if (!this.isDragActive) {
            this.setDragActive(true);
        }
    }

    private handleDrop(e: DragEvent): void {
        e.preventDefault();
        e.stopPropagation();
        if (this.isDisabled()) return;
        this.setDragActive(false);

        if (!this.input || !e.dataTransfer?.files) return;
        const detail = selectDroppedFiles(this.input, e.dataTransfer.files);
        if (detail.files.length === 0) return;
        const legacyFiles = detail.inputSynced ? this.input.files : null;
        const files = legacyFiles ?? Object.assign([...detail.files], {item: (index: number) => detail.files[index] ?? null});
        const legacyDetail = {...detail, files};

        if (detail.inputSynced) dispatchDropChange(this.input);
        this.publish(detail);
        const UploadEvent = this.container.ownerDocument.defaultView?.CustomEvent ?? CustomEvent;
        this.container.dispatchEvent(new UploadEvent('lyco:drop', {
            detail: legacyDetail,
            bubbles: true
        }));
    }

    private publish(detail: FileUploadDetail): void {
        if (detail.files.length > 0) {
            const UploadEvent = this.container.ownerDocument.defaultView?.CustomEvent ?? CustomEvent;
            this.container.dispatchEvent(new UploadEvent('lyco:file-upload', {detail, bubbles: true}));
        }
    }

    private handleKeyDown(e: KeyboardEvent): void {
        if (this.isDisabled()) return;
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            this.input?.click();
        }
    }

    private isDisabled(): boolean {
        return this.container.classList.contains('is-disabled') || (this.input?.matches(':disabled') ?? false);
    }

    private setDragActive(active: boolean): void {
        this.isDragActive = active;
        if (active) {
            this.container.classList.add('is-drag-active');
        } else {
            this.container.classList.remove('is-drag-active');
        }
    }

    public destroy(): void {
        this.container.removeEventListener('dragenter', this._onDragEnter);
        this.container.removeEventListener('dragleave', this._onDragLeave);
        this.container.removeEventListener('dragover', this._onDragOver);
        this.container.removeEventListener('drop', this._onDrop);
        this.container.removeEventListener('keydown', this._onKeyDown);
        this.input?.removeEventListener('change', this._onChange);
        this.setDragActive(this.originalDragActive);
        delete this.container.dataset.lycoInitialized;
    }
}
