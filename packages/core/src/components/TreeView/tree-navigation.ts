export function treeGroup(item: HTMLElement): HTMLElement | null {
    return item.querySelector<HTMLElement>(':scope > [role="group"]');
}

export function treeRow(item: HTMLElement): HTMLElement | null {
    return item.querySelector<HTMLElement>(':scope > .treeview-item-content');
}

function parentItem(item: HTMLElement): HTMLElement | null {
    return item.parentElement?.closest<HTMLElement>('[role="treeitem"]') ?? null;
}

interface TreeActions {
    activate(item: HTMLElement): void;
    expand(item: HTMLElement, open: boolean): void;
}

export class TreeNavigation {
    private readonly tree: HTMLElement;
    private readonly actions: TreeActions;
    private readonly observer?: MutationObserver;
    private current: HTMLElement | null = null;
    private focusWithin = false;

    constructor(tree: HTMLElement, actions: TreeActions) {
        this.tree = tree;
        this.actions = actions;
        this.sync();
        const Observer = tree.ownerDocument.defaultView?.MutationObserver;
        if (Observer) {
            this.observer = new Observer(() => this.sync());
            this.observer.observe(tree, {
                subtree: true, childList: true, attributes: true,
                attributeFilter: ['aria-expanded', 'aria-selected', 'hidden'],
            });
        }
        const doc = tree.ownerDocument;
        doc.addEventListener('focusin', this.onFocusIn, true);
        doc.addEventListener('pointerdown', this.onPress, true);
        doc.addEventListener('mousedown', this.onPress, true);
    }

    public itemFor(target: EventTarget | null): HTMLElement | null {
        const item = (target as Element | null)?.closest?.<HTMLElement>('[role="treeitem"]');
        return item?.closest('[role="tree"]') === this.tree ? item : null;
    }

    private items(): HTMLElement[] {
        return Array.from(this.tree.querySelectorAll<HTMLElement>('[role="treeitem"]'))
            .filter(item => item.closest('[role="tree"]') === this.tree);
    }

    private visible(item: HTMLElement): boolean {
        for (let node: HTMLElement | null = item; node && node !== this.tree; node = node.parentElement) {
            if (node.hidden) return false;
            if (node.getAttribute('role') === 'group' && node.parentElement?.getAttribute('aria-expanded') !== 'true') return false;
        }
        return true;
    }

    private readonly onPress = (event: Event): void => {
        if (!this.tree.contains(event.target as Node)) this.focusWithin = false;
    };

    private readonly onFocusIn = (event: FocusEvent): void => {
        this.focusWithin = this.tree.contains(event.target as Node);
        const item = this.itemFor(event.target);
        if (item && this.visible(item)) this.setCurrent(item);
    };

    private setCurrent(item: HTMLElement | null, items = this.items()): void {
        this.current = item;
        for (const candidate of items) {
            const tabIndex = candidate === item ? 0 : -1;
            if (candidate.tabIndex !== tabIndex || !candidate.hasAttribute('tabindex')) candidate.tabIndex = tabIndex;
        }
    }

    public sync(): void {
        const items = this.items();
        const focused = this.itemFor(this.tree.ownerDocument.activeElement);
        for (const item of items) {
            const group = treeGroup(item);
            if (!group) continue;
            const hidden = item.getAttribute('aria-expanded') !== 'true';
            if (group.hidden !== hidden) group.hidden = hidden;
        }
        const visible = items.filter(item => this.visible(item));
        const previous = focused ?? this.current;
        let next = previous;
        while (next && !visible.includes(next)) next = parentItem(next);
        if (!this.focusWithin && !focused) next = visible.find(item => item.getAttribute('aria-selected') === 'true') ?? next;
        next ??= visible[0] ?? null;
        this.setCurrent(next, items);
        if (next && previous && previous !== next && (focused || this.focusWithin) && !visible.includes(previous)) next.focus();
    }

    public keyDown(event: Pick<KeyboardEvent, 'key' | 'target' | 'defaultPrevented' | 'preventDefault'>): void {
        if (event.defaultPrevented) return;
        const item = this.itemFor(event.target);
        if (!item || item !== event.target) return;
        const visible = this.items().filter(candidate => this.visible(candidate));
        const index = visible.indexOf(item);
        if (index < 0) return;

        let next: HTMLElement | null | undefined;
        switch (event.key) {
            case 'ArrowDown': next = visible[index + 1]; break;
            case 'ArrowUp': next = visible[index - 1]; break;
            case 'Home': next = visible[0]; break;
            case 'End': next = visible[visible.length - 1]; break;
            case 'ArrowRight':
                if (item.getAttribute('aria-expanded') === 'false') this.actions.expand(item, true);
                else if (item.getAttribute('aria-expanded') === 'true') {
                    next = visible.find(candidate => parentItem(candidate) === item);
                }
                break;
            case 'ArrowLeft':
                if (item.getAttribute('aria-expanded') === 'true') this.actions.expand(item, false);
                else next = parentItem(item);
                break;
            case 'Enter':
            case ' ':
                this.actions.activate(item);
                break;
            default: return;
        }
        event.preventDefault();
        if (next) next.focus();
        this.sync();
    }

    public destroy(): void {
        this.observer?.disconnect();
        const doc = this.tree.ownerDocument;
        doc.removeEventListener('focusin', this.onFocusIn, true);
        doc.removeEventListener('pointerdown', this.onPress, true);
        doc.removeEventListener('mousedown', this.onPress, true);
    }
}
