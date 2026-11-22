/** Query a mount scope, including the scope element itself when it matches. */
export function elementsInRoot<T extends Element = HTMLElement>(root: ParentNode, selector: string): T[] {
    const elements = Array.from(root.querySelectorAll<T>(selector));
    if (root.nodeType === 1 && (root as Element).matches(selector)) elements.unshift(root as T);
    return elements;
}

/** Use the element's realm-independent node type for delegated DOM events. */
export function isElementNode(target: EventTarget | null): target is Element {
    return (target as Node | null)?.nodeType === 1;
}

export function preserveDomAttributes(element: Element, names: readonly string[]): () => void {
    const attributes = names.map(name => [name, element.getAttribute(name)] as const);
    return () => {
        for (const [name, value] of attributes) {
            if (value === null) element.removeAttribute(name);
            else element.setAttribute(name, value);
        }
    };
}
