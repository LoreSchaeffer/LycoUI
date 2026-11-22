import {BaseController} from '../../vanilla/BaseController';
import {focusMenuTrigger, isMenuItemDisabled, menuItemAt, menuItems, menuPortalHost, menuSelector, MenuTree, watchMenuPosition, type MenuAnchor} from './menu-surface';

export interface MenuSelectionDetail {
    command: string | null;
    item: HTMLElement;
}

type MenuOpenMode = 'dropdown' | 'context';
let nextMenuId = 0;

export {elementsInRoot as matchesInRoot} from '../../vanilla/scoped-dom';

export function resolveMenuTarget(trigger: HTMLElement, selector: string | null, scope: ParentNode = trigger.getRootNode() as ParentNode): HTMLElement | null {
    if (!selector) return null;
    try {
        return scope.querySelector<HTMLElement>(selector) ?? trigger.ownerDocument.querySelector<HTMLElement>(selector);
    } catch {
        return null;
    }
}

function renderTarget(target: HTMLElement, doc: Document): HTMLElement | null {
    if (target.localName !== 'template') return target;
    const content = (target as HTMLTemplateElement).content.firstElementChild;
    return content ? doc.importNode(content, true) as HTMLElement : null;
}

interface MenuLevel {
    open: (anchor: MenuAnchor, last?: boolean, focus?: boolean) => void;
    close: () => void;
    surface: HTMLElement;
}

export class ActionMenuController extends BaseController {
    private readonly trigger: HTMLElement;
    private readonly tree = new MenuTree();
    private readonly root: MenuLevel | null;
    private dismiss?: () => void;
    private openState = false;

    constructor(trigger: HTMLElement, target: HTMLElement, mode: MenuOpenMode) {
        super();
        this.trigger = trigger;
        this.root = this.makeLevel(trigger, target);
        if (!this.root) return;
        const nativeButton = trigger.matches('button, input');
        const nativeLink = trigger.matches('a[href]');
        if (trigger.tabIndex < 0 && !trigger.hasAttribute('tabindex')) trigger.tabIndex = 0;
        if (mode === 'dropdown' && !nativeButton && !nativeLink && !trigger.hasAttribute('role')) trigger.setAttribute('role', 'button');
        this.listen(trigger, 'keydown', event => {
            const key = event as KeyboardEvent;
            const contextShortcut = key.key === 'ContextMenu' || (key.shiftKey && key.key === 'F10');
            const option = mode === 'dropdown' && ['ArrowUp', 'ArrowDown'].includes(key.key);
            const activate = mode === 'dropdown' && !nativeButton && (key.key === ' ' || (!nativeLink && key.key === 'Enter'));
            if (activate && !event.defaultPrevented) {
                event.preventDefault();
                this.toggle();
                return;
            }
            if (event.defaultPrevented || (!option && !(mode === 'context' && contextShortcut))) return;
            event.preventDefault();
            this.show(trigger, key.key === 'ArrowUp');
        });
        if (mode === 'context') {
            this.listen(trigger, 'contextmenu', event => {
                const {clientX, clientY} = event as MouseEvent;
                if (event.defaultPrevented) return;
                event.preventDefault();
                if (clientX || clientY) this.open(clientX, clientY);
                else this.open();
            });
        } else {
            this.listen(trigger, 'click', event => {
                if (event.defaultPrevented) return;
                event.preventDefault();
                this.toggle();
            });
        }
    }

    public open(x?: number, y?: number): void {
        this.show(x !== undefined && y !== undefined ? {top: y, left: x, width: 0, height: 0} : this.trigger);
    }

    private show(anchor: MenuAnchor, last = false): void {
        if (!this.root || isMenuItemDisabled(this.trigger)) return;
        this.root.open(anchor, last);
        this.openState = true;
        this.dismiss ??= this.tree.dismissOutside(this.trigger, () => this.close());
    }

    public close(restoreFocus = false): void {
        if (!this.openState) return;
        this.openState = false;
        this.dismiss?.();
        this.dismiss = undefined;
        this.root?.close();
        if (restoreFocus) focusMenuTrigger(this.trigger);
    }

    public toggle(): void {
        if (this.openState) this.close(true);
        else this.open();
    }

    public override destroy(): void {
        this.close();
        super.destroy();
    }

    private preserve(element: HTMLElement, attributes: string[]): void {
        const originals = attributes.map(name => [name, element.getAttribute(name)] as const);
        this.addCleanup(() => {
            for (const [name, value] of originals) {
                if (value === null) element.removeAttribute(name);
                else element.setAttribute(name, value);
            }
        });
    }

