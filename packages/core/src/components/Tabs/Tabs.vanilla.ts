import {setAriaSelected} from '../../utils/aria';
import {BaseController} from '../../vanilla/BaseController';
import {controllerRegistry} from '../../vanilla/controller-registry';
import {elementsInRoot, isElementNode, preserveDomAttributes} from '../../vanilla/scoped-dom';
import {handleTabListKey, isDisabledTab, tabListSelector, tabSelector} from './tab-list';

const selector = '.tabs';

export class TabsController extends BaseController {
    private readonly element: HTMLElement;
    private readonly triggers: HTMLButtonElement[];
    private readonly contents: HTMLElement[];
    private readonly tabLists: HTMLElement[];

    constructor(element: HTMLElement) {
        super();
        this.element = element;
        const owned = <T extends HTMLElement>(selector: string) =>
            [...element.querySelectorAll<T>(selector)].filter(item => item.closest('.tabs') === element);
        this.triggers = owned<HTMLButtonElement>(tabSelector);
        this.contents = owned('[data-lyco-tab-value][role="tabpanel"]');
        this.tabLists = owned<HTMLElement>(tabListSelector);
        if (controllerRegistry.get(element, 'tabs')) return;

        this.init();
        controllerRegistry.register(element, 'tabs', this);
        element.dataset.lycoInitialized = 'true';
    }

    private init(): void {
        const enabled = this.triggers.filter(trigger => !isDisabledTab(trigger));
        const active = enabled.find(trigger => trigger.getAttribute('aria-selected') === 'true')
            ?? enabled.find(trigger => trigger.classList.contains('is-active')) ?? enabled[0];
        const idPrefix = `lyco-tabs-${Math.random().toString(36).slice(2, 11)}`;

        this.tabLists.forEach(list => {
            this.addCleanup(preserveDomAttributes(list, ['tabindex']));
            if (!list.hasAttribute('tabindex')) list.tabIndex = -1;
        });

        this.triggers.forEach(trigger => {
            this.addCleanup(preserveDomAttributes(trigger, ['id', 'aria-controls', 'aria-selected', 'tabindex', 'class']));
        });
        this.contents.forEach(content => {
            this.addCleanup(preserveDomAttributes(content, ['id', 'aria-labelledby', 'aria-hidden', 'hidden', 'style']));
        });

        this.triggers.forEach(trigger => {
            const value = trigger.dataset.lycoTabValue;
            if (!value) return;
            const panel = this.contents.find(content => content.dataset.lycoTabValue === value);
            trigger.id ||= `${idPrefix}-tab-${value}`;
            if (panel) {
                panel.id ||= trigger.getAttribute('aria-controls') || `${idPrefix}-panel-${value}`;
                trigger.setAttribute('aria-controls', panel.id);
                panel.setAttribute('aria-labelledby', trigger.id);
            }
            this.listen(trigger, 'click', () => this.activate(trigger));
        });
        this.activate(active);

        this.listen(this.element, 'keydown', event => {
            if (!isElementNode(event.target) || event.target.closest('.tabs') !== this.element) return;
            const list = event.target.closest<HTMLElement>(tabListSelector);
            if (!list) return;
            handleTabListKey(event as KeyboardEvent, list);
        });
    }

    private activate(active: HTMLButtonElement | undefined): void {
        if (active && isDisabledTab(active)) return;
        for (const trigger of this.triggers) {
            const selected = trigger === active;
            trigger.classList.toggle('is-active', selected);
            setAriaSelected(trigger, selected);
            trigger.tabIndex = selected ? 0 : -1;
        }
        for (const content of this.contents) {
            const selected = Boolean(active && content.dataset.lycoTabValue === active.dataset.lycoTabValue);
            content.hidden = !selected;
            content.style.display = selected ? '' : 'none';
            if (selected) content.removeAttribute('aria-hidden');
            else content.setAttribute('aria-hidden', 'true');
        }
    }

    public override destroy(): void {
        if (controllerRegistry.get(this.element, 'tabs') === this) {
            controllerRegistry.unregister(this.element, 'tabs');
        } else {
            super.destroy();
        }
    }
}

export const initTabs = (root: ParentNode = document): void => {
    for (const element of elementsInRoot(root, selector)) {
        if (!controllerRegistry.get(element, 'tabs')) new TabsController(element);
    }
};


