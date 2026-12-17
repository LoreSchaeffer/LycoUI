import {floatingPortalHost, type FloatingPlacement} from '../../interaction/floating-position';
import {BaseController} from '../../vanilla/BaseController';
import {controllerRegistry} from '../../vanilla/controller-registry';
import {elementsInRoot} from '../../vanilla/scoped-dom';
import {attachTooltip, bindTooltipTrigger} from './tooltip-trigger';

const placements = new Set<string>(['top', 'bottom', 'left', 'right', 'inline-start', 'inline-end']);
let tooltipCount = 0;

export class TooltipController extends BaseController {
    private readonly element: HTMLElement;
    private readonly binding: ReturnType<typeof bindTooltipTrigger>;
    private detach?: () => void;

    constructor(element: HTMLElement) {
        super();
        this.element = element;
        this.binding = bindTooltipTrigger(element, trigger => {
            this.detach?.();
            this.detach = trigger ? this.show(trigger) : undefined;
        });
        element.dataset.lycoInitialized = 'true';
    }

    private show(trigger: HTMLElement): (() => void) | undefined {
        const {lycoTooltip, lycoTooltipPosition, lycoTooltipOffset} = this.element.dataset;
        if (!lycoTooltip) return;
        const owner = trigger.ownerDocument;
        const tooltip = owner.createElement('div');
        tooltip.className = 'tooltip-content';
        tooltip.setAttribute('role', 'tooltip');
        do tooltip.id = `lyco-tooltip-${++tooltipCount}`; while (owner.getElementById(tooltip.id));
        tooltip.textContent = lycoTooltip;
        floatingPortalHost(trigger).append(tooltip);
        const placement = placements.has(lycoTooltipPosition ?? '') ? lycoTooltipPosition as FloatingPlacement : 'top';
        const offset = lycoTooltipOffset?.trim() ? Number(lycoTooltipOffset) : 8;
        const detach = attachTooltip(trigger, tooltip, placement, Number.isFinite(offset) ? offset : 8, this.binding.hide);
        const releaseSurface = this.binding.bindSurface(tooltip);
        return () => {
            releaseSurface();
            detach();
            tooltip.remove();
        };
    }

    public override destroy(): void {
        this.detach?.();
        this.binding.destroy();
        super.destroy();
        delete this.element.dataset.lycoInitialized;
    }
}

export const initTooltips = (root: ParentNode = document): void => {
    for (const element of elementsInRoot(root, '[data-lyco-tooltip]')) {
        if (!controllerRegistry.get(element, 'tooltip')) controllerRegistry.register(element, 'tooltip', new TooltipController(element));
    }
};
