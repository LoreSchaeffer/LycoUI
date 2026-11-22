import './DropdownMenu.scss';
import {ActionMenuController, matchesInRoot, resolveMenuTarget} from '../../primitives/Menu/ActionMenuController';
import {classContract} from '../../styles/class-contract';
import {controllerRegistry} from '../../vanilla/controller-registry';

export type {MenuSelectionDetail} from '../../primitives/Menu/ActionMenuController';

export class LycoDropdownMenuController extends ActionMenuController {
    constructor(trigger: HTMLElement, target: HTMLElement) {
        super(trigger, target, 'dropdown');
    }
}

export function initLycoDropdownMenus(root: ParentNode = document): void {
    const bind = (trigger: HTMLElement, target: HTMLElement | null) => {
        if (target && !controllerRegistry.get(trigger, 'dropdown-menu')) {
            controllerRegistry.register(trigger, 'dropdown-menu', new LycoDropdownMenuController(trigger, target));
        }
    };
    for (const trigger of matchesInRoot(root, '[data-lyco-toggle="dropdown"]')) {
        const selector = trigger.getAttribute('data-lyco-target');
        bind(trigger, resolveMenuTarget(trigger, selector, root) ?? resolveMenuTarget(trigger, selector));
    }
    const {root: container, trigger: toggle, menu} = classContract.dropdown;
    for (const element of matchesInRoot(root, `.${container}`)) {
        const trigger = element.querySelector<HTMLElement>(`.${toggle}`);
        const target = element.querySelector<HTMLElement>(`.${menu}`);
        if (trigger?.closest(`.${container}`) === element && target?.closest(`.${container}`) === element) bind(trigger, target);
    }
}
