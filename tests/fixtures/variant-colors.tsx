import {createRoot} from 'react-dom/client';
import type {FullVariant} from '../../packages/core/src/types/types';

const fromPackage = new URL(location.href).searchParams.has('package');
if (fromPackage) await import('@loreschaeffer/lyco-ui/style.css');
const {Badge, Button, Card, Checkbox, ProgressBar, Radio, Spinner, Table, TableBody, TableCell, TableRow} = fromPackage
    ? await import('@loreschaeffer/lyco-ui')
    : await import('../../packages/core/src/index');

const variants = [
    'primary', 'secondary', 'success', 'warning', 'danger', 'info', 'white',
    'red', 'orange', 'amber', 'yellow', 'lime', 'green', 'teal', 'cyan', 'blue', 'indigo', 'purple', 'fuchsia', 'pink',
] satisfies FullVariant[];
const styles = ['solid', 'outline', 'ghost'] as const;
const html = document.querySelector<HTMLElement>('#html-buttons')!;
for (const variant of variants) {
    for (const style of styles) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = `btn btn-${variant}${style === 'solid' ? '' : ` btn-${style}`}`;
        button.dataset.sample = `${variant}-${style}`;
        button.textContent = `${variant} ${style}`;
        html.append(button);
    }
}

createRoot(document.querySelector<HTMLElement>('#react-variants')!).render(<>
    <div id="react-buttons">
        {variants.flatMap(variant => styles.map(style => <Button
            key={`${variant}-${style}`}
            type="button"
            variant={variant}
            outlined={style === 'outline'}
            ghost={style === 'ghost'}
            data-sample={`${variant}-${style}`}
        >{`${variant} ${style}`}</Button>))}
    </div>
    <Button variant="success" style={{'--btn-color-base': '#fff', '--btn-color-contrast': '#000'} as React.CSSProperties}>Authored colors</Button>
    <Button variant="success" disabled>Disabled success</Button>
    <Badge variant="success" data-pair="badge">Success badge</Badge>
    <Card variant="primary" isDim={false} data-pair="card">Primary card</Card>
    <div data-fixture="checkbox"><Checkbox variant="green" checked readOnly label="Green checkbox"/></div>
    <div data-fixture="radio"><Radio variant="success" checked readOnly label="Success radio"/></div>
    <Spinner variant="success" data-pair="spinner"/>
    <ProgressBar variant="success" data-pair="progress" value={50}/>
    <ProgressBar data-pair="progress-default" value={50}/>
    <Table><TableBody><TableRow variant="warning">
        <TableCell data-pair="table-row">Warning row</TableCell>
        <TableCell variant="success" data-pair="table-cell">Success cell</TableCell>
    </TableRow></TableBody></Table>
</>);
