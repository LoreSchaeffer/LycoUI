import React from 'react';
import {DocTemplate} from "../../../components/DocTemplate.tsx";
import {apiConfig} from "./api.tsx";

const exampleModules = import.meta.glob('./examples/*.tsx', {eager: true});
const rawSources = import.meta.glob('./examples/*.tsx', {
    query: '?raw',
    import: 'default',
    eager: true
});

const TreeViewDoc: React.FC = () => {
    return (
        <DocTemplate
            title="TreeView"
            description={<>
                <p>TreeView displays nested items with keyboard navigation, expansion and selection.</p>
                <p>In HTML, add <code>data-lyco-treeview</code> to a nested list. Use <code>data-lyco-expanded</code> or <code>data-lyco-selected</code> on items to set their initial state. Listen for <code>lyco:tree-select</code> or <code>lyco:tree-toggle</code> on the tree to react to changes.</p>
            </>}
            importCode="import { TreeView } from '@loreschaeffer/lyco-ui';"
            a11yNotes={`Implements WAI-ARIA Tree View pattern. Uses \`role="tree"\`, \`role="treeitem"\`, and \`role="group"\`. Fully supports \`ArrowUp\`, \`ArrowDown\`, \`ArrowRight\` (expand), and \`ArrowLeft\` (collapse).`}
            exampleModules={exampleModules}
            rawSources={rawSources}
            apiConfig={apiConfig}
        />
    );
};

export default TreeViewDoc;
