import type {PropDefinition} from '../../../components/api-reference/ApiReference';

export const checkboxPropsData: PropDefinition[] = [
    {
        name: 'label',
        type: 'React.ReactNode',
        description: 'Text or component to display next to the checkbox. Automatically wrapped in a label element for accessibility.'
    },
    {
        name: 'variant',
        type: "FullVariant | 'default'",
        typeLink: '/docs/types#full-variant',
        defaultValue: "'primary'",
        description: 'Applies semantic colors from the global palette to the checkbox background and border.'
    },
    {
        name: 'size',
        type: 'SizeVariant',
        typeLink: '/docs/types#size-variant',
        defaultValue: "'md'",
        description: 'Controls the physical dimensions of the checkbox and its label text.'
    },
    {
        name: 'indeterminate',
        type: 'boolean',
        defaultValue: 'false',
        description: 'Displays a mixed state. Native activation clears it, and form reset restores it. The checked value determines form submission.'
    }
];

export const apiConfig = [
    {name: 'checkboxPropsData', data: checkboxPropsData}
];
