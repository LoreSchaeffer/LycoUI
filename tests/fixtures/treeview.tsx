import {createRoot} from 'react-dom/client';
import {TreeView, TreeItem} from '../../packages/core/src/components/TreeView';

export function mountTree() {
    const host = document.createElement('div');
    document.body.append(host);
    createRoot(host).render(<>
        <button type="button">Before tree</button>
        <TreeView defaultSelectedId="tree-branch" aria-label="Project files">
            <TreeItem id="tree-other" label="Other"/>
            <TreeItem id="tree-branch" label="Folder">
                <TreeItem id="tree-leaf" label="File"/>
            </TreeItem>
        </TreeView>
        <button type="button">After tree</button>
    </>);
}
