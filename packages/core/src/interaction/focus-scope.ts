export const FOCUSABLE_SELECTOR = 'a[href], area[href], button, input, select, textarea, summary, iframe, audio[controls], video[controls], [contenteditable], [tabindex]';

export function isVisibleFocusTarget(item: HTMLElement): boolean {
  if (item.matches(':disabled, input[type="hidden"]') || item.closest('[hidden], [inert], [aria-hidden="true"]')) return false;
  const view = item.ownerDocument.defaultView;
  if (!view) return true;
  if (['hidden', 'collapse'].includes(view.getComputedStyle(item).visibility)) return false;
  for (let ancestor: HTMLElement | null = item; ancestor; ancestor = ancestor.parentElement) {
    if (view.getComputedStyle(ancestor).display === 'none') return false;
  }
  return true;
}

export function getFocusableElements(root: HTMLElement): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)]
    .filter(item => item.tabIndex >= 0 && isVisibleFocusTarget(item))
    .sort((a, b) => (a.tabIndex || Infinity) - (b.tabIndex || Infinity));
}

export function trapFocus(event: KeyboardEvent, root: HTMLElement): void {
  if (event.key !== 'Tab' || event.defaultPrevented) return;
  const items = getFocusableElements(root);
  const current = root.ownerDocument.activeElement;
  const index = items.indexOf(current as HTMLElement);
  if (index === -1 || (event.shiftKey ? index === 0 : index === items.length - 1)) {
    event.preventDefault();
    const next = event.shiftKey ? items[items.length - 1] : items[0];
    (next ?? root).focus();
  }
}
