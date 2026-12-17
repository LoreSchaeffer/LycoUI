import {readdirSync, readFileSync} from 'node:fs';
import {join} from 'node:path';
import {renderToStaticMarkup} from 'react-dom/server';
import {beforeAll, describe, expect, it} from 'vitest';
import {compileString} from 'sass';
import postcss, {type Root} from 'postcss';
import scssSyntax from 'postcss-scss';
import {ButtonGroup} from '../../packages/core/src/components/Button/ButtonGroup';
import {Timeline} from '../../packages/core/src/components/Timeline/Timeline';
import {breakpoints} from '../../packages/core/src/styles/breakpoints';
import {pickerCompactQuery} from '../../packages/core/src/components/DatePicker/picker-mode';

describe('layout contracts', () => {
    let css: Root;

    beforeAll(() => {
        const styles = ['styles/global', 'styles/utilities', 'components/Grid/Grid'];
        const source = styles.map(style => `@use '${style}';`).join('\n');
        css = postcss.parse(compileString(source, {loadPaths: ['packages/core/src']}).css);
    });

    it('uses the same opt-in responsive group class as HTML', () => {
        const html = renderToStaticMarkup(<ButtonGroup responsive>Actions</ButtonGroup>);
        expect(html).toContain('class="btn-group btn-group-responsive"');
    });

    it('maps historical vertical alignment to the logical timeline modifier', () => {
        expect(renderToStaticMarkup(<Timeline align="right" />)).toContain('timeline-end');
        expect(renderToStaticMarkup(<Timeline orientation="horizontal" align="right" />)).not.toContain('timeline-end');
    });

    it('provides a contained grid row and an optional padded grid container', () => {
        const selectors: string[] = [];
        css.walkRules(rule => { selectors.push(rule.selector); });
        expect(selectors).toContain('.grid-container');
        css.walkRules('.row', rule => {
            expect(rule.nodes.map(node => node.type === 'decl' ? node.prop : null)).not.toContain('margin-left');
        });
    });

    it('ships breakpoint variants of the documented spacing utilities', () => {
        for (const [selector, property, value, minimum] of [
            ['.sm\\:d-flex', 'display', 'flex', breakpoints.sm],
            ['.md\\:gap-4', 'gap', 'var(--spacing-4)', breakpoints.md],
            ['.lg\\:w-100', 'width', '100%', breakpoints.lg],
            ['.xl\\:flex-row', 'flex-direction', 'row', breakpoints.xl],
            ['.xxl\\:p-8', 'padding', 'var(--spacing-8)', breakpoints.xxl],
        ]) {
            const rules: string[] = [];
            css.walkRules(selector, rule => {
                if (rule.parent?.type === 'atrule') rules.push(rule.parent.params);
                expect(rule.nodes.some(node => node.type === 'decl' && node.prop === property && node.value.includes(value))).toBe(true);
            });
            expect(rules).toContain(`screen and (min-width: ${minimum})`);
        }
    });

    it('exports the CSS breakpoint values for picker and documentation matchMedia queries', () => {
        expect(breakpoints).toEqual({sm: '640px', md: '768px', lg: '1024px', xl: '1280px', xxl: '1536px'});
        expect(pickerCompactQuery).toBe(`(max-width: ${breakpoints.md})`);
    });

    it('points text semantics at palette tokens that exist', () => {
        const tokens = new Map<string, string>();
        css.walkRules(':root', rule => rule.walkDecls(decl => { tokens.set(decl.prop, decl.value); }));
        for (const semantic of ['success', 'warning', 'danger', 'info']) {
            const mention = tokens.get(`--color-text-${semantic}`)?.match(/^var\((--[\w-]+)\)$/)?.[1];
            expect(mention).toBeDefined();
            expect(tokens.get(mention!)).toMatch(/^#[\da-f]{6}$/i);
        }
    });

    it('uses declared core tokens or explicit fallbacks across all docs stylesheets', () => {
        const declared = new Set<string>();
        css.walkDecls(decl => {
            if (decl.prop.startsWith('--')) declared.add(decl.prop);
        });
        const docsFiles: string[] = [];
        const walk = (dir: string) => {
            for (const entry of readdirSync(dir, {withFileTypes: true})) {
                const fullPath = join(dir, entry.name);
                if (entry.isDirectory()) walk(fullPath);
                else if (entry.name.endsWith('.scss')) docsFiles.push(fullPath);
            }
        };
        walk('packages/docs/src');
        expect(docsFiles.length).toBeGreaterThan(0);

        const unresolved: string[] = [];
        for (const file of docsFiles) {
            const root = scssSyntax.parse(readFileSync(file, 'utf8'), {from: file});
            root.walkDecls(decl => {
                if (decl.prop.startsWith('--')) declared.add(decl.prop);
                for (const match of decl.value.matchAll(/var\(\s*(--[\w-]+)\s*(,|\))/g)) {
                    const [, token, terminator] = match;
                    if (terminator !== ',' && !declared.has(token)) unresolved.push(`${file}: ${token}`);
                }
            });
        }
        expect(unresolved).toEqual([]);
    });
});
