interface ScrollLock {
  count: number;
  bodyOverflow: string;
  rootOverflow: string;
  bodyPaddingRight: string;
}

const locks = new WeakMap<Document, ScrollLock>();

export function lockBodyScroll(owner: Document = document): () => void {
  const body = owner.body;
  const root = owner.documentElement;
  const view = owner.defaultView;
  let lock = locks.get(owner);
  if (!lock) {
    lock = {count: 0, bodyOverflow: body.style.overflow, rootOverflow: root.style.overflow, bodyPaddingRight: body.style.paddingRight};
    locks.set(owner, lock);
    const scrollbarWidth = view ? view.innerWidth - root.clientWidth : 0;
    body.style.overflow = 'hidden';
    root.style.overflow = 'hidden';
    if (scrollbarWidth > 0 && view) {
      const padding = Number.parseFloat(view.getComputedStyle(body).paddingRight) || 0;
      body.style.paddingRight = `${padding + scrollbarWidth}px`;
    }
  }
  const state = lock;
  state.count += 1;

  let released = false;
  return () => {
    if (released) return;
    released = true;
    state.count -= 1;
    if (state.count === 0) {
      body.style.overflow = state.bodyOverflow;
      root.style.overflow = state.rootOverflow;
      body.style.paddingRight = state.bodyPaddingRight;
      locks.delete(owner);
    }
  };
}
