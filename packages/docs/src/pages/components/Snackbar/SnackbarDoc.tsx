import {SnackbarProvider} from '@loreschaeffer/lyco-ui';
import {DocTemplate} from '../../../components/DocTemplate';
import {apiConfig} from './api';

const exampleModules = import.meta.glob('./examples/*.tsx', {eager: true});
const rawSources = import.meta.glob('./examples/*.tsx', {
    query: '?raw',
    import: 'default',
    eager: true
});

export default function SnackbarDoc() {
    return (
        <SnackbarProvider>
            <DocTemplate
                title="Snackbar"
                description="A floating, auto-dismissible alert for brief messages. Pauses automatically on hover or keyboard focus, enforces a shared stack maximum, and exposes the snackbar manager (show, close, setMaxSnackbars, destroy) in Vanilla JS."
                importCode="import { SnackbarProvider, useSnackbar } from '@loreschaeffer/lyco-ui';"
                a11yNotes={`Each toast uses \`role="status"\` so temporary messages announce once without duplicating live-region announcements.`}
                exampleModules={exampleModules}
                rawSources={rawSources as Record<string, string>}
                apiConfig={apiConfig}
            />
        </SnackbarProvider>
    );
}
