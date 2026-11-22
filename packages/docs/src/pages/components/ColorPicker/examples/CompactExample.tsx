import {useState} from 'react';
import {ColorPicker} from '@loreschaeffer/lyco-ui';

export const title = 'Compact picker';
export const description = <p>Use <code>compact</code> in React or <code>data-lyco-compact</code> in HTML to show just the color swatch.</p>;
export const order = 3;
export const vanillaHtml = `
<input name="highlight" type="color" value="#e11d48" aria-label="Highlight color"
       data-lyco-colorpicker data-lyco-compact>
`;

export default function CompactExample() {
    const [color, setColor] = useState('#E11D48');

    return <ColorPicker value={color} onChange={setColor} compact/>;
}
