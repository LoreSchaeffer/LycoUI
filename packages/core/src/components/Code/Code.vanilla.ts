import './Code.scss';
import {BaseController} from '../../vanilla/BaseController';
import {controllerRegistry} from '../../vanilla/controller-registry';
import {elementsInRoot} from '../../vanilla/scoped-dom';
import {customTransformers} from '../../utils/shiki.config';
import {highlightCode} from './highlighter';

const selector = '.code-block:not([data-lyco-react]), div.code:not(.code-inline):not([data-lyco-react])';

export function initLycoCodes(root: ParentNode = document): void {
    const codes = elementsInRoot(root, selector);
    for (const code of codes) {
        if (!controllerRegistry.get(code, 'code')) controllerRegistry.register(code, 'code', new LycoCodeController(code));
    }
}

class LycoCodeController extends BaseController {
    private readonly element: HTMLElement;
    private readonly doc: Document;
    private readonly body: HTMLElement;
    private readonly highlight: HTMLElement;
    private readonly select: HTMLSelectElement | null;
    private readonly textarea: HTMLTextAreaElement | null;
    private readonly authoredCode: string;
    private request?: {code: string; language: string; theme: string};
    private copyTimer?: number;
    private active = true;

    constructor(element: HTMLElement) {
        super();
        this.element = element;
        this.doc = element.ownerDocument;
        const view = this.doc.defaultView;
        const CodeEvent = view?.CustomEvent ?? CustomEvent;
        this.select = element.querySelector<HTMLSelectElement>('.code-lang-select');
        this.textarea = element.querySelector<HTMLTextAreaElement>('textarea.code-textarea');
        const pre = element.querySelector('pre');
        this.authoredCode = pre?.textContent ?? '';
        const authoredBody = element.querySelector<HTMLElement>(':scope > .code-body');
        this.body = authoredBody ?? this.doc.createElement('div');
        if (!authoredBody) {
            this.body.className = 'code-body';
            element.append(this.body);
        }
        const authoredHighlight = pre?.closest('.code-highlight') ?? pre;
        if (authoredHighlight) {
            this.keepOriginalPosition(authoredHighlight);
            authoredHighlight.remove();
        }
        if (this.textarea && this.textarea.parentElement !== this.body) {
            this.keepOriginalPosition(this.textarea);
            this.body.prepend(this.textarea);
        }
        this.highlight = this.doc.createElement('div');
        this.highlight.className = 'code-highlight';
        if (this.textarea) this.highlight.setAttribute('aria-hidden', 'true');
        this.body.append(this.highlight);

        const classes = (['code', 'code-block', ...(this.textarea ? ['is-editable'] : [])]).filter(name => !element.classList.contains(name));
        element.classList.add(...classes);
        const label = this.textarea?.getAttribute('aria-label');
        if (this.textarea && !this.textarea.labels?.length && !label && !this.textarea.hasAttribute('aria-labelledby')) {
            this.textarea.setAttribute('aria-label', 'Code editor');
            const editor = this.textarea;
            this.addCleanup(() => {
                if (label === null) editor.removeAttribute('aria-label');
                else if (label !== undefined) editor.setAttribute('aria-label', label);
            });
        }

        if (this.select) {
            this.listen(this.select, 'change', event => {
                const language = (event.currentTarget as HTMLSelectElement).value;
                element.dataset.language = language;
                this.render();
                element.dispatchEvent(new CodeEvent('lyco:code-language-change', {detail: {language}, bubbles: true}));
            });
        }
        if (this.textarea) {
            const textarea = this.textarea;
            this.listen(textarea, 'scroll', () => this.syncScroll());
            this.listen(textarea, 'input', () => {
                this.render();
                element.dispatchEvent(new CodeEvent('lyco:code-change', {detail: {code: this.code}, bubbles: true}));
            });
            const timers = new Set<number>();
            this.listen(textarea.getRootNode(), 'reset', event => {
                if (event.target !== textarea.form) return;
                if (!view) {
                    queueMicrotask(() => {
                        if (this.active && !event.defaultPrevented) this.render();
                    });
                    return;
                }
                const timer = view.setTimeout(() => {
                    timers.delete(timer);
                    if (!event.defaultPrevented && event.target === textarea.form) this.render();
                }, 0);
                timers.add(timer);
            }, true);
            this.addCleanup(() => timers.forEach(timer => view?.clearTimeout(timer)));
        }
        const copy = element.querySelector<HTMLButtonElement>('[data-lyco-code-copy], .code-action[aria-label="Copy code"], .code-action[aria-label="Copy"]');
        const download = element.querySelector<HTMLButtonElement>('[data-lyco-code-download], .code-action[aria-label="Download code"], .code-action[aria-label="Download"]');
        if (copy) this.listen(copy, 'click', () => { void this.copy(copy); });
        if (download) this.listen(download, 'click', () => this.download());

        const Observer = this.doc.defaultView?.MutationObserver;
        const observer = Observer && new Observer(() => this.render());
        observer?.observe(element, {attributes: true, attributeFilter: ['data-language', 'data-theme']});
        const originalHighlightState = this.body.classList.contains('is-highlighted');
        const originalCopyState = copy?.classList.contains('is-copied') ?? false;
        this.addCleanup(() => {
            this.active = false;
            this.request = undefined;
            observer?.disconnect();
            view?.clearTimeout(this.copyTimer);
            copy?.classList.toggle('is-copied', originalCopyState);
            this.highlight.remove();
            this.body.classList.toggle('is-highlighted', originalHighlightState);
            if (!authoredBody) this.body.remove();
            element.classList.remove(...classes);
        });
        this.render();
    }

