import {useState} from 'react';
import {createRoot} from 'react-dom/client';
import {Select} from '../../packages/core/src/components/Select/Select';

export function mountSelectFixture(allowCustomValues: boolean): void {
    function Example() {
        const [value, setValue] = useState<string | number>('one');
        return <>
            <label htmlFor="react-select-project">Project</label>
            <Select id="react-select-project" searchable allowCustomValues={allowCustomValues}
                value={value} onChange={setValue}
                options={[{label: 'One', value: 'one'}, {label: 'Two', value: 'two'}]}/>
            <button type="button">Next field</button>
            <output aria-label="Selected project">{value}</output>
        </>;
    }
    const container = document.createElement('div');
    document.body.append(container);
    createRoot(container).render(<Example/>);
}
