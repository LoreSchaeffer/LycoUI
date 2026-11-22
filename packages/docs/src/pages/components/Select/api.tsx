import type {PropDefinition} from '../../../components/api-reference/ApiReference';

export const selectPropsData: PropDefinition[] = [
    {
        name: 'options',
        type: 'SelectOption[]',
        description: 'Array of objects containing label, value, optional icon, and spacer flags.'
    },
    {
        name: 'value',
        type: 'string | number',
        description: 'The currently selected value (controlled state).'
    },
    {
        name: 'onChange',
        type: '(value: string | number) => void',
        description: 'Callback fired when a new option is selected.'
    },
    {
        name: 'placeholder',
        type: 'string',
        defaultValue: "'Select an option'",
        description: 'Placeholder displayed when no option is selected.'
    },
    {
        name: 'disabled',
        type: 'boolean',
        defaultValue: 'false',
        description: 'Disables the select.'
    },
    {
        name: 'searchable',
        type: 'boolean',
        defaultValue: 'false',
        description: 'Enables option searching.'
    },
    {
        name: 'allowCustomValues',
        type: 'boolean',
        defaultValue: 'false',
        description: 'Allows values outside the option list.'
    },
    {
        name: 'validate',
        type: '(value: string) => string | null',
        description: 'Validates a custom value. Return an error message or null to accept it.'
    },
    {
        name: 'icon',
        type: 'React.ReactNode',
        description: 'Default leading icon displayed when no option is selected or when the selected option lacks an icon.'
    },
    {
        name: 'variant',
        type: "FullVariant | 'default'",
        typeLink: '/docs/types#full-variant',
        defaultValue: "'primary'",
        description: 'Applies semantic colors to focus rings and active states.'
    },
    {
        name: 'size',
        type: 'SizeVariant',
        typeLink: '/docs/types#size-variant',
        defaultValue: "'md'",
        description: 'Controls the physical dimensions of the select trigger.'
    }
];

export const selectOptionPropsData: PropDefinition[] = [
    {
        name: 'label',
        type: 'string | undefined',
        description: 'The visible text for the option.'
    },
    {
        name: 'value',
        type: 'string | number | undefined',
        description: 'The underlying value of the option.'
    },
    {
        name: 'icon',
        type: 'React.ReactNode',
        description: 'Optional leading icon for this specific option.'
    },
    {
        name: 'variant',
        type: 'FullVariant',
        typeLink: '/docs/types#full-variant',
        description: 'Applies semantic colors to the option background and text (dim style).'
    },
    {
        name: 'disabled',
        type: 'boolean',
        defaultValue: 'false',
        description: 'Prevents the option from being selected.'
    },
    {
        name: 'isSpacer',
        type: 'boolean',
        defaultValue: 'false',
        description: 'Renders the option as a horizontal divider instead of a selectable item.'
    }
];

const selectVanillaAttributes: PropDefinition[] = [
    {name: 'data-searchable', type: '"true"', description: 'Enables filtering on the native select enhancement.'},
    {name: 'data-allow-custom', type: '"true"', description: 'Allows entered values when search is enabled.'},
    {name: 'data-placeholder', type: 'string', description: 'Placeholder text on the enhanced control.'},
    {name: 'data-validate-pattern', type: 'string', description: 'Regular expression that must match the entire custom value.'},
    {name: 'data-validate-message', type: 'string', description: 'Error reported when the pattern does not match.'},
    {name: 'data-validation-fn', type: 'string', description: 'Name of an optional custom validator registered in window.lycoValidators.'},
    {name: 'data-icon', type: 'SVG markup', description: 'Leading icon on the select, or option icon when applied to an option.'},
    {name: 'data-variant', type: 'FullVariant', description: 'Semantic color on the select or on an individual option.'},
    {name: 'data-spacer', type: 'boolean attribute', description: 'Renders an option as a divider. Set disabled on the option for the native fallback.'},
];

export const apiConfig = [
    {name: 'selectPropsData', data: selectPropsData},
    {name: 'selectOptionPropsData', data: selectOptionPropsData},
    {name: 'Vanilla attributes', data: selectVanillaAttributes}
];
