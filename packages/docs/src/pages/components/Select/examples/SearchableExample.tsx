import {useState} from 'react';
import {Select} from '@loreschaeffer/lyco-ui';

export const title = 'Searchable Select';
export const description = <p>Filter the options by typing. In Vanilla, add <code>data-searchable="true"</code> to the native select.</p>;
export const order = 4;

export const vanillaHtml = `
<label for="country">Country</label>
<select id="country" name="country" class="select-custom" data-searchable="true" data-placeholder="Search countries...">
    <option value="" disabled selected>Search countries...</option>
    <option value="US">United States</option>
    <option value="CA">Canada</option>
    <option value="UK">United Kingdom</option>
    <option value="AU">Australia</option>
    <option value="DE">Germany</option>
    <option value="FR">France</option>
    <option value="JP">Japan</option>
    <option value="BR">Brazil</option>
    <option value="IN">India</option>
    <option value="CN">China</option>
</select>
`;

export default function SearchableExample() {
    const [value, setValue] = useState<string | number>('');

    const options = [
        {label: 'United States', value: 'US'},
        {label: 'Canada', value: 'CA'},
        {label: 'United Kingdom', value: 'UK'},
        {label: 'Australia', value: 'AU'},
        {label: 'Germany', value: 'DE'},
        {label: 'France', value: 'FR'},
        {label: 'Japan', value: 'JP'},
        {label: 'Brazil', value: 'BR'},
        {label: 'India', value: 'IN'},
        {label: 'China', value: 'CN'}
    ];

    return (
        <div style={{maxWidth: '300px'}}>
            <Select
                aria-label="Country"
                searchable
                options={options}
                value={value}
                onChange={setValue}
                placeholder="Search countries..."
            />
            <div className="mt-2 text-sm text-secondary">
                Selected Value: {value || 'None'}
            </div>
        </div>
    );
}
