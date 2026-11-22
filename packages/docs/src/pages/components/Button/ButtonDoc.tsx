import React from 'react';
import {DocTemplate} from "../../../components/DocTemplate.tsx";
import {apiConfig} from "./api.tsx";

const exampleModules = import.meta.glob('./examples/*.tsx', {eager: true});
const rawSources = import.meta.glob('./examples/*.tsx', {
    query: '?raw',
    import: 'default',
    eager: true
});

const ButtonDoc: React.FC = () => {
    return (
        <DocTemplate
            title="Button"
            description={<p>Custom button styles for actions in forms, dialogs, and more with support for multiple sizes, states, icons, and dynamic color scaling.</p>}
            a11yNotes={`Use native disabled and aria-busy="true" while a button is loading. Keep its visible label and hide the decorative spinner with aria-hidden="true". Set type="submit" for form submission and type="button" for other actions, including toggles. Keep aria-pressed on a toggle to communicate its current state. When a link must be unavailable, remove its href and use role="link" and aria-disabled="true" until navigation is available again.`}
            exampleModules={exampleModules}
            rawSources={rawSources}
            apiConfig={apiConfig}
        />
    );
};

export default ButtonDoc;
