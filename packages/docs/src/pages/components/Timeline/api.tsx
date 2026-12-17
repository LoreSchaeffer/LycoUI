import type {PropDefinition} from "../../../components/api-reference/ApiReference.tsx";

export const timelinePropsData: PropDefinition[] = [
    {
        name: 'orientation',
        type: "'horizontal' | 'vertical'",
        defaultValue: "'vertical'",
        description: 'The orientation of the timeline.'
    },
    {
        name: 'align',
        type: "'start' | 'end' | 'alternate' | 'left' | 'right'",
        defaultValue: "'start'",
        description: <>Vertical timelines support logical start, end, and alternating layouts. <code>left</code> and <code>right</code> are aliases for <code>start</code> and <code>end</code>. In HTML, use <code>.timeline-end</code> with <code>.timeline-vertical</code> for end alignment.</>
    },
    {
        name: 'children',
        type: 'React.ReactNode',
        description: 'The `TimelineItem` components to be rendered inside the timeline.'
    }
];

export const timelineItemPropsData: PropDefinition[] = [
    {
        name: 'title',
        type: 'React.ReactNode',
        description: 'The main title or content of the timeline event.'
    },
    {
        name: 'time',
        type: 'React.ReactNode',
        description: 'An optional timestamp or date for the event.'
    },
    {
        name: 'icon',
        type: 'React.ReactNode',
        description: 'An optional custom icon to override the default circular indicator.'
    },
    {
        name: 'color',
        type: 'string',
        description: 'Custom theme color name (e.g. `success`, `danger`) to override the default primary color for this specific item.'
    }
];

export const apiConfig = [
    {name: 'Timeline Props', data: timelinePropsData},
    {name: 'TimelineItem Props', data: timelineItemPropsData}
];
