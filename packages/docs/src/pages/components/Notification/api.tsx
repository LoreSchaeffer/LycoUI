import type {PropDefinition} from '../../../components/api-reference/ApiReference.tsx';

const notificationProps: PropDefinition[] = [
    {
        name: 'variant',
        type: "FullVariant | 'white'",
        typeLink: '/docs/types/full-variant',
        defaultValue: "'secondary'",
        description: 'Color variant. Semantic variants (success, warning, danger, info) auto-assign an appropriate icon.'
    },
    {
        name: 'icon',
        type: 'React.ReactNode',
        description: 'Custom icon. Overrides the auto-semantic icon. Pass null to suppress.'
    },
    {
        name: 'title',
        type: 'React.ReactNode',
        description: 'Bold heading displayed above the message body.'
    },
    {
        name: 'description',
        type: 'React.ReactNode',
        description: 'Optional descriptive content.'
    },
    {
        name: 'closable',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Shows a close button in the top-right corner.'
    },
    {
        name: 'isFlat',
        type: 'boolean',
        defaultValue: 'false',
        description: 'Removes shadows and transparent border for a flat appearance.'
    },
    {
        name: 'isExiting',
        type: 'boolean',
        defaultValue: 'false',
        description: 'Indicates that the notification is animating out.'
    },
    {
        name: 'duration',
        type: 'number',
        description: 'Duration in seconds. Controls the progress bar animation length.'
    },
    {
        name: 'position',
        type: 'NotificationPosition',
        defaultValue: "'bottom-right'",
        description: 'Position of the notification stack.'
    },
    {
        name: 'onClose',
        type: '() => void',
        description: 'Callback fired when the close button is clicked or the notification auto-dismisses.'
    },
];

const providerProps: PropDefinition[] = [
    {
        name: 'children',
        type: 'React.ReactNode',
        required: true,
        description: 'The application content rendered inside the provider.'
    },
    {
        name: 'position',
        type: "NotificationPosition",
        typeLink: '/docs/types/notification-position',
        defaultValue: "'bottom-right'",
        description: 'Screen corner where the notification stack appears. One of: top-left, top-right, bottom-left, bottom-right.'
    },
    {
        name: 'maxNotifications',
        type: 'number',
        defaultValue: '5',
        description: 'Maximum number of notifications visible simultaneously. Oldest are evicted when exceeded.'
    },
];

const notificationOptionsProps: PropDefinition[] = [
    {
        name: 'message',
        type: 'React.ReactNode',
        description: 'Body text of the notification. Required.'
    },
    {
        name: 'title',
        type: 'React.ReactNode',
        description: 'Bold heading above the message.'
    },
    {
        name: 'description',
        type: 'React.ReactNode',
        description: 'Optional descriptive content.'
    },
    {
        name: 'variant',
        type: "FullVariant | 'white'",
        typeLink: '/docs/types/full-variant',
        defaultValue: "'secondary'",
        description: 'Color variant. Semantic variants auto-assign an icon.'
    },
    {
        name: 'icon',
        type: 'React.ReactNode',
        description: 'Custom icon. Pass null to suppress the auto-semantic icon.'
    },
    {
        name: 'closable',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Shows a close button.'
    },
    {
        name: 'duration',
        type: "'short' | 'medium' | 'long' | number",
        defaultValue: "'short'",
        description: 'Auto-dismiss duration. Presets: short = 3s, medium = 5s, long = 8s. A number is interpreted as seconds.'
    },
    {
        name: 'isFlat',
        type: 'boolean',
        defaultValue: 'false',
        description: 'Removes shadows and borders.'
    },
];

const vanillaNotificationApi: PropDefinition[] = [
    {
        name: 'show',
        type: '(options: VanillaNotificationOptions) => string',
        description: 'Displays a notification in HTML/JS and returns its unique ID.'
    },
    {
        name: 'close',
        type: '(id: string) => void',
        description: 'Closes an active notification by ID.'
    },
    {
        name: 'setPosition',
        type: '(position: NotificationPosition) => void',
        defaultValue: "'bottom-right'",
        description: 'Sets the corner position for subsequent notifications.'
    },
    {
        name: 'setMaxNotifications',
        type: '(maximum: number) => void',
        defaultValue: '5',
        description: 'Sets the maximum number of simultaneous notifications (oldest evicted first).'
    },
    {
        name: 'destroy',
        type: '() => void',
        description: 'Clears all active notifications and timers.'
    }
];

export const apiConfig = [
    {name: 'Notification', data: notificationProps},
    {name: 'NotificationProvider', data: providerProps},
    {name: 'useNotification (NotificationOptions)', data: notificationOptionsProps},
    {name: 'Vanilla Manager (notification)', data: vanillaNotificationApi},
];
