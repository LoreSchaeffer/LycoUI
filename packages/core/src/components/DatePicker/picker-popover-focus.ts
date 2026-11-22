export function focusPickerContents(popover: HTMLElement): void {
    const first = popover.querySelector<HTMLElement>('[role="grid"][tabindex="0"], [role="gridcell"][tabindex="0"], [role="listbox"]');
    const field = popover.querySelector<HTMLElement>('button:not(:disabled), input:not(:disabled):not([type="hidden"])');
    (first ?? field ?? popover).focus({preventScroll: true});
}

export function isPickerTabBoundary(popover: HTMLElement, backward: boolean): boolean {
    const tabbable = [...popover.querySelectorAll<HTMLElement>('button, input, [tabindex]')]
        .filter(element => element.tabIndex >= 0 && !element.matches(':disabled'));
    const boundary = backward ? tabbable[0] : tabbable[tabbable.length - 1];
    return !boundary || popover.ownerDocument.activeElement === boundary;
}

export function isPickerFocusShortcut(event: {key: string; altKey: boolean; shiftKey: boolean}, open: boolean): boolean {
    return (event.altKey && event.key === 'ArrowDown') || (open && event.key === 'Tab' && !event.shiftKey);
}

export function centerPickerTimeSelections(popover: HTMLElement): void {
    for (const column of popover.querySelectorAll<HTMLElement>('[role="listbox"]')) {
        const active = column.querySelector<HTMLElement>('[aria-selected="true"]');
        if (!active || column.clientHeight === 0) continue;
        const distance = active.getBoundingClientRect().top - column.getBoundingClientRect().top;
        column.scrollTop += distance - (column.clientHeight - active.offsetHeight) / 2;
    }
}
