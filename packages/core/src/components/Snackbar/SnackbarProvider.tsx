import React, {useCallback, useEffect, useMemo, useState, useSyncExternalStore} from 'react';
import {SnackbarContext, type SnackbarOptions} from './SnackbarContext';
import {Snackbar} from './Snackbar';
import {createPortal} from 'react-dom';
import {durationToMilliseconds} from '../../interaction/timed-dismiss';
import {bindToastPause, nextToastId, ToastStore, type ToastRecord} from '../../interaction/toast-store';

type ActiveSnackbar = SnackbarOptions & ToastRecord;

export interface SnackbarProviderProps {
    children: React.ReactNode;
    /** Maximum visible snackbars. Oldest ones are removed first. */
    maxSnackbars?: number;
}

export const SnackbarProvider: React.FC<SnackbarProviderProps> = ({children, maxSnackbars = 5}) => {
    const [store] = useState(() => new ToastStore<ActiveSnackbar>());
    const snackbars = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
    useEffect(() => () => store.destroy(), [store]);

    const showSnackbar = useCallback((options: SnackbarOptions) => {
        const id = nextToastId('snackbar');
        store.show({...options, id, isExiting: false}, durationToMilliseconds(options.duration), maxSnackbars);
        return id;
    }, [maxSnackbars, store]);

    const contextValue = useMemo(() => ({showSnackbar, closeSnackbar: store.close}), [showSnackbar, store]);

    return <SnackbarContext.Provider value={contextValue}>
        {children}
        {typeof document !== 'undefined' && createPortal(
            <div className="snackbar-stack" role="region" aria-label="Snackbars">
                {snackbars.map(item => <Snackbar key={item.id} id={item.id}
                    ref={element => element ? bindToastPause(element, paused => store.pause(item.id, paused)) : undefined}
                    variant={item.variant} icon={item.icon} closable={item.closable} isFlat={item.isFlat}
                    isExiting={item.isExiting} onClose={() => store.close(item.id)}>{item.message}</Snackbar>)}
            </div>,
            document.body,
        )}
    </SnackbarContext.Provider>;
};
SnackbarProvider.displayName = 'SnackbarProvider';
