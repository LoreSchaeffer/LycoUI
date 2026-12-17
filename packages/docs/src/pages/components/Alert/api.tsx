import type {PropDefinition} from "../../../components/api-reference/ApiReference.tsx";

export const alertProps: PropDefinition[] = [
    {
        name: 'variant',
        type: "FullVariant | 'white'",
        typeLink: '/docs/types/full-variant',
        defaultValue: "'primary'",
        description: 'Semantic color variant of the alert. Supports all theme colors plus white.',
    },
    {
        name: 'icon',
        type: 'React.ReactNode',
        defaultValue: 'undefined',
        description: 'Icon displayed on the left side of the alert.',
    },
    {
        name: 'closable',
        type: 'boolean',
        defaultValue: 'false',
        description: 'If true, displays a close button in the top right corner.',
    },
    {
        name: 'duration',
        type: 'number',
        defaultValue: 'undefined',
        description: 'Duration in seconds before the alert automatically closes. Displays an animated progress bar at the bottom.',
    },
    {
        name: 'onClose',
        type: '(reason: AlertCloseReason) => void',
        typeLink: '/docs/types#alert-close-reason',
        defaultValue: 'undefined',
        description: "Callback fired when the alert is closed ('dismiss' or 'timeout'). In HTML, listen for the lyco:alert-close event (event.detail.reason).",
    }
];

export const apiConfig = [
    {
        name: 'Alert',
        data: alertProps
    }
];
