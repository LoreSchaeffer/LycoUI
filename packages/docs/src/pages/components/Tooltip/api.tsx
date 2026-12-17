import type {PropDefinition} from "../../../components/api-reference/ApiReference.tsx";

export const tooltipProps: PropDefinition[] = [
    {
        name: 'content',
        type: 'React.ReactNode',
        defaultValue: 'undefined',
        description: 'The content to display inside the tooltip.',
    },
    {
        name: 'position',
        type: 'TooltipPosition',
        typeLink: '/docs/types#tooltip-position',
        defaultValue: "'top'",
        description: "Preferred placement ('top' | 'bottom' | 'left' | 'right' | 'inline-start' | 'inline-end'). Automatically flips and clamps within the viewport, and dismisses with Escape while preserving authored aria-describedby IDs.",
    },
    {
        name: 'children',
        type: 'ReactElement',
        defaultValue: 'undefined',
        description: 'The trigger element the tooltip wraps.',
    },
    {
        name: 'offset',
        type: 'number',
        defaultValue: '8',
        description: 'Distance in pixels between the tooltip and its trigger.',
    }
];

export const apiConfig = [
    {
        name: 'Tooltip',
        data: tooltipProps
    }
];
