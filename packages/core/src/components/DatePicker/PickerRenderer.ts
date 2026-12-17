import {observePickerViewport, pickerCompactQuery, supportsNativePickerInput, type NativePickerType} from './picker-mode';
import {getPickerPopoverStyles, observePickerPopoverPosition} from './picker-popover-position';
import {centerPickerTimeSelections, focusPickerContents, isPickerFocusShortcut, isPickerTabBoundary} from './picker-popover-focus';
import {createPickerIcon} from './picker-markup';

let nextPopoverId = 0;

function makePopoverId(doc: Document, base: string): string {
  let id = base;
  while (doc.getElementById(id)) id = `${base}-${++nextPopoverId}`;
  return id;
}

export function isPickerInput(element: Element, nativeType: NativePickerType): element is HTMLInputElement {
  if (element.localName !== 'input' || element.namespaceURI !== 'http://www.w3.org/1999/xhtml') return false;
  const type = element.getAttribute('type')?.toLowerCase() || 'text';
  return type === nativeType || type === 'text';
}

export interface PickerShell {
  root: HTMLDivElement;
  trigger: HTMLDivElement;
  popover: HTMLDivElement;
  open: () => void;
  close: (restoreFocus?: boolean) => void;
  destroy: () => void;
}

/** Builds the same desktop trigger/popover landmarks as the React pickers.
 * The input itself stays in the form, so its name, constraints and validity
 * remain native rather than being copied into a surrogate control. */
