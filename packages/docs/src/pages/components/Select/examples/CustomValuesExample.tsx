import {useState} from 'react';
import {Select} from '@loreschaeffer/lyco-ui';

export const title = 'Custom Values with Validation';
export const description = 'Combine searchable and allowCustomValues to let users enter their own text. You can also provide a validate function.';
export const order = 5;

export const vanillaHtml = `
<label for="contact-email">Contact email</label>
<select id="contact-email" name="email" class="select-custom" data-searchable="true" data-allow-custom="true"
    data-placeholder="Enter or select email..." data-validate-pattern="[^\\s@]+@[^\\s@]+\\.[^\\s@]+" data-validate-message="Please enter a valid email address.">
    <option value="" disabled selected>Enter or select email...</option>
    <option value="user@example.com">user@example.com</option>
    <option value="admin@example.com">admin@example.com</option>
    <option value="support@example.com">support@example.com</option>
</select>
`;

export default function CustomValuesExample() {
    const [value, setValue] = useState<string | number>('');

    const options = [
        {label: 'user@example.com', value: 'user@example.com'},
        {label: 'admin@example.com', value: 'admin@example.com'},
        {label: 'support@example.com', value: 'support@example.com'}
    ];

    const validateEmail = (val: string) => {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(val)) {
            return 'Please enter a valid email address.';
        }
        return null;
    };

    return (
        <div style={{maxWidth: '300px'}}>
            <Select
                aria-label="Contact email"
                searchable
                allowCustomValues
                validate={validateEmail}
                options={options}
                value={value}
                onChange={setValue}
                placeholder="Enter or select email..."
            />
            <div className="mt-2 text-sm text-secondary">
                Selected Email: {value || 'None'}
            </div>
        </div>
    );
}
