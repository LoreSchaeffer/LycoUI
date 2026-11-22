import {Button} from '@loreschaeffer/lyco-ui';

export const title = 'Color Variants';
export const description = <p>Set <code>variant</code> in React or use a <code>btn-*</code> color class in HTML. Filled and transparent buttons use separate foreground colors so text stays readable on the built-in surfaces. When overriding a fill with <code>--btn-color-base</code>, set <code>--btn-color-contrast</code> to match.</p>;
export const order = 0;

export const vanillaHtml = `
<button class="btn btn-primary">Primary</button>
<button class="btn btn-secondary">Neutral</button>
<button class="btn btn-danger">Danger</button>
<button class="btn btn-warning">Warning</button>
<button class="btn btn-success">Success</button>
<button class="btn btn-info">Info</button>
<button class="btn btn-purple">Purple</button>
<button class="btn btn-white">White</button>
`;

export default function VariantsExample() {
    return (
        <div className="d-flex" style={{gap: '0.75rem', flexWrap: 'wrap'}}>
            <Button variant="primary">Primary</Button>
            <Button variant="secondary">Neutral</Button>
            <Button variant="danger">Danger</Button>
            <Button variant="warning">Warning</Button>
            <Button variant="success">Success</Button>
            <Button variant="info">Info</Button>
            <Button variant="purple">Purple</Button>
            <Button variant="white">White</Button>
        </div>
    );
}
