import {openModalLayer} from '../../interaction/modal-layer';
import {BaseController} from '../../vanilla/BaseController';
import {controllerRegistry} from '../../vanilla/controller-registry';
import {elementsInRoot, preserveDomAttributes} from '../../vanilla/scoped-dom';
import {holdModalBodyClass, observeModalLabels} from './modal-accessibility';

/** Extends HTMLElement to include the attached controller reference. */
interface LycoModalElement extends HTMLElement {
    lycoModal?: LycoModalController;
}

export function initLycoModals(root: ParentNode = document): void {
    const modals = elementsInRoot(root, '.modal');
    modals.forEach(modal => {
        if (!controllerRegistry.get(modal, 'modal')) {
            const controller = new LycoModalController(modal);
            (modal as LycoModalElement).lycoModal = controller;
            controllerRegistry.register(modal, 'modal', controller);
            modal.dataset.lycoInitialized = 'true';
        }
    });

    const toggles = elementsInRoot(root, '[data-lyco-toggle="modal"]');
    toggles.forEach(toggle => {
        if (controllerRegistry.get(toggle, 'modal-trigger')) return;
        const trigger = new BaseController();
        trigger.addCleanup(preserveDomAttributes(toggle, ['data-lyco-toggle-initialized']));
        trigger.listen(toggle, 'click', ((e: Event) => {
            const targetSelector = toggle.getAttribute('data-lyco-target');
            if (!targetSelector) return;

            let targetModal: HTMLElement | undefined;
            try {
                targetModal = elementsInRoot(root, targetSelector)[0]
                    ?? toggle.ownerDocument.querySelector<HTMLElement>(targetSelector) ?? undefined;
            } catch {
                return;
            }
            const controller = targetModal && controllerRegistry.get(targetModal, 'modal') as LycoModalController | undefined;
            if (controller) {
                e.preventDefault();
                controller.show(toggle);
            }
        }) as EventListener);
        controllerRegistry.register(toggle, 'modal-trigger', trigger);
        toggle.dataset.lycoToggleInitialized = 'true';
    });
}

/**
 * Controller for the Vanilla JS LycoModal component.
 */
export class LycoModalController extends BaseController {
    private readonly modal: HTMLElement;
    private isOpen: boolean = false;
    private pointerDownInsideModal: boolean = false;
    private disposeLayer?: () => void;

    private readonly _onBackdropClick: (e: MouseEvent) => void;
    private readonly _onCloseClick: (e: MouseEvent) => void;

    constructor(modalElement: HTMLElement) {
        super();
        this.modal = modalElement;
        this.addCleanup(preserveDomAttributes(modalElement, ['role', 'aria-modal', 'aria-hidden', 'class', 'style', 'tabindex']));
        this.modal.setAttribute('role', this.modal.getAttribute('role') || 'dialog');
        this.modal.setAttribute('aria-modal', 'true');
        if (!this.modal.hasAttribute('tabindex')) this.modal.tabIndex = -1;

        this._onBackdropClick = (e: MouseEvent) => this.handleBackdropClick(e);
        this._onCloseClick = (e: MouseEvent) => {
            e.preventDefault();
            const target = e.currentTarget as HTMLElement;
            if (!target.matches('button, a, input, select, textarea, summary') && e.target !== target) return;
            this.hide();
        };

        if (this.modal.style.display !== 'none' && !this.modal.classList.contains('hidden')) {
            this.modal.style.display = 'none';
        }

        this.bindEvents();
    }

    private bindEvents(): void {
        this.listen(this.modal, 'pointerdown', (event) => {
            this.pointerDownInsideModal = event.target !== this.modal;
        });
        this.listen(this.modal, 'click', this._onBackdropClick as EventListener);
        this.listen(this.modal, 'cancel', (event) => {
            if (!this.isOpen) return;
            event.preventDefault();
            if (this.closeOnEscape) this.hide();
        });
        this.listen(this.modal, 'close', () => {
            if (!this.modal.hasAttribute('open')) this.hide();
        });

        const closeButtons = this.modal.querySelectorAll('[data-lyco-dismiss="modal"]');
        closeButtons.forEach(btn => this.listen(btn, 'click', this._onCloseClick as EventListener));
    }

    public override destroy(): void {
        if (this.isOpen) {
            this.hide();
        }
        super.destroy();
        delete this.modal.dataset.lycoInitialized;
        delete (this.modal as LycoModalElement).lycoModal;
    }

    public show(trigger?: HTMLElement): void {
        if (this.isOpen) return;
        this.isOpen = true;
        const document = this.modal.ownerDocument;
        const activeElement = document.activeElement;
        const returnFocus = trigger ?? (activeElement && 'focus' in activeElement ? activeElement as HTMLElement : undefined);
        const releaseLabels = observeModalLabels(this.modal);
        let releaseBodyClass: (() => void) | undefined;
        this.disposeLayer = openModalLayer({
            root: this.modal,
            returnFocus,
            onEscape: () => {if (this.closeOnEscape) this.hide();},
            onOpen: () => {
                this.modal.style.display = 'flex';
                this.modal.classList.remove('hidden');
                this.modal.removeAttribute('aria-hidden');
                this.modal.setAttribute('aria-modal', 'true');
                releaseBodyClass = holdModalBodyClass(document.body);
            },
            onClose: () => {
                releaseLabels();
                this.modal.style.display = 'none';
                this.modal.setAttribute('aria-hidden', 'true');
                this.modal.setAttribute('aria-modal', 'true');
                releaseBodyClass?.();
            }
        });
    }

    public hide(): void {
        if (!this.isOpen) return;
        this.isOpen = false;

        this.disposeLayer?.();
        this.disposeLayer = undefined;
    }

    private handleBackdropClick(e: MouseEvent): void {
        const wasInsideModal = this.pointerDownInsideModal;
        this.pointerDownInsideModal = false;
        if (wasInsideModal) return;
        const closeOnOverlayClick = this.modal.getAttribute('data-lyco-close-on-overlay-click') !== 'false';
        if (closeOnOverlayClick && e.target === this.modal) {
            this.hide();
        }
    }

    private get closeOnEscape(): boolean {
        return this.modal.getAttribute('data-lyco-close-on-escape') !== 'false';
    }
}


