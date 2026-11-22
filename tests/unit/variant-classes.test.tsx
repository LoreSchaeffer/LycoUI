import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {describe, expect, it} from 'vitest';
import {compileString} from 'sass';
import postcss from 'postcss';
import {Badge} from '../../packages/core/src/components/Badge';
import {Button} from '../../packages/core/src/components/Button';
import {Card} from '../../packages/core/src/components/Card';
import {Checkbox} from '../../packages/core/src/components/Checkbox';
import {ProgressBar} from '../../packages/core/src/components/ProgressBar';
import {Radio} from '../../packages/core/src/components/Radio';
import {Spinner} from '../../packages/core/src/components/Spinner';
import {Table, TableBody, TableCell, TableRow} from '../../packages/core/src/components/Table';

const components = ['Button', 'Badge', 'Card', 'Checkbox', 'ProgressBar', 'Radio', 'Spinner', 'Table'];

describe('Shared React and HTML color classes', () => {
    it('exposes the same modifier classes from all covered React variants', () => {
        document.body.innerHTML = renderToStaticMarkup(<>
            <Button variant="success" style={{'--btn-color-base': '#abc123'} as React.CSSProperties}>Save</Button>
            <Badge variant="success">Done</Badge>
            <Card variant="primary">Card</Card>
            <Checkbox variant="green"/>
            <ProgressBar variant="success"/>
            <Radio variant="success"/>
            <Spinner variant="success"/>
            <Table variant="primary"><TableBody><TableRow variant="warning"><TableCell variant="success">Row</TableCell></TableRow></TableBody></Table>
        </>);
        for (const selector of [
            '.btn.btn-success', '.badge.badge-success', '.card.card-primary', '.checkbox.checkbox-green',
            '.progress.progress-success', '.radio.radio-success', '.spinner.spinner-success',
            'table.table-primary', 'tr.table-warning', 'td.table-success',
        ]) {
            expect(document.body.querySelector(selector), selector).not.toBeNull();
        }
        expect(document.querySelector<HTMLElement>('.btn-success')?.style.getPropertyValue('--btn-color-base')).toBe('#abc123');
        document.body.replaceChildren();
    });

    it('ships CSS bindings for documented modifiers and button aliases', () => {
        const imports = components.map(name => `@use "components/${name}/${name}.scss";`).join('\n');
        const css = postcss.parse(compileString(imports, {loadPaths: ['packages/core/src']}).css);
        for (const [selector, variable, token] of [
            ['.btn-primary', '--btn-color-base', '--color-primary'],
            ['.btn-success', '--btn-color-base', '--color-success'],
            ['.btn-neutral', '--btn-color-base', '--color-secondary'],
            ['.btn-base', '--btn-color-base', '--color-primary'],
            ['.badge-success', '--badge-color-base', '--color-success'],
            ['.card-primary', '--card-color-base', '--color-primary'],
            ['.checkbox-green', '--checkbox-color-base', '--green-500'],
            ['.progress-success', '--progress-color-base', '--color-success'],
            ['.radio-success', '--radio-color-base', '--color-success'],
            ['.spinner-success', '--spinner-color-base', '--color-success'],
            ['.table-success', '--table-color-base', '--color-success'],
        ]) {
            const declarations: string[] = [];
            css.walkRules(rule => {
                if (rule.selectors.includes(selector)) {
                    rule.walkDecls(variable, decl => { declarations.push(decl.value); });
                }
            });
            expect(declarations.join(' '), selector).toContain(token);
        }
    });
});
