import {BaseController} from '../../vanilla/BaseController';

export class CollapseController extends BaseController {
  private openState: boolean;
  private readonly trigger: HTMLElement;
  private readonly panel: HTMLElement;
  private readonly isExpanded: () => boolean;

  public constructor(
    trigger: HTMLElement,
    panel: HTMLElement,
    open = false,
    isExpanded: () => boolean = () => false,
  ) {
    super();
    this.trigger = trigger;
    this.panel = panel;
    this.isExpanded = isExpanded;
    this.openState = open;
    const authoredOpen = panel.classList.contains('is-open');
    const authoredAttributes = [
      [trigger, 'aria-expanded', trigger.getAttribute('aria-expanded')],
      [panel, 'hidden', panel.getAttribute('hidden')],
      [panel, 'inert', panel.getAttribute('inert')],
    ] as const;
    this.addCleanup(() => {
      panel.classList.toggle('is-open', authoredOpen);
      for (const [element, name, value] of authoredAttributes) {
        if (value === null) element.removeAttribute(name);
        else element.setAttribute(name, value);
      }
    });
    this.listen(trigger, 'click', () => this.toggle());
    this.sync();
  }

  public toggle(): void { this.openState = !this.openState; this.sync(); }
  public open(): void { this.openState = true; this.sync(); }
  public close(): void { this.openState = false; this.sync(); }

  public sync(): void {
    const expanded = this.openState || this.isExpanded();
    this.trigger.setAttribute('aria-expanded', String(expanded));
    this.panel.classList.toggle('is-open', expanded);
    this.panel.hidden = !expanded;
    this.panel.toggleAttribute('inert', !expanded);
  }
}
