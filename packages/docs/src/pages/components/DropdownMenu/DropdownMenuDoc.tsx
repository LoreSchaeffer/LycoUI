import React from 'react';
import {DocTemplate} from "../../../components/DocTemplate.tsx";
import {apiConfig} from "./api.tsx";

const exampleModules = import.meta.glob('./examples/*.tsx', {eager: true});
const rawSources = import.meta.glob('./examples/*.tsx', {
    query: '?raw',
    import: 'default',
    eager: true
});

const DropdownMenuDoc: React.FC = () => {
    return (
        <DocTemplate
            title="Dropdown Menu"
            description={<>
                <p>Display a list of actions from a button.</p>
                <p>In HTML, add <code>data-lyco-toggle="dropdown"</code> and set <code>data-lyco-target</code> to the selector of a menu or template. A submenu item uses <code>data-lyco-submenu</code>. Listen for <code>lyco:menu-select</code> on the trigger to receive the activated item and its <code>data-lyco-command</code> value.</p>
            </>}
            a11yNotes={`Arrow Down opens the menu at its first enabled item and Arrow Up opens it at its last. Use Left and Right for submenus, Enter or Space to activate, and Escape to return to the owning trigger. Tab closes the menu and continues through the page.`}
            exampleModules={exampleModules}
            rawSources={rawSources}
            apiConfig={apiConfig}
        />
    );
};

export default DropdownMenuDoc;
