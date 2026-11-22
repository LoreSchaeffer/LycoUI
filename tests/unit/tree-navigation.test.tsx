import {act} from 'react';
import {createRoot, type Root} from 'react-dom/client';
import {afterEach, beforeEach, expect, it, vi} from 'vitest';
import {TreeView, TreeItem} from '../../packages/core/src/components/TreeView';
import {initLycoUI, destroyLycoUI} from '../../packages/core/src/vanilla';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let host: HTMLDivElement;
let root: Root | undefined;

beforeEach(() => {
    host = document.createElement('div');
    document.body.append(host);
});

afterEach(async () => {
    await act(async () => root?.unmount());
    root = undefined;
    destroyLycoUI(host);
    host.remove();
});

function key(item: HTMLElement, value: string) {
    item.dispatchEvent(new KeyboardEvent('keydown', {key: value, bubbles: true, cancelable: true}));
}

it('enters the React tree on the visible selection and separates expansion from selection', async () => {
    root = createRoot(host);
    const selected = vi.fn();
    await act(async () => root?.render(<TreeView selectedId="branch" onSelect={selected}>
        <TreeItem id="first" label="First"/>
        <TreeItem id="branch" label="Branch"><TreeItem id="leaf" label="Leaf"/></TreeItem>
    </TreeView>));
    const branch = host.querySelector<HTMLElement>('#branch')!;
    const leaf = host.querySelector<HTMLElement>('#leaf')!;
    expect(host.querySelector('[role="treeitem"][tabindex="0"]')).toBe(branch);
    branch.focus();
    await act(async () => key(branch, 'ArrowRight'));
    expect(branch.getAttribute('aria-expanded')).toBe('true');
    expect(selected).not.toHaveBeenCalled();
    await act(async () => key(branch, 'ArrowRight'));
    expect(document.activeElement).toBe(leaf);
    await act(async () => key(leaf, 'Enter'));
    expect(selected).toHaveBeenCalledExactlyOnceWith('leaf');
});

it('enhances authored HTML, restores focus on collapse and tears down without replacing author nodes', async () => {
    host.innerHTML = '<ul data-lyco-treeview><li id="folder" data-lyco-expanded>Folder<ul><li id="file" data-lyco-selected>File</li></ul></li><li id="other">Other</li></ul>';
    const tree = host.querySelector('ul')!;
    const folder = host.querySelector<HTMLElement>('#folder')!;
    const leaf = host.querySelector<HTMLElement>('#file')!;
    const selected = vi.fn();
    tree.addEventListener('lyco:tree-select', selected);
    initLycoUI(host);
    initLycoUI(host);
    expect(tree.getAttribute('role')).toBe('tree');
    expect(tree.querySelector('[role="treeitem"][tabindex="0"]')).toBe(leaf);
    leaf.focus();
    folder.setAttribute('aria-expanded', 'false');
    await Promise.resolve();
    expect(document.activeElement).toBe(folder);
    key(folder, 'ArrowRight');
    key(folder, 'ArrowRight');
    expect(document.activeElement).toBe(leaf);
    key(leaf, 'Enter');
    expect(selected).toHaveBeenCalledTimes(1);
    destroyLycoUI(host);
    expect(tree.firstElementChild).toBe(folder);
    expect(folder.textContent).toBe('FolderFile');
    expect(tree.hasAttribute('role')).toBe(false);
    expect(folder.querySelector('.treeview-item-content')).toBeNull();
});
