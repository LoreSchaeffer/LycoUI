import type { Controller } from './BaseController';
import {elementsInRoot} from './scoped-dom';

class ControllerRegistry {
  private readonly controllers = new WeakMap<HTMLElement, Map<string, Controller>>();

  public get(element: HTMLElement, key: string): Controller | undefined {
    return this.controllers.get(element)?.get(key);
  }

  public register(element: HTMLElement, key: string, controller: Controller): void {
    const controllers = this.controllers.get(element) ?? new Map<string, Controller>();
    const previous = controllers.get(key);
    if (previous === controller) return;
    controllers.set(key, controller);
    this.controllers.set(element, controllers);
    previous?.destroy();
  }

  public unregister(element: HTMLElement, key: string): void {
    const entries = this.controllers.get(element);
    const controller = entries?.get(key);
    if (!entries || !controller) return;
    entries.delete(key);
    if (!entries.size) {
      this.controllers.delete(element);
      element.removeAttribute('data-lyco-initialized');
    }
    controller.destroy();
  }

  public destroy(root: ParentNode): void {
    // Snapshot the scoped elements before teardown starts moving authored
    // nodes. Children release their resources before their parent restores DOM.
    for (const element of elementsInRoot(root, '*').reverse()) {
      const controllers = this.controllers.get(element);
      if (!controllers) continue;
      this.controllers.delete(element);
      for (const controller of new Set(controllers.values())) controller.destroy();
      element.removeAttribute('data-lyco-initialized');
    }
  }
}

export const controllerRegistry = new ControllerRegistry();
