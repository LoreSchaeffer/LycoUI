import {BaseController} from '../../vanilla/BaseController';
import {controllerRegistry} from '../../vanilla/controller-registry';
import {elementsInRoot, preserveDomAttributes} from '../../vanilla/scoped-dom';
import {normalizeProgress} from './progress-model';

export function initLycoProgressBars(root: ParentNode = document): void {
    for (const progress of elementsInRoot(root, '.progress[data-lyco-progress]')) {
        if (controllerRegistry.get(progress, 'progress')) continue;
        const fill = progress.querySelector<HTMLElement>(':scope > .progress-bar');
        if (!fill) continue;

        const controller = new BaseController();
        controller.addCleanup(preserveDomAttributes(progress, ['role', 'aria-valuemin', 'aria-valuemax', 'aria-valuenow']));
        const originalTransform = fill.style.getPropertyValue('transform');
        const originalPriority = fill.style.getPropertyPriority('transform');
        const hadStyle = fill.hasAttribute('style');
        controller.addCleanup(() => {
            fill.style.setProperty('transform', originalTransform, originalPriority);
            if (!hadStyle && fill.style.length === 0) fill.removeAttribute('style');
        });
        const update = () => {
            const {value, max, fraction} = normalizeProgress(Number(progress.dataset.value), Number(progress.dataset.max));
            progress.setAttribute('role', 'progressbar');
            progress.setAttribute('aria-valuemin', '0');
            progress.setAttribute('aria-valuemax', String(max));
            progress.setAttribute('aria-valuenow', String(value));
            fill.style.transform = `scaleX(${fraction})`;
        };
        const Observer = progress.ownerDocument.defaultView?.MutationObserver;
        const observer = Observer && new Observer(update);
        observer?.observe(progress, {attributes: true, attributeFilter: ['data-value', 'data-max']});
        controller.addCleanup(() => observer?.disconnect());
        update();
        controllerRegistry.register(progress, 'progress', controller);
    }
}
