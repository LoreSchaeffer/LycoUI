import {Button} from '@loreschaeffer/lyco-ui';

export const title = 'States & Variations';
export const description = (<p>
    Use <code>outlined</code> or <code>ghost</code> for different visual weights,&nbsp;
    <code>isLoading</code> to show a spinner inside the button, and&nbsp;
    <code>disabled</code> to disable the button.
</p>);
export const order = 5;

export const vanillaHtml = `
<button type="button" class="btn btn-primary btn-outline">Outlined</button>
<button type="button" class="btn btn-primary btn-ghost">Ghost</button>
<button type="button" class="btn btn-primary btn-loading" disabled aria-busy="true">
    <span class="btn-icon btn-icon-start">
        <span class="spinner spinner-classic btn-spinner" aria-hidden="true"></span>
    </span>
    Loading
</button>
<button type="button" class="btn btn-primary" disabled>Disabled</button>
`;

export default function StatesExample() {
    return (
        <div className="d-flex" style={{gap: '0.75rem', flexWrap: 'wrap'}}>
            <Button outlined>Outlined</Button>
            <Button ghost>Ghost</Button>
            <Button isLoading>Loading</Button>
            <Button disabled>Disabled</Button>
        </div>
    );
}
