import './TreeView.scss';
import {BaseController} from '../../vanilla/BaseController';
import {controllerRegistry} from '../../vanilla/controller-registry';
import {elementsInRoot} from '../../vanilla/scoped-dom';
import {TreeNavigation, treeGroup, treeRow} from './tree-navigation';

const selector = 'ul[data-lyco-treeview]:not([data-lyco-react]), ul.treeview:not([data-lyco-react])';
let nextId = 0;

export function initLycoTreeViews(root: ParentNode = document): void {
    const trees = elementsInRoot<HTMLUListElement>(root, selector);
    for (const tree of trees) {
        if (!controllerRegistry.get(tree, 'treeview')) controllerRegistry.register(tree, 'treeview', new LycoTreeViewController(tree));
    }
}

export class LycoTreeViewController extends BaseController {
    private readonly tree: HTMLUListElement;
    private readonly navigation: TreeNavigation;
    private readonly items: HTMLElement[] = [];

    constructor(tree: HTMLUListElement) {
        super();
        this.tree = tree;
        this.keep(tree, ['class', 'role']);
        tree.classList.add('treeview');
        tree.setAttribute('role', 'tree');
        this.enhanceGroup(tree);
        const firstSelection = this.items.find(item => item.getAttribute('aria-selected') === 'true');
        this.updateSelection(firstSelection);
        this.navigation = new TreeNavigation(tree, {
            activate: item => this.activate(item),
            expand: (item, open) => this.expand(item, open),
        });
        this.listen(tree, 'keydown', event => this.navigation.keyDown(event as KeyboardEvent));
        this.listen(tree, 'click', event => {
            if (event.defaultPrevented) return;
            const item = this.navigation.itemFor(event.target);
            if (item && treeRow(item)?.contains(event.target as Node)) this.activate(item);
        });
    }

    private enhanceGroup(group: HTMLElement): void {
        for (const item of Array.from(group.children)) {
            if (item.localName !== 'li') continue;
            this.enhanceItem(item as HTMLElement);
        }
    }

    private enhanceItem(item: HTMLElement): void {
        this.keep(item, ['class', 'role', 'id', 'tabindex', 'aria-expanded', 'aria-selected', 'aria-labelledby']);
        this.items.push(item);
        item.classList.add('treeview-item');
        item.setAttribute('role', 'treeitem');
        this.ensureId(item);
        const group = item.querySelector<HTMLElement>(':scope > ul:not([data-lyco-treeview]), :scope > [role="group"]');
        const selected = item.getAttribute('aria-selected') === 'true' ||
            (item.hasAttribute('data-lyco-selected') && item.getAttribute('data-lyco-selected') !== 'false');
        item.setAttribute('aria-selected', String(selected));
        const row = treeRow(item) ?? this.createRow(item, group);
        this.keep(row, ['class', 'id']);
        const label = row.querySelector<HTMLElement>('.treeview-label') ?? row;
        if (label !== row) this.keep(label, ['id']);
        if (!item.hasAttribute('aria-label') && !item.hasAttribute('aria-labelledby')) {
            this.ensureId(label);
            item.setAttribute('aria-labelledby', label.id);
        }
        if (!group) {
            item.removeAttribute('aria-expanded');
            return;
        }
        const expanded = item.getAttribute('aria-expanded') === 'true' || item.classList.contains('is-expanded') ||
            (item.hasAttribute('data-lyco-expanded') && item.getAttribute('data-lyco-expanded') !== 'false');
        item.setAttribute('aria-expanded', String(expanded));
        this.keep(group, ['class', 'role', 'hidden']);
        group.classList.add('treeview-group');
        group.setAttribute('role', 'group');
        this.enhanceGroup(group);
    }

    private createRow(item: HTMLElement, group: HTMLElement | null): HTMLElement {
        const doc = this.tree.ownerDocument;
        const row = doc.createElement('div');
        row.className = 'treeview-item-content';
        const icon = doc.createElement('span');
        icon.className = group ? 'treeview-icon treeview-icon-chevron' : 'treeview-icon';
        icon.setAttribute('aria-hidden', 'true');
        const label = doc.createElement('span');
        label.className = 'treeview-label';
        for (const node of Array.from(item.childNodes)) {
            if (node === group) continue;
            const marker = doc.createComment('');
            item.insertBefore(marker, node);
            label.append(node);
            this.addCleanup(() => marker.replaceWith(node));
        }
        row.append(icon, label);
        item.prepend(row);
        this.addCleanup(() => row.remove());
        return row;
    }

    private updateSelection(selected?: HTMLElement): void {
        for (const item of this.items) {
            const active = item === selected;
            item.setAttribute('aria-selected', String(active));
            treeRow(item)?.classList.toggle('is-selected', active);
        }
    }

    private activate(item: HTMLElement): void {
        item.focus();
        this.updateSelection(item);
        if (treeGroup(item)) this.expand(item, item.getAttribute('aria-expanded') !== 'true');
        const TreeEvent = this.tree.ownerDocument.defaultView?.CustomEvent ?? CustomEvent;
        this.tree.dispatchEvent(new TreeEvent('lyco:tree-select', {detail: {id: item.id}, bubbles: true}));
    }

    private expand(item: HTMLElement, expanded: boolean): void {
        item.setAttribute('aria-expanded', String(expanded));
        item.classList.toggle('is-expanded', expanded);
        this.navigation.sync();
        const TreeEvent = this.tree.ownerDocument.defaultView?.CustomEvent ?? CustomEvent;
        this.tree.dispatchEvent(new TreeEvent('lyco:tree-toggle', {detail: {id: item.id, expanded}, bubbles: true}));
    }

    private ensureId(element: HTMLElement): void {
        if (element.id) return;
        let id: string;
        do { id = 'lyco-tree-' + ++nextId; } while (element.ownerDocument.getElementById(id));
        element.id = id;
    }

    private keep(element: HTMLElement, names: string[]): void {
        const originals = names.map(name => [name, element.getAttribute(name)] as const);
        this.addCleanup(() => {
            for (const [name, value] of originals) {
                if (value === null) element.removeAttribute(name);
                else element.setAttribute(name, value);
            }
        });
    }

    public override destroy(): void {
        this.navigation.destroy();
        super.destroy();
    }
}