    private makeLevel(trigger: HTMLElement, target: HTMLElement, parent?: HTMLElement, ancestors = new Set<HTMLElement>()): MenuLevel | null {
        if (ancestors.has(target)) return null;
        const doc = trigger.ownerDocument;
        const surface = renderTarget(target, doc);
        if (!surface) return null;
        const anchor = doc.createComment('menu location');
        this.preserve(trigger, ['aria-haspopup', 'aria-expanded', 'aria-controls', 'role', 'tabindex']);
        this.preserve(surface, ['hidden', 'style', 'class', 'role', 'id', 'tabindex']);
        surface.setAttribute('role', 'menu');
        if (!surface.id || surface !== target) {
            do { surface.id = `lyco-menu-${++nextMenuId}`; } while (doc.getElementById(surface.id));
        }
        surface.tabIndex = -1;
        surface.hidden = true;
        trigger.setAttribute('aria-haspopup', 'menu');
        trigger.setAttribute('aria-expanded', 'false');
        trigger.setAttribute('aria-controls', surface.id);
        const branches = new Map<HTMLElement, MenuLevel>();
        for (const item of Array.from(surface.querySelectorAll<HTMLElement>('[data-lyco-submenu], .dropdown-submenu-trigger'))) {
            if (item.closest(menuSelector) !== surface) continue;
            const selector = item.getAttribute('data-lyco-submenu');
            const nested = selector ? resolveMenuTarget(item, selector, surface) : item.parentElement?.querySelector<HTMLElement>('.dropdown-submenu-content');
            if (!nested) continue;
            const branch = this.makeLevel(item, nested, surface, new Set([...ancestors, target]));
            if (!branch) continue;
            item.setAttribute('role', 'menuitem');
            branches.set(item, branch);
            this.addCleanup(this.tree.registerSubmenu(item, () => branch.open(item)));
        }
        for (const item of menuItems(surface)) {
            if (!branches.has(item)) this.preserve(item, ['tabindex']);
            item.tabIndex = -1;
        }

        let release: (() => void) | undefined;
        let stopPosition: (() => void) | undefined;
        const close = () => {
            if (!release) return;
            release();
            release = undefined;
            stopPosition?.();
            stopPosition = undefined;
            surface.hidden = true;
            surface.classList.remove('is-open');
            trigger.setAttribute('aria-expanded', 'false');
            if (anchor.parentNode) anchor.replaceWith(surface);
            else surface.remove();
        };
        const open = (placement: MenuAnchor, last = false, focus = true) => {
            if (isMenuItemDisabled(trigger)) return;
            if (!release) {
                if (parent) this.tree.openBranch(trigger, close);
                surface.before(anchor);
                menuPortalHost(this.trigger).append(surface);
                surface.hidden = false;
                surface.classList.add('is-open');
                trigger.setAttribute('aria-expanded', 'true');
                release = this.tree.register(surface);
            }
            stopPosition?.();
            stopPosition = watchMenuPosition(surface, placement, Boolean(parent), trigger);
            this.tree.edge(surface, last, focus);
        };
        const closeLevel = () => {
            if (!parent) {
                this.close(true);
                return;
            }
            this.tree.closeBranch(parent);
            this.tree.move(parent, trigger);
        };
        this.listen(surface, 'keydown', event => this.tree.key(event as KeyboardEvent, surface, closeLevel, () => this.close(true), Boolean(parent)));
        this.listen(surface, 'focusin', event => {
            const item = menuItemAt(event.target, surface);
            if (item && !isMenuItemDisabled(item)) this.tree.move(surface, item, false);
        });
        this.listen(surface, 'contextmenu', event => event.preventDefault());
        this.listen(surface, 'click', event => {
            const item = menuItemAt(event.target, surface);
            if (item && isMenuItemDisabled(item)) {
                event.preventDefault();
                event.stopPropagation();
            }
        }, true);
        this.listen(surface, 'click', event => {
            const item = menuItemAt(event.target, surface);
            if (!item || event.defaultPrevented) return;
            const branch = branches.get(item);
            if (branch) {
                if (!branch.surface.hidden && branch.surface.contains(doc.activeElement)) this.tree.closeBranch(surface);
                else branch.open(item);
                return;
            }
            const Event = doc.defaultView!.CustomEvent;
            const detail: MenuSelectionDetail = {command: item.getAttribute('data-lyco-command'), item};
            const accepted = this.trigger.dispatchEvent(new Event('lyco:menu-select', {detail, bubbles: true, composed: true, cancelable: true}));
            if (accepted) this.close(true);
            else event.preventDefault();
        });
        this.listen(surface, 'pointerover', event => {
            const pointer = event as PointerEvent;
            if (pointer.pointerType !== 'mouse') return;
            const item = menuItemAt(pointer.target, surface);
            if (!item || item.contains(pointer.relatedTarget as Node | null) || isMenuItemDisabled(item)) return;
            this.tree.move(surface, item, false);
            branches.get(item)?.open(item, false, false);
        });
        this.addCleanup(close);
        return {open, close, surface};
    }
}
