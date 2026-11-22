import {DocTemplate} from '../../../components/DocTemplate';
import {apiConfig} from './api';

const exampleModules = import.meta.glob('./examples/*.tsx', {eager: true});
const rawSources = import.meta.glob('./examples/*.tsx', {
    query: '?raw',
    import: 'default',
    eager: true,
});

export default function ColorPickerDoc() {
    return (
        <DocTemplate
            title="ColorPicker"
            description={<>
                <p>Choose a color from a preset palette or the platform picker. The editor accepts HEX and RGB and displays a six-digit HEX value.</p>
                <p>In HTML, add <code>data-lyco-colorpicker</code> to an <code>input[type=color]</code>. Use <code>data-lyco-swatches</code> for a comma-separated palette and <code>data-lyco-compact</code> for a swatch-only trigger. The original input participates in form submission and emits <code>input</code> and <code>change</code> when a new color is confirmed.</p>
            </>}
            importCode="import { ColorPicker } from '@loreschaeffer/lyco-ui';"
            a11yNotes="The palette button opens a named dialog. Escape closes it and returns focus to the button. The editor and platform picker have separate targets. Browsers without a platform picker can still use the text editor."
            exampleModules={exampleModules}
            rawSources={rawSources as Record<string, string>}
            apiConfig={apiConfig}
        />
    );
}
