import {DocTemplate} from '../../../components/DocTemplate';
import {apiConfig} from './api';

const exampleModules = import.meta.glob('./examples/*.tsx', {eager: true});
const rawSources = import.meta.glob('./examples/*.tsx', {
    query: '?raw',
    import: 'default',
    eager: true,
});

export default function ContextMenuDoc() {
    return (
        <DocTemplate
            title="Context Menu"
            description={<>
                <p>Open contextual actions by right-clicking or pressing Shift+F10 on a focused trigger.</p>
                <p>In HTML, add <code>data-lyco-toggle="context-menu"</code> and set <code>data-lyco-target</code> to the selector of an authored menu or a template. Use <code>data-lyco-submenu</code> for nested menus and listen for <code>lyco:menu-select</code> on the trigger. The event detail contains <code>item</code> and its <code>data-lyco-command</code> value as <code>command</code>.</p>
            </>}
            a11yNotes={`Use Up and Down to move between enabled items, Left and Right to close or open a submenu, and Enter or Space to activate an item. Escape returns focus to the owning trigger. Tab closes the menu and continues through the page.`}
            exampleModules={exampleModules}
            rawSources={rawSources}
            apiConfig={apiConfig}
        />
    );
}
