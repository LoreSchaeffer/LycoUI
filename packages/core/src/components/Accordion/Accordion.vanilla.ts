import {BaseController} from '../../vanilla/BaseController';
import {controllerRegistry} from '../../vanilla/controller-registry';
import {elementsInRoot, preserveDomAttributes} from '../../vanilla/scoped-dom';
import {manageAccordionPanel} from './accordion-panel';

export function initLycoAccordions(root: ParentNode = document): void {
    const accordions = elementsInRoot<HTMLDivElement>(root, '.accordion-custom');
    accordions.forEach(accordion => {
        if (!controllerRegistry.get(accordion, 'accordion')) {
            controllerRegistry.register(accordion, 'accordion', new LycoAccordionController(accordion));
            accordion.dataset.lycoInitialized = 'true';
        }
    });
}

class LycoAccordionController extends BaseController {
    private readonly element: HTMLElement;
    private readonly allowMultiple: boolean;
    private items: AccordionItemController[] = [];

    constructor(customElement: HTMLDivElement) {
        super();
        this.element = customElement;
        this.allowMultiple = customElement.getAttribute('data-allow-multiple') === 'true';
        const variant = customElement.getAttribute('data-variant') || 'primary';
        const flush = customElement.getAttribute('data-flush') === 'true';

        this.addCleanup(preserveDomAttributes(customElement, ['class', 'style']));
        customElement.classList.add('accordion');
        customElement.style.setProperty('--accordion-color-base', `var(--${variant}-500, var(--color-${variant}))`);
        if (flush) {
            customElement.classList.add('accordion-flush');
        }

        const customItems = customElement.querySelectorAll<HTMLDivElement>(':scope > .accordion-item-custom');
        let index = 0;
        customItems.forEach(customItem => {
            const itemController = new AccordionItemController(customItem, this, index++, this.allowMultiple || !this.items.some(item => item.isOpen()));
            this.items.push(itemController);
            this.addCleanup(() => itemController.destroy());
        });
    }

    public handleToggle(toggledItem: AccordionItemController): void {
        const isNowOpen = toggledItem.isOpen();

        if (!this.allowMultiple && isNowOpen) {
            this.items.forEach(item => {
                if (item !== toggledItem && item.isOpen()) {
                    item.close();
                }
            });
        }
        const view = this.element.ownerDocument.defaultView;
        const options = {bubbles: true, detail: {key: toggledItem.key, activeKeys: this.items.filter(item => item.isOpen()).map(item => item.key)}};
        this.element.dispatchEvent(new (view?.CustomEvent ?? CustomEvent)('lyco:accordion-change', options));
    }

}

class AccordionItemController {
    private readonly customItem: HTMLDivElement;
    private readonly contentNodes: Node[];
    private readonly element: HTMLDivElement;
    private readonly button: HTMLButtonElement;
    private readonly parent: LycoAccordionController;
    private readonly panel: ReturnType<typeof manageAccordionPanel>;
    readonly key: string;
    private open = false;

    private readonly _onClick: () => void;
    private readonly restore: () => void;

    constructor(customItem: HTMLDivElement, parent: LycoAccordionController, index: number, canStartOpen: boolean) {
        this.customItem = customItem;
        this.parent = parent;
        const document = customItem.ownerDocument;
        this.restore = preserveDomAttributes(customItem, ['class']);

        const title = customItem.getAttribute('data-title') || 'Item';
        const disabled = customItem.hasAttribute('disabled');
        const initiallyOpen = canStartOpen && !disabled && customItem.getAttribute('data-open') === 'true';
        this.contentNodes = Array.from(customItem.childNodes);

        const baseId = `lyco-acc-${Math.random().toString(36).substr(2, 9)}-${index}`;
        this.key = customItem.dataset.eventKey || customItem.id || String(index);
        const headerId = `${baseId}-header`;
        const collapseId = `${baseId}-collapse`;

        this.element = customItem;
        this.element.classList.add('accordion-item');
        if (disabled) this.element.classList.add('is-disabled');

        const header = document.createElement('h2');
        header.className = 'accordion-header';
        header.id = headerId;

        this.button = document.createElement('button');
        this.button.type = 'button';
        this.button.className = 'accordion-button';
        this.button.setAttribute('aria-expanded', String(initiallyOpen));
        this.button.setAttribute('aria-controls', collapseId);
        if (disabled) this.button.disabled = true;

        this.button.textContent = title;
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('class', 'accordion-chevron');
        svg.setAttribute('viewBox', '0 0 24 24');
        svg.setAttribute('fill', 'none');
        svg.setAttribute('stroke', 'currentColor');
        svg.setAttribute('stroke-width', '2');
        svg.setAttribute('stroke-linecap', 'round');
        svg.setAttribute('stroke-linejoin', 'round');
        svg.setAttribute('aria-hidden', 'true');
        const polyline = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
        polyline.setAttribute('points', '6 9 12 15 18 9');
        svg.appendChild(polyline);
        this.button.appendChild(svg);

        header.appendChild(this.button);
        this.element.appendChild(header);

        const collapse = document.createElement('div');
        collapse.className = 'accordion-collapse';
        collapse.id = collapseId;
        collapse.setAttribute('aria-labelledby', headerId);
        collapse.setAttribute('role', 'region');
        collapse.setAttribute('aria-hidden', String(!initiallyOpen || disabled));

        const collapseInner = document.createElement('div');
        collapseInner.className = 'accordion-collapse-inner';

        const body = document.createElement('div');
        body.className = 'accordion-body';

        this.contentNodes.forEach(node => body.appendChild(node));

        collapseInner.appendChild(body);
        collapse.appendChild(collapseInner);
        this.element.appendChild(collapse);
        this.panel = manageAccordionPanel(collapse, this.button);
        this.panel.setOpen(initiallyOpen);

        this._onClick = () => this.toggle();
        this.button.addEventListener('click', this._onClick);

        if (initiallyOpen && !disabled) {
            this.open = true;
            this.element.classList.add('is-open');
        }
    }

    public isOpen(): boolean {
        return this.open;
    }

    public close(): void {
        if (!this.open) return;
        this.open = false;
        this.element.classList.remove('is-open');
        this.button.setAttribute('aria-expanded', 'false');
        this.panel.setOpen(false);
    }

    public toggle(): void {
        if (this.button.disabled) return;

        this.open = !this.open;
        if (this.open) {
            this.element.classList.add('is-open');
        } else {
            this.element.classList.remove('is-open');
        }

        this.button.setAttribute('aria-expanded', String(this.open));

        this.panel.setOpen(this.open);

        this.parent.handleToggle(this);
    }

    public destroy(): void {
        this.panel.destroy();
        this.button.removeEventListener('click', this._onClick);
        this.customItem.replaceChildren(...this.contentNodes);
        this.restore();
    }
}


