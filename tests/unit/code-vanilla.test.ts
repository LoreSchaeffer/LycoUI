import {afterEach, beforeEach, expect, it, vi} from 'vitest';
import {initLycoCodes} from '../../packages/core/src/components/Code/Code.vanilla';
import {highlightCode} from '../../packages/core/src/components/Code/highlighter';
import {controllerRegistry} from '../../packages/core/src/vanilla/controller-registry';

vi.mock('../../packages/core/src/components/Code/highlighter', () => ({highlightCode: vi.fn()}));

let host: HTMLDivElement;

beforeEach(() => {
    host = document.createElement('div');
    document.body.append(host);
    vi.mocked(highlightCode).mockReset();
});

afterEach(() => {
    controllerRegistry.destroy(host);
    host.remove();
});

it('initializes the documented editable root and keeps the latest request and plain-text fallback', async () => {
    const finish: Array<(html: string | null) => void> = [];
    vi.mocked(highlightCode).mockImplementation(() => new Promise(resolve => finish.push(resolve)));
    host.innerHTML = '<div class="code-block" data-language="javascript" data-theme="github-dark"><select class="code-lang-select"><option value="javascript">JS</option><option value="css">CSS</option></select><textarea class="code-textarea" name="source">let a = 1</textarea></div>';
    const root = host.firstElementChild!;
    const editor = host.querySelector('textarea')!;
    const language = host.querySelector('select')!;
    const codeChanged = vi.fn();
    root.addEventListener('lyco:code-change', codeChanged);

    initLycoCodes(host);
    initLycoCodes(host);
    expect(root.querySelector('.code-body textarea')).toBe(editor);
    expect(root.querySelector('.code-highlight pre')?.textContent).toBe('let a = 1');
    expect(highlightCode).toHaveBeenCalledWith(expect.objectContaining({theme: 'github-dark', language: 'javascript'}));
    editor.value = '.card {}';
    editor.dispatchEvent(new Event('input', {bubbles: true}));
    language.value = 'css';
    language.dispatchEvent(new Event('change', {bubbles: true}));
    expect(codeChanged).toHaveBeenCalledTimes(1);
    expect(root.querySelector('.code-highlight pre')?.textContent).toBe('.card {}');
    expect(highlightCode).toHaveBeenLastCalledWith(expect.objectContaining({code: '.card {}', language: 'css'}));
    finish[2]('<pre class="shiki"><code><span>.card {}</span></code></pre>');
    await Promise.resolve();
    finish[1](null);
    finish[0]('<pre class="shiki">obsolete</pre>');
    await Promise.resolve();
    expect(root.querySelector('.code-highlight .shiki')?.textContent).toBe('.card {}');
    controllerRegistry.destroy(host);
    expect(root.querySelector('.code-highlight')).toBeNull();
    expect(editor.parentElement).toBe(root);
    expect(editor.value).toBe('.card {}');
});

it('refreshes highlighted text after the associated form resets', async () => {
    vi.mocked(highlightCode).mockResolvedValue(null);
    host.innerHTML = '<form id="editor-owner"></form><div class="code-block"><textarea form="editor-owner" class="code-textarea">original</textarea></div>';
    initLycoCodes(host);
    const editor = host.querySelector('textarea')!;
    editor.value = 'edited';
    editor.dispatchEvent(new Event('input', {bubbles: true}));
    editor.form!.reset();
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(host.querySelector('.code-highlight pre')?.textContent).toBe('original');
    expect(highlightCode).toHaveBeenLastCalledWith(expect.objectContaining({code: 'original'}));
});
