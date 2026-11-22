import {useMemo, type Ref} from 'react';

function attachRef<T>(ref: NonNullable<Ref<T>>, element: T | null): () => void {
    if (typeof ref === 'function') {
        const cleanup = ref(element);
        return typeof cleanup === 'function' ? cleanup : () => { ref(null); };
    }
    ref.current = element;
    return () => { ref.current = null; };
}

export function useComposedDialogRefs<T>(ref: Ref<T>, childRef: Ref<T> | undefined): Ref<T> {
    return useMemo<Ref<T>>(() => {
        if (!childRef || childRef === ref) return ref;
        if (!ref) return childRef;
        return (element) => {
            const releaseChild = attachRef(childRef, element);
            const releaseOuter = attachRef(ref, element);
            return () => {
                releaseChild();
                releaseOuter();
            };
        };
    }, [childRef, ref]);
}
