import {DocTemplate} from '../../../components/DocTemplate';
import {apiConfig} from './api';

const exampleModules = import.meta.glob('./examples/*.tsx', {eager: true});
const rawSources = import.meta.glob('./examples/*.tsx', {
    query: '?raw',
    import: 'default',
    eager: true,
});

export default function CodeDoc() {
    return (
        <DocTemplate
            title="Code"
            description={<>
                <p>Display syntax-highlighted code snippets using Shiki. Features optional toolbars for copying and downloading, and an editable mode for live text input.</p>
                <p>For HTML, use <code>.code-block</code> with <code>data-language</code> and optional <code>data-theme</code>. The bundle loads highlighting on demand for common web languages. Plain text stays visible while loading or when highlighting is unavailable.</p>
                <p>Install the optional <code>shiki</code> peer in a module-bundled application to use additional bundled languages.</p>
            </>}
            a11yNotes={`Provides syntax highlighting with \`aria-hidden="true"\` on decorative formatting spans. Copy and download actions are accessible via keyboard with descriptive \`aria-label\`s.`}
            exampleModules={exampleModules}
            rawSources={rawSources}
            apiConfig={apiConfig}
        />
    );
}
