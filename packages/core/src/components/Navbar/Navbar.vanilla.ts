import {CollapseController} from '../../primitives/Collapse/CollapseController';
import {MenuController} from '../../primitives/Menu/MenuController';
import {BaseController} from '../../vanilla/BaseController';
import {controllerRegistry} from '../../vanilla/controller-registry';
import {elementsInRoot} from '../../vanilla/scoped-dom';

export function initLycoNavbars(root: ParentNode = document): void {
    const navbars = elementsInRoot(root, '.navbar');
    navbars.forEach(navbar => {
        if (!controllerRegistry.get(navbar, 'navbar')) {
            const controller = new LycoNavbarController(navbar);
            controllerRegistry.register(navbar, 'navbar', controller);
            navbar.dataset.lycoInitialized = 'true';
        }
    });
}

/**
 * Controller for the Vanilla JS LycoNavbar component.
 */
export class LycoNavbarController extends BaseController {
    private readonly collapseControllers: CollapseController[] = [];
    private readonly menuControllers: MenuController[] = [];

    constructor(navbar: HTMLElement) {
        super();
        const view = navbar.ownerDocument.defaultView;
        const withinNavbar = <T extends HTMLElement>(selector: string) =>
            [...navbar.querySelectorAll<T>(selector)].filter(element => {
                const owner = element.closest('.navbar');
                return owner === navbar || !navbar.contains(owner);
            });
        const toggles = withinNavbar<HTMLButtonElement>('.navbar-toggle');
        const collapses = withinNavbar<HTMLElement>('.navbar-collapse');
        toggles.forEach((toggle, index) => {
            const controlsId = toggle.getAttribute('aria-controls');
            const panel = controlsId
                ? collapses.find(candidate => candidate.id === controlsId)
                : collapses[index];
            if (!panel) return;
            const controller = new CollapseController(
                toggle,
                panel,
                toggle.getAttribute('aria-expanded') === 'true',
                () => view?.getComputedStyle(toggle).display === 'none',
            );
            this.collapseControllers.push(controller);
            this.addCleanup(() => controller.destroy());
        });
        if (view && this.collapseControllers.length > 0) {
            this.listen(view, 'resize', () => this.collapseControllers.forEach((controller) => controller.sync()));
        }
        withinNavbar<HTMLElement>('.navbar-dropdown').forEach((dropdown) => {
            const trigger = dropdown.querySelector<HTMLElement>('.navbar-dropdown-trigger');
            const surface = dropdown.querySelector<HTMLElement>('.navbar-dropdown-menu');
            if (!trigger || !surface) return;
            const controller = new MenuController(trigger, surface);
            this.menuControllers.push(controller);
            this.addCleanup(() => controller.destroy());
        });
        withinNavbar<HTMLElement>('.navbar-link:not(.navbar-dropdown-trigger)').forEach((link) => {
            this.listen(link, 'click', () => this.closeAll());
        });
        this.addCleanup(() => {
            delete navbar.dataset.lycoInitialized;
        });
    }

    private closeAll(): void {
        this.collapseControllers.forEach((controller) => controller.close());
        this.menuControllers.forEach((controller) => controller.close());
    }
}
