import {useState} from 'react';
import {createRoot} from 'react-dom/client';
import {Checkbox, Input, Textarea} from '../../packages/core/src/index';
import {initLycoUI, destroyLycoUI} from '../../packages/core/src/vanilla';

function FormControls() {
    const [loading, setLoading] = useState(true);
    return (
        <form id="react-form">
            <Input label="Readonly count" type="number" name="count" readOnly defaultValue={3}/>
            <Input label="Search" name="query" defaultValue="Ada" loading={loading} spinnerPlacement="start"/>
            <button type="button" onClick={() => setLoading(false)}>Finish search</button>
            <p id="react-hint">Provide a biography.</p>
            <Textarea id="react-bio" label="Biography" name="bio" aria-describedby="react-hint" resize="vertical" validation="auto" required/>
            <Checkbox label="Select all" name="all" indeterminate/>
            <button type="reset">Reset</button>
        </form>
    );
}

const reactHost = document.querySelector('#react-controls')!;
const vanilla = document.querySelector<HTMLFormElement>('#vanilla-form')!;
const finish = document.createElement('button');
finish.type = 'button';
finish.textContent = 'Finish search';
finish.addEventListener('click', () => { vanilla.querySelector<HTMLInputElement>('input[name="query"]')!.dataset.loading = 'false'; });
vanilla.append(finish);
const destroy = document.createElement('button');
destroy.type = 'button';
destroy.textContent = 'Remove enhancement';
destroy.addEventListener('click', () => destroyLycoUI(vanilla));
vanilla.append(destroy);

createRoot(reactHost).render(<FormControls/>);
initLycoUI(vanilla);
