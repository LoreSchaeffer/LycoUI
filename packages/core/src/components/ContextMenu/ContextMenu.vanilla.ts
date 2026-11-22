import './ContextMenu.scss';
import {ActionMenuController, matchesInRoot, resolveMenuTarget} from '../../primitives/Menu/ActionMenuController';
import {controllerRegistry} from '../../vanilla/controller-registry';

export type {MenuSelectionDetail} from '../../primitives/Menu/ActionMenuController';

export class LycoContextMenuController extends ActionMenuController {
    constructor(trigger: HTMLElement, target: HTMLElement) {
        super(trigger, target, 'context');
    }
}

export function initLycoContextMenus(root: ParentNode = document): void {
    for (const trigger of matchesInRoot(root, '[data-lyco-toggle="context-menu"], [data-lyco-context-menu]')) {
        if (controllerRegistry.get(trigger, 'context-menu')) continue;
        const selector = trigger.getAttribute('data-lyco-target') ?? trigger.getAttribute('data-lyco-context-menu');
        const target = resolveMenuTarget(trigger, selector, root) ?? resolveMenuTarget(trigger, selector);
        if (target) controllerRegistry.register(trigger, 'context-menu', new LycoContextMenuController(trigger, target));
    }
}
