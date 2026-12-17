const svgNamespace = 'http://www.w3.org/2000/svg';
type Shape = readonly [tag: 'rect' | 'line' | 'circle' | 'polyline', attributes: Readonly<Record<string, string>>];

const calendar: readonly Shape[] = [
    ['rect', {x: '3', y: '4', width: '18', height: '18', rx: '2', ry: '2'}],
    ['line', {x1: '16', y1: '2', x2: '16', y2: '6'}],
    ['line', {x1: '8', y1: '2', x2: '8', y2: '6'}],
    ['line', {x1: '3', y1: '10', x2: '21', y2: '10'}],
];

export type PickerIconName = 'date' | 'time' | 'datetime' | 'previous' | 'next' | 'chevron';
export const pickerIconShapes: Readonly<Record<PickerIconName, readonly Shape[]>> = {
    date: calendar,
    time: [['circle', {cx: '12', cy: '12', r: '10'}], ['polyline', {points: '12 6 12 12 16 14'}]],
    datetime: [...calendar, ['polyline', {points: '12 14 12 17 14 17'}]],
    previous: [['polyline', {points: '15 18 9 12 15 6'}]],
    next: [['polyline', {points: '9 18 15 12 9 6'}]],
    chevron: [['polyline', {points: '6 9 12 15 18 9'}]],
};

export function createPickerIcon(doc: Document, name: PickerIconName): SVGSVGElement {
    const svg = doc.createElementNS(svgNamespace, 'svg');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    for (const [tag, attributes] of pickerIconShapes[name]) {
        const shape = doc.createElementNS(svgNamespace, tag);
        for (const [key, value] of Object.entries(attributes)) shape.setAttribute(key, value);
        svg.append(shape);
    }
    return svg;
}

export const calendarWeekdayClass = 'datepicker-cal-day-header';

export function calendarCellClass(states: {outside: boolean; selected: boolean; today: boolean; disabled: boolean; focused: boolean}): string {
    const activeClasses = Object.entries(states).filter(([, active]) => active).map(([name]) => `is-${name}`);
    return ['datepicker-cal-cell', ...activeClasses].join(' ');
}
