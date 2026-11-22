export function preserveAttributes(element: HTMLElement, names: readonly string[]): () => void {
    const values = names.map(name => element.getAttribute(name));
    return () => {
        names.forEach((name, index) => {
            const value = values[index];
            if (value === null) element.removeAttribute(name);
            else element.setAttribute(name, value);
        });
    };
}
