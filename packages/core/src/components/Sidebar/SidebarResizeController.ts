import {preserveAttributes} from './sidebar-dom';

export interface SidebarResizeOptions {
  initialWidth?: number;
  minWidth?: number;
  maxWidth?: number;
  onChange: (width: number) => void;
}

/** Owns one Sidebar resize interaction, including pointer-cancel cleanup. */
export class SidebarResizeController {
  private width: number;
  private readonly minWidth: number;
  private readonly maxWidth: number;
  private startX = 0;
  private startWidth = 0;
  private active = false;
  private readonly options: SidebarResizeOptions;

  public constructor(options: SidebarResizeOptions) {
    this.options = options;
    this.width = options.initialWidth ?? 256;
    this.minWidth = options.minWidth ?? 200;
    this.maxWidth = options.maxWidth ?? 400;
  }

  public begin(clientX: number): void {
    this.startX = clientX;
    this.startWidth = this.width;
    this.active = true;
  }

  public move(clientX: number): number {
    if (!this.active) return this.width;
    return this.set(this.startWidth + clientX - this.startX);
  }

  public set(width: number): number {
    this.width = Math.min(this.maxWidth, Math.max(this.minWidth, width));
    this.options.onChange(this.width);
    return this.width;
  }

  public keyWidth(key: string): number | undefined {
    switch (key) {
      case 'ArrowLeft': return this.width - 10;
      case 'ArrowRight': return this.width + 10;
      case 'Home': return this.minWidth;
      case 'End': return this.maxWidth;
    }
  }

  public end(): void { this.active = false; }
  public destroy(): void { this.end(); }
}

interface SidebarResizeBindingOptions extends SidebarResizeOptions {
  enabled?: () => boolean;
  onResizeState: (resizing: boolean) => void;
}

export function bindSidebarResize(handle: HTMLElement, sidebar: HTMLElement, options: SidebarResizeBindingOptions) {
  const {initialWidth = 256, minWidth = 200, maxWidth = 400, enabled, onChange, onResizeState} = options;
  const document = handle.ownerDocument;
  const restoreAttributes = preserveAttributes(handle, [
    'role', 'tabindex', 'aria-hidden', 'aria-label', 'aria-controls', 'aria-orientation', 'aria-valuemin', 'aria-valuemax', 'aria-valuenow'
  ]);
  const controller = new SidebarResizeController({initialWidth, minWidth, maxWidth, onChange: (width) => {
    handle.setAttribute('aria-valuenow', String(width));
    onChange(width);
  }});
  let pointerId: number | undefined;

  const move = (event: PointerEvent) => {
    if (event.pointerId !== pointerId) return;
    if (enabled?.() === false) cancel();
    else controller.move(event.clientX);
  };
  const finish = (event: PointerEvent) => {
    if (event.pointerId === pointerId) cancel();
  };
  const cancel = () => {
    if (pointerId === undefined) return;
    const released = pointerId;
    pointerId = undefined;
    document.removeEventListener('pointermove', move);
    document.removeEventListener('pointerup', finish);
    document.removeEventListener('pointercancel', finish);
    if (handle.hasPointerCapture?.(released)) handle.releasePointerCapture(released);
    controller.end();
    onResizeState(false);
  };
  const begin = (event: PointerEvent) => {
    if (pointerId !== undefined || event.button !== 0 || enabled?.() === false) return;
    event.preventDefault();
    handle.focus({preventScroll: true});
    pointerId = event.pointerId;
    controller.begin(event.clientX);
    onResizeState(true);
    try {
      handle.setPointerCapture?.(pointerId);
    } catch {
      // A synthetic or already-ended pointer can still be tracked on its document.
    }
    document.addEventListener('pointermove', move);
    document.addEventListener('pointerup', finish);
    document.addEventListener('pointercancel', finish);
  };
  const keyboard = (event: KeyboardEvent) => {
    if (enabled?.() === false) return;
    const next = controller.keyWidth(event.key);
    if (next === undefined) return;
    event.preventDefault();
    controller.set(next);
  };

  handle.setAttribute('role', 'separator');
  handle.tabIndex = 0;
  handle.removeAttribute('aria-hidden');
  if (!handle.hasAttribute('aria-label') && !handle.hasAttribute('aria-labelledby')) handle.setAttribute('aria-label', 'Resize sidebar');
  if (sidebar.id && !handle.hasAttribute('aria-controls')) handle.setAttribute('aria-controls', sidebar.id);
  handle.setAttribute('aria-orientation', 'vertical');
  handle.setAttribute('aria-valuemin', String(minWidth));
  handle.setAttribute('aria-valuemax', String(maxWidth));
  controller.set(initialWidth);

  handle.addEventListener('pointerdown', begin);
  handle.addEventListener('lostpointercapture', finish);
  handle.addEventListener('keydown', keyboard);

  return {
    cancel,
    destroy() {
      cancel();
      handle.removeEventListener('pointerdown', begin);
      handle.removeEventListener('lostpointercapture', finish);
      handle.removeEventListener('keydown', keyboard);
      controller.destroy();
      restoreAttributes();
    }
  };
}
