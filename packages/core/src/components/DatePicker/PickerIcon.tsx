import {createElement} from 'react';
import {pickerIconShapes, type PickerIconName} from './picker-markup';

export function PickerIcon({name, className}: {name: PickerIconName; className?: string}) {
    return <svg className={className} aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"
                fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        {pickerIconShapes[name].map(([tag, attributes], index) => createElement(tag, {...attributes, key: index}))}
    </svg>;
}
