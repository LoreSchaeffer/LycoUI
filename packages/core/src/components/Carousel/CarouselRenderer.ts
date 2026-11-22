import {classContract} from '../../styles/class-contract';

export interface CarouselControls {
  previous?: HTMLButtonElement;
  next?: HTMLButtonElement;
  dots?: HTMLElement;
  indicators: HTMLButtonElement[];
  authoredDisabled: Set<HTMLButtonElement>;
  destroy(): void;
}

export function createCarouselControls(root: HTMLElement, count: number, showArrows = true, showDots = true): CarouselControls {
  const doc = root.ownerDocument;
  const cleanups: Array<() => void> = [];
  const authoredDisabled = new Set<HTMLButtonElement>();
  const keep = (element: HTMLElement, attributes: string[]) => {
    const originals = attributes.map(name => [name, element.getAttribute(name)] as const);
    cleanups.push(() => {
      for (const [name, value] of originals) {
        if (value === null) element.removeAttribute(name);
        else element.setAttribute(name, value);
      }
    });
  };
  const append = (parent: HTMLElement, element: HTMLElement) => {
    parent.append(element);
    cleanups.push(() => element.remove());
  };

  const arrow = (className: string, name: string, icon: string): HTMLButtonElement | undefined => {
    const authored = root.querySelector<HTMLButtonElement>(':scope > button.' + className);
    if (authored) keep(authored, ['hidden', 'type', 'disabled', 'aria-label']);
    if (!showArrows || count <= 1) {
      if (authored) authored.hidden = true;
      return undefined;
    }
    const control = authored ?? doc.createElement('button');
    if (!authored) {
      control.className = classContract.carousel.arrow + ' ' + className;
      control.textContent = icon;
      append(root, control);
    }
    control.type = 'button';
    control.hidden = false;
    if (control.disabled) authoredDisabled.add(control);
    if (!control.hasAttribute('aria-label') && !control.hasAttribute('aria-labelledby')) control.setAttribute('aria-label', name);
    return control;
  };

  const previous = arrow(classContract.carousel.arrowPrevious, 'Previous slide', '‹');
  const next = arrow(classContract.carousel.arrowNext, 'Next slide', '›');
  const authoredDots = root.querySelector<HTMLElement>(':scope > .' + classContract.carousel.dots);
  if (authoredDots) keep(authoredDots, ['hidden']);
  let dots: HTMLElement | undefined;
  const indicators: HTMLButtonElement[] = [];
  if (showDots && count > 1) {
    dots = authoredDots ?? doc.createElement('div');
    if (!authoredDots) {
      dots.className = classContract.carousel.dots;
      append(root, dots);
    }
    dots.hidden = false;
    const available = new Set(Array.from(dots.querySelectorAll<HTMLButtonElement>(':scope > button.' + classContract.carousel.dot)));
    for (const control of available) {
      keep(control, ['class', 'hidden', 'type', 'tabindex', 'aria-current', 'aria-label', 'data-index']);
      if (control.disabled) authoredDisabled.add(control);
    }
    for (const control of available) {
      const index = Number(control.dataset.index);
      if (!Number.isInteger(index) || index < 0 || index >= count || indicators[index]) continue;
      indicators[index] = control;
      available.delete(control);
    }
    for (let index = 0; index < count; index += 1) {
      const authored = indicators[index] ?? available.values().next().value;
      const control = authored ?? doc.createElement('button');
      if (authored) available.delete(authored);
      else {
        control.className = classContract.carousel.dot;
        append(dots, control);
      }
      control.type = 'button';
      control.hidden = false;
      control.dataset.index = String(index);
      if (!control.hasAttribute('aria-label') && !control.hasAttribute('aria-labelledby')) control.setAttribute('aria-label', 'Go to slide ' + (index + 1));
      indicators[index] = control;
    }
    for (const control of available) control.hidden = true;
  } else if (authoredDots) {
    authoredDots.hidden = true;
  }

  return {previous, next, dots, indicators, authoredDisabled, destroy: () => cleanups.forEach(cleanup => cleanup())};
}

export function renderCarouselState(controls: CarouselControls, index: number, count: number, infinite: boolean): void {
  if (controls.previous) controls.previous.disabled = controls.authoredDisabled.has(controls.previous) || count <= 1 || (!infinite && index === 0);
  if (controls.next) controls.next.disabled = controls.authoredDisabled.has(controls.next) || count <= 1 || (!infinite && index === count - 1);
  const current = controls.indicators[index];
  const tabStop = current && !current.disabled ? current : controls.indicators.find(dot => !dot.disabled);
  controls.indicators.forEach((dot, dotIndex) => {
    if (dotIndex === index) dot.setAttribute('aria-current', 'true');
    else dot.removeAttribute('aria-current');
    dot.classList.toggle('is-active', dotIndex === index);
    dot.tabIndex = dot === tabStop ? 0 : -1;
  });
}
