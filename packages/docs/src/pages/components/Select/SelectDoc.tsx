import React from 'react';
import {DocTemplate} from "../../../components/DocTemplate.tsx";
import {apiConfig} from "./api.tsx";

const exampleModules = import.meta.glob('./examples/*.tsx', {eager: true});
const rawSources = import.meta.glob('./examples/*.tsx', {
    query: '?raw',
    import: 'default',
    eager: true
});

const SelectDoc: React.FC = () => {
    return (
        <DocTemplate
            title="Select"
            description={<p>Choose from a list of options with optional search, icons, and custom values. Vanilla uses a native <code>&lt;select class="select-custom"&gt;</code> for form submission and enhances it when the JavaScript bundle loads.</p>}
            importCode="import { Select } from '@loreschaeffer/lyco-ui';"
            a11yNotes="Give each Select a label. In React, pass an id for an associated label or an aria-label. Vanilla also uses labels linked to the native select. Use the arrow keys to move, Enter to select, Escape to cancel edits, and Tab to leave the control."
            exampleModules={exampleModules}
            rawSources={rawSources}
            apiConfig={apiConfig}
        />
    );
};

export default SelectDoc;
