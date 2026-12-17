import {BaseController} from '../../vanilla/BaseController';
import {controllerRegistry} from '../../vanilla/controller-registry';
import {elementsInRoot, preserveDomAttributes} from '../../vanilla/scoped-dom';
import {normalizeActiveStep, stepState} from './stepper-model';

export function initLycoSteppers(root: ParentNode = document): void {
    for (const stepper of elementsInRoot(root, '.stepper[data-active-step]:not([data-lyco-react])')) {
        if (controllerRegistry.get(stepper, 'stepper')) continue;
        const controller = new BaseController();
        const owned = new Map<HTMLElement, {description: HTMLElement; restore: () => void}>();
        const update = () => {
            const steps = Array.from(stepper.querySelectorAll<HTMLElement>(':scope > li.step'));
            const active = normalizeActiveStep(Number(stepper.dataset.activeStep ?? 0), steps.length);
            for (const [step, {description, restore}] of owned) {
                if (steps.includes(step)) continue;
                description.remove();
                restore();
                owned.delete(step);
            }
            steps.forEach((step, index) => {
                let state = owned.get(step);
                if (!state) {
                    const description = stepper.ownerDocument.createElement('span');
                    description.className = 'visually-hidden';
                    description.textContent = 'Completed: ';
                    state = {description, restore: preserveDomAttributes(step, ['class', 'aria-current'])};
                    owned.set(step, state);
                }
                const {isActive, isCompleted} = stepState(index, active);
                step.classList.toggle('is-active', isActive);
                step.classList.toggle('is-completed', isCompleted);
                if (isActive) step.setAttribute('aria-current', 'step');
                else step.removeAttribute('aria-current');
                if (isCompleted && state.description.parentNode !== step) step.prepend(state.description);
                if (!isCompleted) state.description.remove();
            });
        };
        const Observer = stepper.ownerDocument.defaultView?.MutationObserver;
        const observer = Observer && new Observer(update);
        observer?.observe(stepper, {attributes: true, attributeFilter: ['data-active-step'], childList: true});
        controller.addCleanup(() => {
            observer?.disconnect();
            for (const {description, restore} of owned.values()) {
                description.remove();
                restore();
            }
        });
        update();
        controllerRegistry.register(stepper, 'stepper', controller);
    }
}
