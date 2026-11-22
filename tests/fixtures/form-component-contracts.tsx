import {useState} from 'react';
import {createRoot} from 'react-dom/client';
import {Button, ButtonGroup} from '../../packages/core/src/components/Button';
import {FileUpload} from '../../packages/core/src/components/FileUpload';
import {Range} from '../../packages/core/src/components/Range';

function FormComponentFixture() {
    const [files, setFiles] = useState<string[]>([]);
    const [changes, setChanges] = useState(0);
    const [submits, setSubmits] = useState(0);
    return <>
        <Range id="react-range" aria-label="React range"/>
        <form id="react-range-form"><button type="reset">Reset react range</button></form>
        <Range id="react-zero-range" form="react-range-form" min={-10} max={0} defaultValue={-5} aria-label="React negative range"/>
        <Range id="react-collapsed-range" min={0} max={0} defaultValue={0} aria-label="React collapsed range"/>
        <fieldset id="react-file-fieldset">
            <FileUpload id="react-file" accept=".png" aria-label="React file"
                        onDropFiles={(selection, source) => setFiles(prior => [...prior, `${source}:${selection.map(file => file.name).join(',')}`])}
                        onChange={() => setChanges(prior => prior + 1)}>
                Select a file
            </FileUpload>
        </fieldset>
        <output data-testid="react-files">{files.join('|')}</output>
        <output data-testid="react-file-changes">{changes}</output>
        <form onSubmit={event => { event.preventDefault(); setSubmits(prior => prior + 1); }}>
            <ButtonGroup aria-label="React actions">
                <Button type="button">Before React loading</Button>
                <Button type="submit" isLoading>Saving React</Button>
                <Button type="submit">Submit React</Button>
            </ButtonGroup>
        </form>
        <output data-testid="react-submits">{submits}</output>
    </>;
}

const host = document.body.appendChild(document.createElement('div'));
createRoot(host).render(<FormComponentFixture/>);
