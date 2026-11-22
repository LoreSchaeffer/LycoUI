import {BaseController} from '../../vanilla/BaseController';
import {controllerRegistry} from '../../vanilla/controller-registry';
import {elementsInRoot, isElementNode} from '../../vanilla/scoped-dom';
import {bindSidebarResize} from './SidebarResizeController';
import {preserveAttributes} from './sidebar-dom';
import {SidebarDropdownController} from './sidebar-dropdown';
import {openSidebarOverlay} from './sidebar-overlay';

const sidebarSelector = '.sidebar:not([data-lyco-sidebar-managed="react"])';
const toggleSelector = '[data-lyco-toggle="sidebar"], [data-lyco-toggle="sidebar-mini"]';
const dismissSelector = '[data-lyco-dismiss="sidebar"]';

export function initLycoSidebars(root: ParentNode = document): void {
    const sidebars = elementsInRoot(root, sidebarSelector);

    for (const sidebar of sidebars) {
        if (controllerRegistry.get(sidebar, 'sidebar')) continue;
        controllerRegistry.register(sidebar, 'sidebar', new LycoSidebarController(sidebar));
        sidebar.dataset.lycoInitialized = 'true';
    }
}

function findBackdrop(sidebar: HTMLElement): HTMLElement | undefined {
    if (sidebar.id) {
        const explicit = Array.from(sidebar.ownerDocument.querySelectorAll<HTMLElement>('[data-lyco-sidebar-backdrop]'))
            .find(element => element.getAttribute('data-lyco-sidebar-backdrop') === `#${sidebar.id}`);
        if (explicit) return explicit;
    }
    const sibling = sidebar.previousElementSibling;
    if (sibling?.classList.contains('sidebar-backdrop')) return sibling as HTMLElement;
}

function targetId(control: HTMLElement): string | undefined {
    const target = control.getAttribute('data-lyco-target') ?? control.getAttribute('href');
    if (target?.startsWith('#')) return target.slice(1);
    return control.getAttribute('aria-controls') ?? undefined;
}

function numberAttribute(value: string | undefined, fallback: number): number {
    const number = value?.trim() ? Number(value) : NaN;
    return Number.isFinite(number) && number > 0 ? number : fallback;
}

export class LycoSidebarController extends BaseController {
    private readonly sidebar: HTMLElement;
    private readonly backdrop?: HTMLElement;
    private readonly resize?: ReturnType<typeof bindSidebarResize>;
    private readonly dropdowns: SidebarDropdownController[] = [];
    private readonly controls = new Map<HTMLElement, () => void>();
    private closeOverlay?: () => void;

    constructor(sidebar: HTMLElement) {
        super();
        this.sidebar = sidebar;
        const initiallyOpen = sidebar.classList.contains('is-open');
        const initiallyMini = sidebar.classList.contains('is-mini');
        const initiallyResizing = sidebar.classList.contains('sidebar-resizing');
        const restoreAttributes = preserveAttributes(sidebar, ['role', 'tabindex', 'inert', 'aria-hidden', 'aria-modal']);
        this.addCleanup(() => {
            sidebar.classList.toggle('is-open', initiallyOpen);
            sidebar.classList.toggle('is-mini', initiallyMini);
            sidebar.classList.toggle('sidebar-resizing', initiallyResizing);
            restoreAttributes();
        });

        if (sidebar.classList.contains('sidebar-overlay')) {
            this.backdrop = findBackdrop(sidebar);
            if (this.backdrop) {
                const open = this.backdrop.classList.contains('is-open');
                const restore = preserveAttributes(this.backdrop, ['aria-hidden']);
                this.addCleanup(() => {
                    this.backdrop?.classList.toggle('is-open', open);
                    restore();
                });
            } else {
                this.backdrop = sidebar.ownerDocument.createElement('div');
                this.backdrop.className = 'sidebar-backdrop';
                sidebar.before(this.backdrop);
                this.addCleanup(() => this.backdrop?.remove());
            }
            this.backdrop.setAttribute('aria-hidden', 'true');
            if (!sidebar.hasAttribute('role')) sidebar.setAttribute('role', 'dialog');
            if (!sidebar.hasAttribute('tabindex')) sidebar.tabIndex = -1;
        }

        const resizer = sidebar.querySelector<HTMLElement>('.sidebar-resizer, [data-lyco-sidebar-resizer]');
        const isMini = () => sidebar.classList.contains('is-mini');
        if (resizer && resizer.closest('.sidebar') === sidebar) {
            const inlineWidth = Number.parseFloat(sidebar.style.getPropertyValue('--sidebar-width'));
            const restoreWidth = preserveStyle(sidebar, '--sidebar-width');
            const minWidth = numberAttribute(sidebar.dataset.minWidth, 200);
            this.resize = bindSidebarResize(resizer, sidebar, {
                initialWidth: numberAttribute(sidebar.dataset.defaultWidth, Number.isFinite(inlineWidth) ? inlineWidth : 256),
                minWidth,
                maxWidth: Math.max(minWidth, numberAttribute(sidebar.dataset.maxWidth, 400)),
                enabled: () => !isMini() && !sidebar.hasAttribute('inert'),
                onChange: width => sidebar.style.setProperty('--sidebar-width', `${width}px`),
                onResizeState: active => sidebar.classList.toggle('sidebar-resizing', active),
            });
            this.addCleanup(() => this.resize?.destroy());
            this.addCleanup(restoreWidth);
        }

        if (sidebar.dataset.miniIconScale) {
            this.addCleanup(preserveStyle(sidebar, '--sidebar-mini-icon-scale'));
            sidebar.style.setProperty('--sidebar-mini-icon-scale', sidebar.dataset.miniIconScale);
        }

        for (const dropdown of sidebar.querySelectorAll<HTMLElement>('.sidebar-dropdown')) {
            if (dropdown.closest('.sidebar') !== sidebar) continue;
            const trigger = dropdown.querySelector<HTMLElement>(':scope > .sidebar-dropdown-trigger');
            const menu = dropdown.querySelector<HTMLElement>(':scope > .sidebar-dropdown-menu-wrapper');
            if (trigger && menu) {
                const controller = new SidebarDropdownController(dropdown, trigger, menu, isMini);
                this.dropdowns.push(controller);
                this.addCleanup(() => controller.destroy());
            }
        }

        this.listen(sidebar.ownerDocument, 'click', event => this.handleClick(event));
        this.setOpen(initiallyOpen);
    }

