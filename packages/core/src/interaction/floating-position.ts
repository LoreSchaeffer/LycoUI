export interface Rect { top: number; left: number; width: number; height: number; }
export type FloatingPlacement = 'top' | 'bottom' | 'left' | 'right' | 'inline-start' | 'inline-end';
export interface FloatingPositionOptions {
  anchor: Rect;
  surface: Rect;
  viewport: Rect;
  placement: FloatingPlacement;
  gap: number;
  gutter: number;
  direction: 'ltr' | 'rtl';
  align?: 'center' | 'start';
}

export function computeFloatingPosition({anchor, surface, viewport, placement, gap, gutter, direction, align = 'center'}: FloatingPositionOptions) {
  const topEdge = viewport.top + gutter;
  const bottomEdge = viewport.top + viewport.height - gutter;
  const leftEdge = viewport.left + gutter;
  const rightEdge = viewport.left + viewport.width - gutter;
  const anchorBottom = anchor.top + anchor.height;
  const anchorRight = anchor.left + anchor.width;
  const verticalSpace = Math.max(0, bottomEdge - topEdge);
  const horizontalSpace = Math.max(0, rightEdge - leftEdge);
  const space = {
    top: Math.max(0, Math.min(anchor.top - gap, bottomEdge) - topEdge),
    bottom: Math.max(0, bottomEdge - Math.max(anchorBottom + gap, topEdge)),
    left: Math.max(0, Math.min(anchor.left - gap, rightEdge) - leftEdge),
    right: Math.max(0, rightEdge - Math.max(anchorRight + gap, leftEdge)),
  };
  const preferred = placement === 'inline-start' ? (direction === 'rtl' ? 'right' : 'left')
    : placement === 'inline-end' ? (direction === 'rtl' ? 'left' : 'right') : placement;
  const opposing = {top: 'bottom', bottom: 'top', left: 'right', right: 'left'} as const;
  const other = opposing[preferred];
  const vertical = preferred === 'top' || preferred === 'bottom';
  const size = vertical ? surface.height : surface.width;
  const resolved = space[preferred] < size && space[other] > space[preferred] ? other : preferred;
  const maxWidth = vertical ? horizontalSpace : (space[resolved] || horizontalSpace);
  const maxHeight = vertical ? (space[resolved] || verticalSpace) : verticalSpace;
  const width = Math.min(surface.width, maxWidth);
  const height = Math.min(surface.height, maxHeight);
  const alignedLeft = align === 'center' ? anchor.left + (anchor.width - width) / 2
    : direction === 'rtl' ? anchorRight - width : anchor.left;
  const alignedTop = align === 'center' ? anchor.top + (anchor.height - height) / 2 : anchor.top;
  const top = resolved === 'top' ? anchor.top - gap - height : resolved === 'bottom' ? anchorBottom + gap : alignedTop;
  const left = resolved === 'left' ? anchor.left - gap - width : resolved === 'right' ? anchorRight + gap : alignedLeft;
  return {
    top: Math.max(topEdge, Math.min(top, bottomEdge - height)),
    left: Math.max(leftEdge, Math.min(left, rightEdge - width)),
    placement: resolved,
    maxWidth,
    maxHeight,
  };
}

export function floatingViewport(owner: Document): Rect {
  const view = owner.defaultView;
  const visual = view?.visualViewport;
  return {
    top: visual?.offsetTop ?? 0,
    left: visual?.offsetLeft ?? 0,
    width: visual?.width ?? (owner.documentElement.clientWidth || view?.innerWidth || 0),
    height: visual?.height ?? (owner.documentElement.clientHeight || view?.innerHeight || 0),
  };
}

export function floatingPortalHost(anchor: Element): HTMLElement {
  return anchor.closest('dialog[open], [aria-modal="true"][open]') ?? anchor.ownerDocument.body;
}

interface FloatingSurfaceOptions {
  placement: FloatingPlacement;
  gap: number | ((anchor: Rect) => number);
  gutter?: number;
  align?: 'center' | 'start';
  matchAnchorWidth?: boolean;
  maxHeight?: number;
  directionFrom?: Element | null;
  onPosition?(placement: 'top' | 'bottom' | 'left' | 'right'): void;
}

export function watchFloatingPosition(surface: HTMLElement, anchor: Element | Rect, {
  placement, gap, gutter = 8, align, matchAnchorWidth, maxHeight, directionFrom, onPosition,
}: FloatingSurfaceOptions): () => void {
  const owner = surface.ownerDocument;
  const view = owner.defaultView;
  const visual = view?.visualViewport;
  const anchorElement = 'getBoundingClientRect' in anchor ? anchor : undefined;
  const update = () => {
    const viewport = floatingViewport(owner);
    const rect = 'getBoundingClientRect' in anchor ? anchor.getBoundingClientRect() : anchor;
    const direction = view?.getComputedStyle(directionFrom ?? anchorElement ?? surface).direction === 'rtl' ? 'rtl' : 'ltr';
    const availableWidth = Math.max(0, viewport.width - gutter * 2);
    surface.style.direction = direction;
    surface.style.maxWidth = `${availableWidth}px`;
    surface.style.setProperty('--lyco-menu-max-width', `${availableWidth}px`);
    if (matchAnchorWidth) surface.style.width = `${Math.min(rect.width, availableWidth)}px`;
    const box = surface.getBoundingClientRect();
    const size = {
      ...box,
      width: Math.max(box.width, surface.scrollWidth + surface.offsetWidth - surface.clientWidth),
      height: Math.min(maxHeight ?? Infinity, Math.max(box.height, surface.scrollHeight + surface.offsetHeight - surface.clientHeight)),
    };
    const position = computeFloatingPosition({anchor: rect, surface: size, viewport, placement,
      gap: typeof gap === 'number' ? gap : gap(rect), gutter, direction, align});
    Object.assign(surface.style, {position: 'fixed', top: `${position.top}px`, left: `${position.left}px`,
      maxHeight: `${Math.min(maxHeight ?? Infinity, position.maxHeight)}px`, maxWidth: `${position.maxWidth}px`, overflow: 'auto'});
    onPosition?.(position.placement);
  };
  update();
  const Observer = view?.ResizeObserver;
  const observer = Observer && new Observer(update);
  if (anchorElement) observer?.observe(anchorElement);
  const MutationWatcher = view?.MutationObserver;
  const mutationWatcher = MutationWatcher && new MutationWatcher(update);
  mutationWatcher?.observe(surface, {childList: true, subtree: true, characterData: true});
  view?.addEventListener('scroll', update, true);
  view?.addEventListener('resize', update);
  visual?.addEventListener('scroll', update);
  visual?.addEventListener('resize', update);
  return () => {
    observer?.disconnect();
    mutationWatcher?.disconnect();
    view?.removeEventListener('scroll', update, true);
    view?.removeEventListener('resize', update);
    visual?.removeEventListener('scroll', update);
    visual?.removeEventListener('resize', update);
  };
}
