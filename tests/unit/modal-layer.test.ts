import { describe, expect, it } from 'vitest';
import { openModalLayer } from '../../packages/core/src/interaction/modal-layer';

describe('modal layer', () => {
  it('reference-counts scroll locking and disposes idempotently', () => {
    const first = document.createElement('dialog');
    const second = document.createElement('dialog');
    document.body.append(first, second);
    document.documentElement.style.overflow = 'auto';
    const closeFirst = openModalLayer({root: first});
    const closeSecond = openModalLayer({root: second});
    closeFirst();
    expect(document.body.style.overflow).toBe('hidden');
    expect(document.documentElement.style.overflow).toBe('hidden');
    closeSecond();
    closeSecond();
    expect(document.body.style.overflow).toBe('');
    expect(document.documentElement.style.overflow).toBe('auto');
  });

  it('focuses the requested target and restores focus after close', async () => {
    const trigger = document.createElement('button');
    const dialog = document.createElement('dialog');
    const primary = document.createElement('button');
    dialog.append(primary);
    document.body.append(trigger, dialog);
    trigger.focus();

    const close = openModalLayer({root: dialog, initialFocus: primary, returnFocus: trigger});
    await Promise.resolve();
    expect(document.activeElement).toBe(primary);
    close();
    expect(document.activeElement).toBe(trigger);
  });

  it('bounds focus and releases the page when native showModal is unavailable', async () => {
    const host = document.createElement('section');
    host.innerHTML = '<button id="opener">Open</button><button id="outside">Outside</button><dialog><div hidden><button>Hidden</button></div><input type="hidden"><button id="first">First</button><button id="last">Last</button></dialog>';
    document.body.append(host);
    const dialog = host.querySelector('dialog')!;
    Object.defineProperty(dialog, 'showModal', {value: undefined});
    const opener = host.querySelector<HTMLButtonElement>('#opener')!;
    const outside = host.querySelector<HTMLButtonElement>('#outside')!;
    const first = host.querySelector<HTMLButtonElement>('#first')!;
    const last = host.querySelector<HTMLButtonElement>('#last')!;
    const close = openModalLayer({root: dialog, returnFocus: opener});
    try {
      await Promise.resolve();
      expect(document.activeElement).toBe(first);
      outside.focus();
      expect(document.activeElement).toBe(first);
      last.focus();
      last.dispatchEvent(new KeyboardEvent('keydown', {key: 'Tab', bubbles: true, cancelable: true}));
      expect(document.activeElement).toBe(first);
      close();
      expect(document.activeElement).toBe(opener);
      outside.focus();
      expect(document.activeElement).toBe(outside);
    } finally {
      close();
      host.remove();
    }
  });
});