export function createPickerShell(input: HTMLInputElement, kind: 'date' | 'time' | 'datetime', label: string, onOpen: () => void): PickerShell {
  const parent = input.parentNode;
  if (!parent) throw new Error('Picker input must be connected before initialization');
  const doc = input.ownerDocument;
  const original = {
    className: input.className,
    hasPopup: input.getAttribute('aria-haspopup'),
    expanded: input.getAttribute('aria-expanded'),
    controls: input.getAttribute('aria-controls')
  };
  const root = doc.createElement('div');
  root.className = kind === 'time' ? 'datepicker datepicker-time' : kind === 'datetime' ? 'datepicker datepicker-datetime' : 'datepicker';
  const trigger = doc.createElement('div');
  trigger.className = 'datepicker-trigger';
  const icon = doc.createElement('span');
  icon.className = 'datepicker-icon';
  icon.setAttribute('aria-hidden', 'true');
  icon.append(createPickerIcon(doc, kind));
  const chevron = createPickerIcon(doc, 'chevron');
  chevron.classList.add('datepicker-chevron');
  const popover = doc.createElement('div');
  popover.className = kind === 'datetime' ? 'datepicker-popover datepicker-popover-datetime' : 'datepicker-popover';
  const idBase = input.id && !/\s/.test(input.id) ? input.id : `${kind}-picker`;
  popover.id = makePopoverId(doc, `${idBase}-popover`);
  popover.setAttribute('role', 'dialog');
  popover.setAttribute('aria-label', label);
  popover.tabIndex = -1;
  popover.hidden = true;
  input.className = 'datepicker-input';
  parent.insertBefore(root, input);
  root.append(trigger);
  trigger.append(icon, input, chevron);
  doc.body.append(popover);

  const nativeType = kind === 'datetime' ? 'datetime-local' : kind;
  const supportsNative = input.type === nativeType && supportsNativePickerInput(doc, nativeType);
  const viewport = doc.defaultView?.matchMedia?.(pickerCompactQuery);
  const usesNative = (): boolean => supportsNative && (viewport?.matches ?? false);
  const outsidePressEvents = doc.defaultView && 'PointerEvent' in doc.defaultView
    ? ['pointerdown'] : ['mousedown', 'touchstart'];
  let stopTrackingPosition: (() => void) | undefined;
  const updatePosition = (): void => {
    if (popover.hidden) return;
    if (viewport?.matches) {
      Object.assign(popover.style, {position: '', top: '', left: '', maxHeight: '', minWidth: '', maxWidth: ''});
    } else {
      Object.assign(popover.style, getPickerPopoverStyles(trigger, popover));
    }
  };
  const restoreInputAria = (): void => {
    for (const [name, value] of [['aria-haspopup', original.hasPopup], ['aria-expanded', original.expanded], ['aria-controls', original.controls]] as const) {
      if (value === null) input.removeAttribute(name);
      else input.setAttribute(name, value);
    }
  };
  const close = (restoreFocus = false): void => {
    stopTrackingPosition?.();
    stopTrackingPosition = undefined;
    for (const name of outsidePressEvents) doc.removeEventListener(name, dismissOutside, true);
    doc.removeEventListener('focusin', dismissOutside, true);
    popover.hidden = true;
    root.classList.remove('is-open');
    input.setAttribute('aria-expanded', 'false');
    if (restoreFocus) input.focus();
  };
  function dismissOutside(event: Event): void {
    const path = event.composedPath?.();
    const target = event.target as Node | null;
    const isInside = path
      ? path.includes(trigger) || path.includes(popover)
      : trigger.contains(target) || popover.contains(target);
    if (!isInside) close();
  }
  const syncMode = (): void => {
    const native = usesNative();
    trigger.classList.toggle('is-native', native);
    if (native) {
      if (!popover.hidden) close(popover.contains(doc.activeElement));
      restoreInputAria();
      return;
    }
    input.setAttribute('aria-haspopup', 'dialog');
    input.setAttribute('aria-expanded', String(!popover.hidden));
    input.setAttribute('aria-controls', popover.id);
    updatePosition();
  };
  const canUseCustomPicker = (): boolean => !input.matches(':disabled') && !usesNative();
  const open = (): void => {
    if (!canUseCustomPicker() || !popover.hidden) return;
    onOpen();
    popover.hidden = false;
    root.classList.add('is-open');
    input.setAttribute('aria-expanded', 'true');
    updatePosition();
    centerPickerTimeSelections(popover);
    stopTrackingPosition = observePickerPopoverPosition(doc, updatePosition);
    for (const name of outsidePressEvents) doc.addEventListener(name, dismissOutside, true);
    doc.addEventListener('focusin', dismissOutside, true);
  };
  const onTrigger = (): void => {
    if (!canUseCustomPicker()) return;
    open();
    input.focus();
  };
  const onInputKeyDown = (event: KeyboardEvent): void => {
    if (!canUseCustomPicker()) return;
    if (event.key === 'Enter' || isPickerFocusShortcut(event, !popover.hidden)) {
      event.preventDefault();
      if (!popover.hidden && event.key === 'Enter') {
        close();
      } else {
        open();
        focusPickerContents(popover);
      }
    } else if (!popover.hidden && event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      close(true);
    }
  };
  const onPopoverClick = (event: MouseEvent): void => {
    // The popover is outside the owning fieldset and may outlive its enabled state.
    if (canUseCustomPicker()) return;
    event.preventDefault();
    event.stopPropagation();
    close();
  };
  const onPopoverKeyDown = (event: KeyboardEvent): void => {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      close(true);
    } else if (event.key === 'Tab' && isPickerTabBoundary(popover, event.shiftKey)) {
      // The portal is at the end of the body. Resume the browser's tab order from the field.
      if (event.shiftKey) event.preventDefault();
      close(true);
    }
  };
  syncMode();
  const stopWatchingViewport = observePickerViewport(viewport, syncMode);
  trigger.addEventListener('click', onTrigger);
  input.addEventListener('keydown', onInputKeyDown);
  popover.addEventListener('click', onPopoverClick, true);
  popover.addEventListener('keydown', onPopoverKeyDown);
  return {root, trigger, popover, open, close, destroy: () => {
    close();
    stopWatchingViewport();
    trigger.removeEventListener('click', onTrigger);
    input.removeEventListener('keydown', onInputKeyDown);
    popover.removeEventListener('click', onPopoverClick, true);
    popover.removeEventListener('keydown', onPopoverKeyDown);
    popover.remove();
    input.className = original.className;
    restoreInputAria();
    if (root.contains(input)) {
      root.replaceWith(input);
    } else {
      root.remove();
    }
  }};
}
