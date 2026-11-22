import {DocTemplate} from '../../../components/DocTemplate';
import {apiConfig} from './api';

const exampleModules = import.meta.glob('./examples/*.tsx', {eager: true});
const rawSources = import.meta.glob('./examples/*.tsx', {
    query: '?raw',
    import: 'default',
    eager: true
});

export default function DataTableDoc() {
    return (
        <DocTemplate
            title="Data Table"
            description="Sort, filter, paginate and select rows in a native HTML table. Vanilla enhances any table marked with data-lyco-datatable and uses its existing headers and rows."
            a11yNotes="Tab to a sort button, checkbox or move button. The sorted header announces its direction, and the select-all checkbox reports a mixed state when only some matches are selected. Use the move buttons or Alt plus an arrow key to reorder rows."
            exampleModules={exampleModules}
            rawSources={rawSources as Record<string, string>}
            apiConfig={apiConfig}
        />
    );
}
