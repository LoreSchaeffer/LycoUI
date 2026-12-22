import {describe, expect, it} from 'vitest';
import {compileString} from 'sass';
import postcss, {type Rule} from 'postcss';
import {resolveFieldValidation} from '../../packages/core/src/interaction/field-validation.ts';

describe('resolveFieldValidation', () => {
    it('does not mark an untouched field invalid on blur alone, and validates after edit + blur or submit', () => {
        expect(resolveFieldValidation({mode: 'auto', hasBlurred: false, hasEdited: false, nativeValid: false, nativeMessage: 'Required'})).toEqual({state: null, message: ''});
        expect(resolveFieldValidation({mode: 'auto', hasBlurred: true, hasEdited: false, nativeValid: false, nativeMessage: 'Required'})).toEqual({state: null, message: ''});
        expect(resolveFieldValidation({mode: 'auto', hasBlurred: true, hasEdited: false, nativeValid: false, nativeMessage: 'Required', explicitMessage: 'Enter a valid URL'})).toEqual({state: null, message: ''});
        expect(resolveFieldValidation({mode: 'auto', hasBlurred: false, hasEdited: true, nativeValid: false, nativeMessage: 'Required'})).toEqual({state: null, message: ''});
        expect(resolveFieldValidation({mode: 'auto', hasBlurred: true, hasEdited: true, nativeValid: false, nativeMessage: 'Required'})).toEqual({state: 'invalid', message: 'Required'});
        expect(resolveFieldValidation({mode: 'auto', hasBlurred: false, hasEdited: false, hasSubmitted: true, nativeValid: false, nativeMessage: 'Required'})).toEqual({state: 'invalid', message: 'Required'});
    });

    it('uses custom and explicit messages predictably', () => {
        expect(resolveFieldValidation({mode: 'auto', hasBlurred: true, hasEdited: true, nativeValid: true, nativeMessage: '', customMessage: 'Taken'})).toEqual({state: 'invalid', message: 'Taken'});
        expect(resolveFieldValidation({mode: 'valid', hasBlurred: true, hasEdited: false, nativeValid: false, nativeMessage: 'Bad', explicitMessage: 'Good'})).toEqual({state: 'valid', message: 'Good'});
    });
});

describe('field validation message flow layout', () => {
    it('keeps input, textarea, and select validation messages in normal document flow', () => {
        const source = [
            "@use 'components/Input/Input';",
            "@use 'components/Textarea/Textarea';",
            "@use 'components/Select/Select';",
        ].join('\n');
        const css = postcss.parse(compileString(source, {loadPaths: ['packages/core/src']}).css);

        for (const selector of ['.input-message', '.textarea-message', '.select-error-message']) {
            let found = false;
            css.walkRules((rule: Rule) => {
                if (!rule.selectors.includes(selector)) return;
                found = true;
                rule.walkDecls(decl => {
                    expect(decl.prop, `${selector} should not be absolutely positioned`).not.toBe('position');
                    expect(decl.prop, `${selector} should not use absolute top offset`).not.toBe('top');
                });
            });
            expect(found, `expected CSS rule for ${selector}`).toBe(true);
        }
    });
});
