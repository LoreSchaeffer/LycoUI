import {getContrastColor} from '../../utils/theme';
import {BaseController} from '../../vanilla/BaseController';
import {controllerRegistry} from '../../vanilla/controller-registry';
import {elementsInRoot, preserveDomAttributes} from '../../vanilla/scoped-dom';
import {clampPage, normalizePageEdit, pageWindow} from './pagination-model';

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
    private controls?: BaseController;
    private editor?: BaseController;
    private compact?: {previous: HTMLButtonElement; next: HTMLButtonElement; button: HTMLButtonElement};
    constructor(container: HTMLElement) {
        super();
        this.container = container;
        this.variant = container.dataset.variant === 'compact' ? 'compact' : 'standard';
        this.totalPages = Math.max(1, Number.parseInt(container.dataset.totalPages || '1', 10) || 1);
        this.currentPage = clampPage(Number.parseInt(container.dataset.currentPage || '1', 10), this.totalPages);
        this.siblingCount = Math.max(0, Number.parseInt(container.dataset.siblingCount || '1', 10) || 0);
        this.disabled = container.hasAttribute('disabled') || container.getAttribute('aria-disabled') === 'true' || container.classList.contains('is-disabled');
        const originalChildren = [...container.childNodes];
        this.addCleanup(() => this.controls?.destroy());
        this.addCleanup(() => this.editor?.destroy());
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
        if (page !== undefined) this.controls?.listen(button, 'click', () => this.change(page));
        return button;
    }
    private change(page: number) {
        const next = clampPage(page, this.totalPages);
        if (this.disabled || next === this.currentPage) return;
        this.currentPage = next;
        this.container.dataset.currentPage = String(next);
        if (this.compact) this.updateCompact();
        else this.render();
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
        const previous = this.button('Previous page', '‹');
        const next = this.button('Next page', '›');
        this.controls?.listen(previous, 'click', () => this.change(this.currentPage - 1));
        this.controls?.listen(next, 'click', () => this.change(this.currentPage + 1));

        const info = document.createElement('div');
        info.className = 'pagination-compact-info';
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'pagination-current-page';
        button.disabled = this.disabled;
        button.classList.toggle('is-disabled', this.disabled);
        this.controls?.listen(button, 'click', () => this.startEdit(button));

        const separator = document.createElement('span');
        separator.className = 'pagination-separator';
        separator.textContent = '/';
        separator.setAttribute('aria-hidden', 'true');
        const total = document.createElement('span');
        total.className = 'pagination-total-pages';
        total.textContent = String(this.totalPages);
        info.append(button, separator, total);
        this.container.append(previous, info, next);
        this.compact = {previous, next, button};
        this.updateCompact();
    }

    private updateCompact(): void {
        if (!this.compact) return;
        const {previous, next, button} = this.compact;
        previous.disabled = this.disabled || this.currentPage <= 1;
        next.disabled = this.disabled || this.currentPage >= this.totalPages;
        previous.classList.toggle('is-disabled', previous.disabled);
        next.classList.toggle('is-disabled', next.disabled);
        button.textContent = String(this.currentPage);
        button.setAttribute('aria-label', `Page ${this.currentPage} of ${this.totalPages}. Click to jump to page.`);
    }

    private startEdit(button: HTMLButtonElement): void {
        if (this.disabled || this.editor) return;
        const input = this.container.ownerDocument.createElement('input');
        input.type = 'number';
        input.className = 'pagination-current-page-input';
        input.value = String(this.currentPage);
        input.min = '1';
        input.max = String(this.totalPages);
        input.setAttribute('aria-label', 'Current page');

        const editor = new BaseController();
        this.editor = editor;
        const finish = (commit: boolean, restoreFocus: boolean) => {
            editor.destroy();
            this.editor = undefined;
            input.replaceWith(button);
            const page = commit ? normalizePageEdit(input.value, this.totalPages) : null;
            if (page !== null) this.change(page);
            if (restoreFocus) button.focus({preventScroll: true});
        };
        editor.listen(input, 'blur', () => finish(true, false));
        editor.listen(input, 'keydown', event => {
            const {key} = event as KeyboardEvent;
            if (key !== 'Enter' && key !== 'Escape') return;
            event.preventDefault();
            finish(key === 'Enter', true);
        });
        button.replaceWith(input);
        input.focus({preventScroll: true});
    }
    private render() {
        this.controls?.destroy();
        this.controls = new BaseController();
        this.container.replaceChildren(); this.container.classList.add('pagination'); this.container.setAttribute('aria-label', 'Pagination'); this.container.style.setProperty('--pagination-color-base', `var(--${this.container.dataset.colorVariant || 'primary'}-500)`); this.container.style.setProperty('--pagination-color-contrast', getContrastColor(this.container.dataset.colorVariant || 'primary'));
        if (this.variant === 'compact') { this.container.classList.add('pagination-compact'); this.renderCompact(); } else this.renderStandard();
    }
    public override destroy() { super.destroy(); delete this.container.dataset.lycoInitialized; }
}


