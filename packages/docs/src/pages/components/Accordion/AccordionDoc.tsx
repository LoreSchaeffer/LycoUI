import {DocTemplate} from '../../../components/DocTemplate';
import {apiConfig} from './api';

const exampleModules = import.meta.glob('./examples/*.tsx', {eager: true});
const rawSources = import.meta.glob('./examples/*.tsx', {
    query: '?raw',
    import: 'default',
    eager: true
});

export default function AccordionDoc() {
    return (
        <DocTemplate
            title="Accordion"
            description="Vertically collapsing accordions based on CSS Grid. Closed panels are excluded from tab order with inert and hidden. In HTML, toggling dispatches lyco:accordion-change with { key, activeKeys } (using optional data-event-key on .accordion-item-custom)."
            a11yNotes={`Implements the WAI-ARIA Accordion pattern. Focus is managed via the \`Tab\` key, and \`Enter\` or \`Space\` toggles the panels. Closed panels apply \`inert\` (with fallback) and \`hidden\` after transition, returning focus to the header if focus was inside.`}
            exampleModules={exampleModules}
            rawSources={rawSources as Record<string, string>}
            apiConfig={apiConfig}
        />
    );
}
