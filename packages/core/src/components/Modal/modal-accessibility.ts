let nextRegionId = 0;

function getRegionId(region: HTMLElement): string {
    if (!region.id) {
        let id: string;
        do {
            id = `lyco-modal-region-${++nextRegionId}`;
        } while (region.ownerDocument.getElementById(id));
        region.id = id;
    }
    return region.id;
}

type RegionReference = 'aria-labelledby' | 'aria-describedby';

export function observeModalLabels(dialog: HTMLElement): () => void {
    const generatedReferences = new Map<RegionReference, string>();

    const syncReference = (attribute: RegionReference, region: HTMLElement | null) => {
        const current = dialog.getAttribute(attribute);
        if (current !== null && current !== generatedReferences.get(attribute)) {
            generatedReferences.delete(attribute);
            return;
        }
        if (region) {
            const id = getRegionId(region);
            generatedReferences.set(attribute, id);
            if (current !== id) dialog.setAttribute(attribute, id);
        } else {
            generatedReferences.delete(attribute);
            if (current !== null) dialog.removeAttribute(attribute);
        }
    };

    const sync = () => {
        const title = dialog.hasAttribute('aria-label') ? null : dialog.querySelector<HTMLElement>('.modal-title');
        const description = dialog.getAttribute('role') === 'alertdialog' ? dialog.querySelector<HTMLElement>('.modal-body') : null;
        syncReference('aria-labelledby', title);
        syncReference('aria-describedby', description);
    };

    sync();
    const Observer = dialog.ownerDocument.defaultView?.MutationObserver;
    const observer = Observer ? new Observer(sync) : undefined;
    observer?.observe(dialog, {
        subtree: true,
        childList: true,
        attributes: true,
        attributeFilter: ['id', 'role', 'aria-label', 'aria-labelledby', 'aria-describedby'],
    });

    return () => {
        observer?.disconnect();
        for (const [attribute, id] of generatedReferences) {
            if (dialog.getAttribute(attribute) === id) dialog.removeAttribute(attribute);
        }
    };
}
const modalBodyClasses = new WeakMap<HTMLElement, {count: number; originallyOpen: boolean}>();

export function holdModalBodyClass(body: HTMLElement): () => void {
    const state = modalBodyClasses.get(body) ?? {count: 0, originallyOpen: body.classList.contains('modal-open')};
    modalBodyClasses.set(body, state);
    state.count += 1;
    body.classList.add('modal-open');
    return () => {
        state.count -= 1;
        if (state.count !== 0) return;
        if (!state.originallyOpen) body.classList.remove('modal-open');
        modalBodyClasses.delete(body);
    };
}
