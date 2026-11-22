export interface Rect { top: number; left: number; width: number; height: number; }
export interface FloatingPositionOptions { anchor: Rect; surface: Rect; viewport: Rect; placement: string; gap: number; gutter: number; direction: 'ltr' | 'rtl'; align?: 'center' | 'start'; }

export function computeFloatingPosition({anchor, surface, viewport, placement, gap, gutter, direction, align = 'center'}: FloatingPositionOptions): { top: number; left: number; placement: string; maxWidth: number; maxHeight: number } {
  const topEdge = viewport.top + gutter;
  const bottomEdge = viewport.top + viewport.height - gutter;
  const leftEdge = viewport.left + gutter;
  const rightEdge = viewport.left + viewport.width - gutter;
  const anchorBottom = anchor.top + anchor.height;
  const above = Math.max(0, Math.min(anchor.top - gap, bottomEdge) - topEdge);
  const below = Math.max(0, bottomEdge - Math.max(anchorBottom + gap, topEdge));
  const preferred = placement === 'top' ? above : below;
  const other = placement === 'top' ? below : above;
  const resolved = preferred < surface.height && other > preferred
    ? (placement === 'top' ? 'bottom' : 'top')
    : placement;

  const maxWidth = Math.max(0, rightEdge - leftEdge);
  const maxHeight = (resolved === 'top' ? above : below) || Math.max(0, bottomEdge - topEdge);
  const width = Math.min(surface.width, maxWidth);
  const height = Math.min(surface.height, maxHeight);
  const alignedLeft = align === 'center' ? anchor.left + (anchor.width - width) / 2
    : direction === 'rtl' ? anchor.left + anchor.width - width : anchor.left;
  const alignedTop = resolved === 'top' ? anchor.top - gap - height : anchorBottom + gap;
  const left = Math.max(leftEdge, Math.min(alignedLeft, rightEdge - width));
  const top = Math.max(topEdge, Math.min(alignedTop, bottomEdge - height));
  return {top, left, placement: resolved, maxWidth, maxHeight};
}
