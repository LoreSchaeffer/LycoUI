import {getContrastColor} from '../../utils/theme';
import {BaseController} from '../../vanilla/BaseController';
import {controllerRegistry} from '../../vanilla/controller-registry';
import {elementsInRoot, preserveDomAttributes} from '../../vanilla/scoped-dom';
import {clampPage, pageWindow} from './pagination-model';

export function initLycoPagination(root: ParentNode = document) {
    elementsInRoot(root, '.pagination-custom').forEach(element => {
        if (controllerRegistry.get(element, 'pagination')) return;
        const controller = new LycoPaginationController(element);
        controllerRegistry.register(element, 'pagination', controller);
        element.dataset.lycoInitialized = 'true';
    });
}

export class LycoPaginationController extends BaseController {
    private readonly container: HTMLElement;
    private currentPage: number;
    private readonly totalPages: number;
    private readonly siblingCount: number;
    private readonly variant: 'standard' | 'compact';
    private readonly disabled: boolean;
    private editing = false;
    private controls?: BaseController;
    constructor(container: HTMLElement) {
        super();
        this.container = container;
        this.variant = container.dataset.variant === 'compact' ? 'compact' : 'standard';
        this.totalPages = Math.max(1, Number.parseInt(container.dataset.totalPages || '1', 10));
        this.currentPage = clampPage(Number.parseInt(container.dataset.currentPage || '1', 10), this.totalPages);
        this.siblingCount = Math.max(0, Number.parseInt(container.dataset.siblingCount || '1', 10));
        this.disabled = container.hasAttribute('disabled') || container.getAttribute('aria-disabled') === 'true' || container.classList.contains('is-disabled');
        const originalChildren = [...container.childNodes];
        this.addCleanup(() => this.controls?.destroy());
        this.addCleanup(preserveDomAttributes(container, ['class', 'style', 'aria-label', 'data-current-page']));
        this.addCleanup(() => container.replaceChildren(...originalChildren));
        this.render();
    }
    private button(label: string, content: string, page?: number, current = false): HTMLButtonElement {
        const button = this.container.ownerDocument.createElement('button');
        button.type = 'button';
        button.className = label.startsWith('Page') ? 'pagination-link' : `pagination-btn pagination-btn-${label === 'Next page' ? 'next' : 'prev'}`;
        const blocked = this.disabled || page === undefined || page < 1 || page > this.totalPages;
        if (blocked) { button.disabled = true; button.classList.add('is-disabled'); }
        if (current) { button.classList.add('is-active'); button.setAttribute('aria-current', 'page'); }
        button.setAttribute('aria-label', label); button.textContent = content;
        if (!blocked && page !== undefined) this.controls?.listen(button, 'click', () => this.change(page));
        return button;
    }
    private change(page: number) {
        const next = clampPage(page, this.totalPages);
        if (this.disabled) return;
        if (next === this.currentPage) {
            if (this.container.querySelector('.pagination-current-page-input') && !this.editing) this.render();
            return;
        }
        this.currentPage = next; this.container.dataset.currentPage = String(next);
        this.render();
        const PageChange = this.container.ownerDocument.defaultView?.CustomEvent ?? CustomEvent;
        this.container.dispatchEvent(new PageChange('pageChange', {detail: {page: next}, bubbles: true}));
    }
    private renderStandard() {
        const document = this.container.ownerDocument;
        const list = document.createElement('ul'); list.className = 'pagination-list';
        const append = (child: HTMLElement) => { const item = document.createElement('li'); item.className = 'pagination-item'; item.append(child); list.append(item); };
        append(this.button('Previous page', '‹', this.currentPage - 1));
        pageWindow(this.totalPages, this.currentPage, this.siblingCount).forEach(token => {
            if (typeof token === 'string') { const span = document.createElement('span'); span.className = 'pagination-link pagination-ellipsis'; span.setAttribute('aria-hidden', 'true'); span.textContent = '...'; append(span); }
            else append(this.button(`Page ${token}`, String(token), token, token === this.currentPage));
        });
        append(this.button('Next page', '›', this.currentPage + 1)); this.container.append(list);
    }
    private renderCompact() {
        const document = this.container.ownerDocument;
        this.container.append(this.button('Previous page', '‹', this.currentPage - 1));
        const info = document.createElement('div'); info.className = 'pagination-compact-info';
        let input: HTMLInputElement | undefined;
        if (this.editing) {
            const editor = document.createElement('input');
            editor.type = 'number'; editor.className = 'pagination-current-page-input'; editor.value = String(this.currentPage); editor.min = '1'; editor.max = String(this.totalPages); editor.setAttribute('aria-label', 'Current page');
            this.controls?.listen(editor, 'blur', () => { this.editing = false; this.change(Number.parseInt(editor.value, 10)); });
            this.controls?.listen(editor, 'keydown', event => {
                const key = (event as KeyboardEvent).key;
                if (key === 'Enter') { event.preventDefault(); editor.blur(); }
                if (key === 'Escape') { this.editing = false; this.render(); }
            });
            info.append(editor);
            input = editor;
        } else {
            const page = document.createElement('button');
            page.type = 'button';
            page.className = 'pagination-current-page';
            page.disabled = this.disabled;
            page.textContent = String(this.currentPage);
            page.setAttribute('aria-label', `Page ${this.currentPage} of ${this.totalPages}. Click to jump to page.`);
            this.controls?.listen(page, 'click', () => { this.editing = true; this.render(); });
            info.append(page);
        }
        const separator = document.createElement('span'); separator.className = 'pagination-separator'; separator.textContent = '/'; separator.setAttribute('aria-hidden', 'true'); const total = document.createElement('span'); total.className = 'pagination-total-pages'; total.textContent = String(this.totalPages); info.append(separator, total); this.container.append(info, this.button('Next page', '›', this.currentPage + 1));
        input?.focus();
    }
    private render() {
        this.controls?.destroy();
        this.controls = new BaseController();
        this.container.replaceChildren(); this.container.classList.add('pagination'); this.container.setAttribute('aria-label', 'Pagination'); this.container.style.setProperty('--pagination-color-base', `var(--${this.container.dataset.colorVariant || 'primary'}-500)`); this.container.style.setProperty('--pagination-color-contrast', getContrastColor(this.container.dataset.colorVariant || 'primary'));
        if (this.variant === 'compact') { this.container.classList.add('pagination-compact'); this.renderCompact(); } else this.renderStandard();
    }
    public override destroy() { super.destroy(); delete this.container.dataset.lycoInitialized; }
}


