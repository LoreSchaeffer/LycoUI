import {useState} from 'react';
import {ColorPicker} from '@loreschaeffer/lyco-ui';

export const title = 'Basic usage';
export const description = <p>Type a HEX or RGB value, or select a color with the platform picker. Press Enter or leave the text field to confirm.</p>;
export const order = 1;
export const vanillaHtml = `
<label for="accent-color">Accent color</label>
<input id="accent-color" name="accent" type="color" value="#3366cc" data-lyco-colorpicker>
`;

export default function BasicExample() {
    const [color, setColor] = useState('#3366CC');

    return <ColorPicker value={color} onChange={setColor}/>;
}
