import {BaseController} from '../../vanilla/BaseController';
import {controllerRegistry} from '../../vanilla/controller-registry';
import {elementsInRoot} from '../../vanilla/scoped-dom';
import {onCheckboxReset} from './checkbox-state';

const selector = 'input[type="checkbox"][data-lyco-indeterminate]';

export function initLycoCheckboxes(root: ParentNode = document): void {
    const inputs = elementsInRoot<HTMLInputElement>(root, selector);
    for (const input of inputs) {
        if (controllerRegistry.get(input, 'checkbox')) continue;
        const controller = new BaseController();
        const original = input.indeterminate;
        const getIndeterminate = () => input.hasAttribute('data-lyco-indeterminate') && input.dataset.lycoIndeterminate !== 'false';
        const sync = () => { input.indeterminate = getIndeterminate(); };
        const Observer = input.ownerDocument.defaultView?.MutationObserver ?? MutationObserver;
        const observer = new Observer(sync);
        observer.observe(input, {attributes: true, attributeFilter: ['data-lyco-indeterminate']});
        controller.addCleanup(() => {
            observer.disconnect();
            input.indeterminate = original;
        });
        controller.addCleanup(onCheckboxReset(input, getIndeterminate));
        sync();
        controllerRegistry.register(input, 'checkbox', controller);
    }
}
