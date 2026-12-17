export const tabSelector = '[data-lyco-tab-value][role="tab"]';
export const tabListSelector = '.tabs-list, [role="tablist"]';

export function isDisabledTab(tab: HTMLElement) {
    return tab.matches(':disabled, .is-disabled, [aria-disabled="true"]');
}

export function tabListItems(list: HTMLElement): HTMLElement[] {
    return [...list.querySelectorAll<HTMLElement>(tabSelector)]
        .filter(tab => tab.closest(tabListSelector) === list && !isDisabledTab(tab));
}

export function handleTabListKey(event: Pick<KeyboardEvent, 'key' | 'target' | 'preventDefault' | 'defaultPrevented'>, list: HTMLElement) {
    const items = tabListItems(list);
    const index = items.indexOf(event.target as HTMLElement);
    if (event.defaultPrevented || index < 0) return;
    const vertical = list.getAttribute('aria-orientation') === 'vertical';
    const rtl = list.ownerDocument.defaultView?.getComputedStyle(list).direction === 'rtl';
    const nextKey = vertical ? 'ArrowDown' : rtl ? 'ArrowLeft' : 'ArrowRight';
    const previousKey = vertical ? 'ArrowUp' : rtl ? 'ArrowRight' : 'ArrowLeft';
    const next = event.key === nextKey ? items[(index + 1) % items.length]
        : event.key === previousKey ? items[(index - 1 + items.length) % items.length]
            : event.key === 'Home' ? items[0] : event.key === 'End' ? items.at(-1) : undefined;
    if (!next) return;
    event.preventDefault();
    next.focus();
    next.click();
}
