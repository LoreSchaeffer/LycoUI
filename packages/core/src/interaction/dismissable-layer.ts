export interface DismissableLayerOptions {
  owner?: Document;
  contains(target: Node, path: EventTarget[]): boolean;
  onDismiss(reason: 'pointer' | 'focus' | 'escape'): void;
  pointer?: boolean;
  focus?: boolean;
  escape?: boolean;
}

function listenForDismissal(owner: Document) {
  const layers: DismissableLayerOptions[] = [];
  let dismissedWithPointer = false;
  const pointerEvent = owner.defaultView && 'PointerEvent' in owner.defaultView ? 'pointerdown' : 'mousedown';
  const outside = (event: Event, reason: 'pointer' | 'focus') => {
    const layer = layers.at(-1);
    const target = event.target as Node | null;
    if (layer && (reason === 'pointer' ? layer.pointer !== false : layer.focus)
        && target?.nodeType && !layer.contains(target, event.composedPath())) {
      if (reason === 'pointer') {
        dismissedWithPointer = true;
        owner.defaultView?.setTimeout(() => {dismissedWithPointer = false;}, 0);
      }
      layer.onDismiss(reason);
    }
  };
  const onPointer = (event: Event) => outside(event, 'pointer');
  const onFocus = (event: Event) => {
    if (!dismissedWithPointer) outside(event, 'focus');
  };
  const onKeyDown = (event: KeyboardEvent) => {
    const layer = layers.at(-1);
    if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing || !layer || layer.escape === false) return;
    event.preventDefault();
    layer.onDismiss('escape');
  };
  owner.addEventListener(pointerEvent, onPointer, true);
  owner.addEventListener('focusin', onFocus, true);
  owner.addEventListener('keydown', onKeyDown);
  return {layers, destroy() {
    owner.removeEventListener(pointerEvent, onPointer, true);
    owner.removeEventListener('focusin', onFocus, true);
    owner.removeEventListener('keydown', onKeyDown);
  }};
}

const layerStacks = new WeakMap<Document, ReturnType<typeof listenForDismissal>>();

export function createDismissableLayer(options: DismissableLayerOptions): () => void {
  const owner = options.owner ?? document;
  const stack = layerStacks.get(owner) ?? listenForDismissal(owner);
  layerStacks.set(owner, stack);
  stack.layers.push(options);
  return () => {
    const index = stack.layers.indexOf(options);
    if (index < 0) return;
    stack.layers.splice(index, 1);
    if (!stack.layers.length) {
      stack.destroy();
      layerStacks.delete(owner);
    }
  };
}
