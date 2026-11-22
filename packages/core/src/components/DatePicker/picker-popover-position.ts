import {computeFloatingPosition} from '../../interaction/floating-position';

const pickerMinWidth = 280;

export function getPickerPopoverStyles(anchor: HTMLElement, surface: HTMLElement, minWidth = pickerMinWidth) {
    const doc = anchor.ownerDocument;
    const view = doc.defaultView;
    const visual = view?.visualViewport;
    const popover = surface.getBoundingClientRect();
    const {top, left, maxHeight, maxWidth} = computeFloatingPosition({
        anchor: anchor.getBoundingClientRect(),
        surface: {
            top: popover.top,
            left: popover.left,
            width: Math.max(minWidth, popover.width, surface.scrollWidth + surface.offsetWidth - surface.clientWidth),
            height: surface.scrollHeight + surface.offsetHeight - surface.clientHeight,
        },
        viewport: {
            top: visual?.offsetTop ?? 0,
            left: visual?.offsetLeft ?? 0,
            width: visual?.width ?? (doc.documentElement.clientWidth || view?.innerWidth || 0),
            height: visual?.height ?? (doc.documentElement.clientHeight || view?.innerHeight || 0),
        },
        direction: view?.getComputedStyle(anchor).direction === 'rtl' ? 'rtl' : 'ltr',
        placement: 'bottom',
        align: 'start',
        gap: 8,
        gutter: 8,
    });

    return {
        position: 'fixed' as const,
        top: `${top}px`,
        left: `${left}px`,
        maxHeight: `${maxHeight}px`,
        minWidth: `${Math.min(minWidth, maxWidth)}px`,
        maxWidth: `${maxWidth}px`,
    };
}

export function observePickerPopoverPosition(doc: Document, update: () => void): () => void {
    const view = doc.defaultView;
    const visual = view?.visualViewport;
    view?.addEventListener('scroll', update, true);
    view?.addEventListener('resize', update);
    visual?.addEventListener('scroll', update);
    visual?.addEventListener('resize', update);
    return () => {
        view?.removeEventListener('scroll', update, true);
        view?.removeEventListener('resize', update);
        visual?.removeEventListener('scroll', update);
        visual?.removeEventListener('resize', update);
    };
}
