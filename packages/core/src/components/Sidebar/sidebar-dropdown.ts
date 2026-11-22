import {computeSideFlyoutPosition} from '../../utils/floating';
import {BaseController} from '../../vanilla/BaseController';
import {preserveAttributes} from './sidebar-dom';

let nextMenuId = 0;

type DropdownMode = 'closed' | 'hover' | 'open';

export class SidebarDropdownController extends BaseController {
    private mode: DropdownMode;
    private hoverTimer?: number;
    private stopPositioning?: () => void;

    constructor(
        root: HTMLElement,
        trigger: HTMLElement,
        menu: HTMLElement,
        isMini: () => boolean,
    ) {
        super();
        this.root = root;
        this.trigger = trigger;
        this.menu = menu;
        this.isMini = isMini;
        this.mode = root.classList.contains('is-open') ? 'open' : 'closed';
        const initiallyOpen = this.mode === 'open';
        const restoreTrigger = preserveAttributes(trigger, ['aria-expanded', 'aria-controls']);
        const restoreMenu = preserveAttributes(menu, ['id', 'inert', 'aria-hidden']);
        const document = root.ownerDocument;

        if (!menu.id) menu.id = `lyco-sidebar-menu-${++nextMenuId}`;
        this.listen(trigger, 'click', event => {
            if (event.defaultPrevented || trigger.matches(':disabled, [aria-disabled="true"]')) return;
            event.preventDefault();
            this.setMode(this.mode === 'open' ? 'closed' : 'open');
        });
        this.listen(root, 'pointerenter', (event: Event) => {
            if ((event as PointerEvent).pointerType !== 'mouse') return;
            this.clearHoverTimer();
            if (this.isMini() && this.mode === 'closed') this.setMode('hover');
        });
        this.listen(root, 'pointerleave', (event: Event) => {
            if ((event as PointerEvent).pointerType === 'mouse' && this.mode === 'hover') {
                this.hoverTimer = document.defaultView?.setTimeout(() => this.setMode('closed'), 150);
            }
        });
        this.listen(root, 'keydown', (event: Event) => {
            if ((event as KeyboardEvent).key === 'Escape' && this.mode !== 'closed') {
                event.preventDefault();
                this.setMode('closed');
                this.trigger.focus();
            }
        });
        const dismissOutside = (event: Event) => {
            if (event.target instanceof Node && !root.contains(event.target) && this.isMini()) this.setMode('closed');
        };
        this.listen(document, 'pointerdown', dismissOutside);
        this.listen(document, 'focusin', dismissOutside);
        this.addCleanup(() => {
            this.clearHoverTimer();
            this.stopPositioning?.();
            this.clearPosition();
            root.classList.toggle('is-open', initiallyOpen);
            restoreTrigger();
            restoreMenu();
        });
        this.sync();
    }

    private readonly root: HTMLElement;
    private readonly trigger: HTMLElement;
    private readonly menu: HTMLElement;
    private readonly isMini: () => boolean;

    public sync(): void {
        if (!this.isMini() && this.mode === 'hover') this.mode = 'closed';
        const open = this.mode !== 'closed';
        this.root.classList.toggle('is-open', open);
        this.trigger.setAttribute('aria-expanded', String(open));
        this.trigger.setAttribute('aria-controls', this.menu.id);
        this.menu.toggleAttribute('inert', !open);
        this.menu.toggleAttribute('aria-hidden', !open);
        if (this.menu.hasAttribute('aria-hidden')) this.menu.setAttribute('aria-hidden', 'true');

        if (open && this.isMini()) this.startPositioning();
        else {
            this.stopPositioning?.();
            this.stopPositioning = undefined;
            this.clearPosition();
        }
    }

    private setMode(mode: DropdownMode): void {
        this.clearHoverTimer();
        if (this.mode === mode) return;
        this.mode = mode;
        this.sync();
    }

    private clearHoverTimer(): void {
        if (this.hoverTimer !== undefined) {
            this.root.ownerDocument.defaultView?.clearTimeout(this.hoverTimer);
            this.hoverTimer = undefined;
        }
    }

    private startPositioning(): void {
        if (this.stopPositioning) return;
        const view = this.root.ownerDocument.defaultView;
        if (!view) return;
        const update = () => {
            const {top, left, maxHeight} = computeSideFlyoutPosition(this.trigger, this.menu);
            this.menu.style.setProperty('--sidebar-flyout-top', top);
            this.menu.style.setProperty('--sidebar-flyout-left', left);
            this.menu.style.setProperty('--sidebar-flyout-max-height', maxHeight);
        };
        update();
        view.addEventListener('resize', update);
        view.addEventListener('scroll', update, true);
        view.visualViewport?.addEventListener('resize', update);
        this.stopPositioning = () => {
            view.removeEventListener('resize', update);
            view.removeEventListener('scroll', update, true);
            view.visualViewport?.removeEventListener('resize', update);
        };
    }

    private clearPosition(): void {
        const style = this.menu.style;
        style.removeProperty('--sidebar-flyout-top');
        style.removeProperty('--sidebar-flyout-left');
        style.removeProperty('--sidebar-flyout-max-height');
    }
}
