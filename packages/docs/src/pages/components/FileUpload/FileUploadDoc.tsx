import {DocTemplate} from '../../../components/DocTemplate';
import {apiConfig} from './api';

const exampleModules = import.meta.glob('./examples/*.tsx', {eager: true});
const rawSources = import.meta.glob('./examples/*.tsx', {query: '?raw', import: 'default', eager: true});

export default function FileUploadDoc() {
    return (
        <DocTemplate
            title="FileUpload"
            description={<>
                <p>A drag-and-drop file input that applies <code>accept</code> and <code>multiple</code> to both selection methods.</p>
                <p>In HTML, add <code>data-lyco-file-upload</code> to the dropzone label and listen for <code>lyco:file-upload</code>. Its detail contains <code>files</code>, <code>source</code> (<code>picker</code> or <code>drop</code>) and <code>inputSynced</code>. When the browser cannot write a dropped selection to the input, use the event's files to upload it. The legacy <code>lyco:drop</code> event remains available for drop-only listeners.</p>
            </>}
            a11yNotes="The dropzone is keyboard operable and contains a native file input for form and assistive-technology support."
            exampleModules={exampleModules}
            rawSources={rawSources as Record<string, string>}
            apiConfig={apiConfig}
        />
    );
}
