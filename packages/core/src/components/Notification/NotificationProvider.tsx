import React, {useCallback, useEffect, useMemo, useState, useSyncExternalStore} from 'react';
import {createPortal} from 'react-dom';
import {NotificationContext, type NotificationOptions} from './NotificationContext';
import type {NotificationPosition} from '../../types/types';
import {durationToMilliseconds} from '../../interaction/timed-dismiss';
import {nextToastId, ToastStore} from '../../interaction/toast-store';
import {NotificationRenderer, type RenderableNotification} from './NotificationRenderer';

export interface NotificationProviderProps {
    children: React.ReactNode;
    /** Screen corner for the notification stack. */
    position?: NotificationPosition;
    /** Maximum visible notifications. Oldest are evicted when exceeded. */
    maxNotifications?: number;
}

export const NotificationProvider: React.FC<NotificationProviderProps> = ({
    children, position = 'bottom-right', maxNotifications = 5,
}) => {
    const [store] = useState(() => new ToastStore<RenderableNotification>());
    const notifications = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
    useEffect(() => () => store.destroy(), [store]);

    const showNotification = useCallback((options: NotificationOptions) => {
        const id = nextToastId('notification');
        const durationMs = durationToMilliseconds(options.duration);
        store.show({...options, id, isExiting: false, durationSec: durationMs / 1000}, durationMs, maxNotifications);
        return id;
    }, [maxNotifications, store]);

    const contextValue = useMemo(() => ({showNotification, closeNotification: store.close}), [showNotification, store]);

    return <NotificationContext.Provider value={contextValue}>
        {children}
        {typeof document !== 'undefined' && createPortal(
            <NotificationRenderer items={notifications} position={position} onClose={store.close} onPause={store.pause}/>,
            document.body,
        )}
    </NotificationContext.Provider>;
};
NotificationProvider.displayName = 'NotificationProvider';