    private handleClick(event: Event): void {
        if (event.defaultPrevented || !isElementNode(event.target)) return;
        if (this.backdrop?.contains(event.target)) {
            if (this.sidebar.classList.contains('is-open')) this.setOpen(false);
            return;
        }

        const control = event.target.closest<HTMLElement>(`${toggleSelector}, ${dismissSelector}`);
        if (!control || control.matches(':disabled, [aria-disabled="true"]')) return;
        if (control.matches(dismissSelector)) {
            const id = targetId(control);
            const belongs = id === undefined ? control.closest('.sidebar') === this.sidebar : this.sidebar.id === id;
            if (belongs) {
                event.preventDefault();
                this.setOpen(false);
            }
            return;
        }
        if (!this.sidebar.id || targetId(control) !== this.sidebar.id) return;

        event.preventDefault();
        if (control.dataset.lycoToggle === 'sidebar-mini') this.toggleMini();
        else this.setOpen(!this.sidebar.classList.contains('is-open'), control);
    }

    private syncControls(): void {
        if (!this.sidebar.id) return;
        const open = this.sidebar.classList.contains('is-open');
        const mini = this.sidebar.classList.contains('is-mini');
        for (const control of this.sidebar.ownerDocument.querySelectorAll<HTMLElement>(toggleSelector)) {
            if (targetId(control) !== this.sidebar.id) continue;
            if (!this.controls.has(control)) this.controls.set(control, preserveAttributes(control, ['aria-expanded', 'aria-controls', 'aria-pressed']));
            control.setAttribute('aria-controls', this.sidebar.id);
            if (control.dataset.lycoToggle === 'sidebar-mini') control.setAttribute('aria-pressed', String(mini));
            else control.setAttribute('aria-expanded', String(open));
        }
    }

    private setOpen(open: boolean, trigger?: HTMLElement): void {
        this.sidebar.classList.toggle('is-open', open);
        this.syncControls();
        if (!this.backdrop) return;

        if (!this.backdrop.isConnected && this.sidebar.isConnected) this.sidebar.before(this.backdrop);
        this.backdrop.classList.toggle('is-open', open);
        this.sidebar.toggleAttribute('inert', !open);
        if (open) {
            this.sidebar.removeAttribute('aria-hidden');
            this.sidebar.setAttribute('aria-modal', 'true');
            this.closeOverlay ??= openSidebarOverlay(this.sidebar, () => this.setOpen(false), trigger);
        } else {
            this.sidebar.setAttribute('aria-hidden', 'true');
            this.sidebar.removeAttribute('aria-modal');
            this.resize?.cancel();
            this.closeOverlay?.();
            this.closeOverlay = undefined;
        }
    }

    public toggle(): void {
        this.setOpen(!this.sidebar.classList.contains('is-open'));
    }

    public toggleMini(): void {
        this.resize?.cancel();
        this.sidebar.classList.toggle('is-mini');
        this.syncControls();
        this.dropdowns.forEach(dropdown => dropdown.sync());
    }

    public override destroy(): void {
        this.closeOverlay?.();
        this.closeOverlay = undefined;
        super.destroy();
        this.controls.forEach(restore => restore());
        this.controls.clear();
        delete this.sidebar.dataset.lycoInitialized;
    }
}

function preserveStyle(element: HTMLElement, name: string): () => void {
    const previous = element.style.getPropertyValue(name);
    const priority = element.style.getPropertyPriority(name);
    return () => {
        if (previous) element.style.setProperty(name, previous, priority);
        else element.style.removeProperty(name);
    };
}