    private keepOriginalPosition(node: Element): void {
        const mark = this.doc.createComment('');
        node.before(mark);
        this.addCleanup(() => mark.replaceWith(node));
    }

    private get code(): string {
        return this.textarea?.value ?? this.authoredCode;
    }

    private get language(): string {
        return this.element.dataset.language || this.select?.value || 'javascript';
    }

    private render(): void {
        const request = {code: this.code, language: this.language, theme: this.element.dataset.theme || 'lyco-dark'};
        if (this.request && this.request.code === request.code &&
            this.request.language === request.language && this.request.theme === request.theme) return;
        this.request = request;
        if (this.select && this.select.value !== request.language && Array.from(this.select.options).some(option => option.value === request.language)) {
            this.select.value = request.language;
        }
        const pre = this.doc.createElement('pre');
        const code = this.doc.createElement('code');
        code.textContent = request.code;
        pre.append(code);
        this.highlight.replaceChildren(pre);
        this.body.classList.remove('is-highlighted');
        this.syncScroll();
        void highlightCode({
            ...request, languages: this.select ? Array.from(this.select.options, option => option.value) : [],
            transformers: customTransformers,
        }).then(html => {
            if (!html || this.request !== request) return;
            this.highlight.innerHTML = html;
            this.body.classList.add('is-highlighted');
            this.syncScroll();
        });
    }

    private syncScroll(): void {
        const pre = this.highlight.querySelector('pre');
        if (!pre || !this.textarea) return;
        pre.scrollTop = this.textarea.scrollTop;
        pre.scrollLeft = this.textarea.scrollLeft;
    }

    private async copy(button: HTMLButtonElement): Promise<void> {
        try {
            const view = this.doc.defaultView;
            const clipboard = view?.navigator.clipboard;
            if (!clipboard) return;
            await clipboard.writeText(this.code);
            if (!this.active) return;
            button.classList.add('is-copied');
            view?.clearTimeout(this.copyTimer);
            this.copyTimer = view?.setTimeout(() => button.classList.remove('is-copied'), 2000);
        } catch (error) {
            console.error('Failed to copy code', error);
        }
    }

    private download(): void {
        const view = this.doc.defaultView;
        const BlobType = view?.Blob ?? Blob;
        const browserURL = view?.URL ?? URL;
        const blob = new BlobType([this.code], {type: 'text/plain'});
        const url = browserURL.createObjectURL(blob);
        const anchor = this.doc.createElement('a');
        anchor.href = url;
        anchor.download = (this.element.dataset.fileName || 'snippet') + '.' + this.language;
        this.doc.body.append(anchor);
        anchor.click();
        anchor.remove();
        browserURL.revokeObjectURL(url);
    }
}
