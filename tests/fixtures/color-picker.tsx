import {createRoot} from 'react-dom/client';
import {ColorPicker} from '../../packages/core/src/components/ColorPicker/ColorPicker';

export function mountColorPicker(options: {compact?: boolean; swatches?: string[]; fieldset?: boolean; modal?: boolean}) {
    const host = document.createElement('div');
    host.id = 'color-picker-test';
    document.body.append(host);
    const {fieldset, modal, ...props} = options;
    if (modal) {
        const dialog = document.createElement('dialog');
        dialog.setAttribute('aria-label', 'Color settings');
        document.body.append(dialog);
        dialog.append(host);
        dialog.showModal();
    }
    const picker = <ColorPicker defaultValue="#112233" aria-label="Brand color" {...props}/>;
    createRoot(host).render(fieldset ? <fieldset>{picker}</fieldset> : picker);
}
