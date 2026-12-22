import {beforeAll, describe, expect, it} from 'vitest';
import {compileString} from 'sass';
import postcss, {type Root, type Rule} from 'postcss';

describe('Navbar and Sidebar stacking contracts', () => {
    let css: Root;
    let rootTokens: Map<string, string>;

    beforeAll(() => {
        const source = [
            "@use 'styles/global';",
            "@use 'components/Navbar/Navbar';",
            "@use 'components/Sidebar/Sidebar';",
            "@use 'components/Tooltip/Tooltip';",
        ].join('\n');
        css = postcss.parse(compileString(source, {loadPaths: ['packages/core/src']}).css);
        rootTokens = new Map<string, string>();
        css.walkRules(':root', rule => {
            rule.walkDecls(decl => {
                if (decl.prop.startsWith('--')) rootTokens.set(decl.prop, decl.value.trim());
            });
        });
    });

    function declarationsFor(selector: string): Map<string, string> {
        const decls = new Map<string, string>();
        css.walkRules((rule: Rule) => {
            if (rule.selectors.includes(selector)) {
                rule.walkDecls(decl => {
                    decls.set(decl.prop, decl.value.trim());
                });
            }
        });
        return decls;
    }

    it('applies an explicit z-index on base, sticky, and fixed Navbar above in-page dropdowns', () => {
        const base = declarationsFor('.navbar');
        const sticky = declarationsFor('.navbar-sticky');
        const fixed = declarationsFor('.navbar-fixed');

        expect(base.get('position')).toBe('relative');
        expect(base.get('--navbar-zindex')).toBe('var(--z-sticky, 1020)');
        expect(base.get('z-index')).toBe('var(--navbar-zindex)');

        expect(sticky.get('z-index')).toBe('var(--navbar-zindex)');
        expect(fixed.get('--navbar-zindex')).toBe('var(--z-fixed, 1030)');
        expect(fixed.get('z-index')).toBe('var(--navbar-zindex)');

        const stickyZ = Number(rootTokens.get('--z-sticky'));
        const fixedZ = Number(rootTokens.get('--z-fixed'));
        const dropdownZ = Number(rootTokens.get('--z-dropdown'));
        expect(stickyZ).toBeGreaterThan(dropdownZ);
        expect(fixedZ).toBeGreaterThan(stickyZ);
    });

    it('keeps collapsed Navbar panels elevated inside the navbar stacking context', () => {
        const collapse = declarationsFor('.navbar-collapse');
        expect(collapse.get('position')).toBe('relative');
        expect(Number(collapse.get('z-index'))).toBeGreaterThan(0);
    });

    it('applies an explicit z-index on base, fixed, and overlay Sidebar and its backdrop/resizer', () => {
        const base = declarationsFor('.sidebar');
        const fixed = declarationsFor('.sidebar-fixed');
        const overlay = declarationsFor('.sidebar-overlay');
        const backdrop = declarationsFor('.sidebar-backdrop');
        const resizer = declarationsFor('.sidebar-resizer');

        expect(base.get('position')).toBe('relative');
        expect(base.get('--sidebar-zindex')).toBe('var(--z-sticky, 1020)');
        expect(base.get('z-index')).toBe('var(--sidebar-zindex)');

        expect(fixed.get('--sidebar-zindex')).toBe('var(--z-fixed, 1030)');
        expect(fixed.get('z-index')).toBe('var(--sidebar-zindex)');

        expect(backdrop.get('z-index')).toBe('var(--z-backdrop, 1040)');
        expect(overlay.get('--sidebar-zindex')).toBe('var(--z-modal, 1050)');
        expect(overlay.get('z-index')).toBe('var(--sidebar-zindex)');
        expect(Number(resizer.get('z-index'))).toBeGreaterThan(0);

        const backdropZ = Number(rootTokens.get('--z-backdrop'));
        const modalZ = Number(rootTokens.get('--z-modal'));
        const fixedZ = Number(rootTokens.get('--z-fixed'));
        expect(backdropZ).toBeGreaterThan(fixedZ);
        expect(modalZ).toBeGreaterThan(backdropZ);
    });

    it('uses declared --z-* tokens rather than undefined --z-index-* tokens across Navbar, Sidebar, and Tooltip', () => {
        const invalidTokens: string[] = [];
        css.walkDecls(decl => {
            if (decl.value.includes('--z-index-')) {
                invalidTokens.push(`${decl.parent?.toString().slice(0, 60)} -> ${decl.prop}: ${decl.value}`);
            }
        });
        expect(invalidTokens).toEqual([]);

        const tooltip = declarationsFor('.tooltip-content');
        expect(tooltip.get('z-index')).toBe('var(--z-tooltip, 1070)');
        expect(Number(rootTokens.get('--z-tooltip'))).toBeGreaterThan(Number(rootTokens.get('--z-modal')));
    });
});
