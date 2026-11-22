import './Sidebar.scss';
import React, {forwardRef, useCallback, useLayoutEffect, useMemo, useRef} from 'react';
import clsx from 'clsx';
import {useSidebarResize} from './useSidebarResize';
import {SidebarContext} from './SidebarContext';
import {openSidebarOverlay} from './sidebar-overlay';


/**
 * SidebarProps.
 */
import {SidebarContent, SidebarDropdown, SidebarDropdownItem, SidebarFooter, SidebarHeader, SidebarIcon, SidebarItem, SidebarLabel, SidebarLink, SidebarNav} from './SidebarRegions';
export type {SidebarDropdownItemProps, SidebarDropdownProps, SidebarIconProps, SidebarItemProps, SidebarLabelProps, SidebarLinkProps, SidebarNavProps, SidebarRegionProps} from './SidebarRegions';
export interface SidebarProps extends React.HTMLAttributes<HTMLElement> {
    /** Controls if the sidebar is open (for overlay mode) */
    isOpen?: boolean;
    /** Controls if the sidebar is in mini (icon-only) mode */
    isMini?: boolean;
    /** Scale factor applied to icons when in mini mode (e.g., 1.25 for 125% zoom) */
    miniIconScale?: number;
    /** Enable drag-to-resize handle */
    resizable?: boolean;
    /** Behavior variant */
    variant?: 'overlay' | 'push' | 'fixed';
    /** Called when the backdrop is clicked or Escape is pressed in overlay mode */
    onClose?: () => void;
    /** Optional focus target to restore when an overlay closes */
    returnFocusRef?: React.RefObject<HTMLElement | null>;
    /** Default width in pixels */
    defaultWidth?: number;
    /** Minimum width in pixels */
    minWidth?: number;
    /** Maximum width in pixels */
    maxWidth?: number;
}

const SidebarComponent = forwardRef<HTMLElement, SidebarProps>((
    {
        className,
        children,
        isOpen = false,
        isMini = false,
        miniIconScale,
        resizable = false,
        variant = 'fixed',
        onClose,
        returnFocusRef,
        defaultWidth = 256,
        minWidth = 200,
        maxWidth = 400,
        style,
        ...props
    },
    ref
) => {
    const resize = useSidebarResize({initialWidth: defaultWidth, minWidth, maxWidth, enabled: resizable && !isMini});
    const panelRef = useRef<HTMLElement>(null);
    const isOverlay = variant === 'overlay';
    const onCloseRef = useRef(onClose);
    const setPanelRef = useCallback((element: HTMLElement | null) => {
        panelRef.current = element;
        if (typeof ref === 'function') return ref(element);
        if (ref) ref.current = element;
    }, [ref]);

    useLayoutEffect(() => { onCloseRef.current = onClose; }, [onClose]);
    useLayoutEffect(() => {
        if (isOverlay && isOpen && panelRef.current) {
            return openSidebarOverlay(panelRef.current, () => onCloseRef.current?.(), returnFocusRef?.current ?? undefined);
        }
    }, [isOverlay, isOpen, returnFocusRef]);

    const contextValue = useMemo(() => ({isMini}), [isMini]);

    const sidebarStyle = useMemo(() => {
        const customStyle: React.CSSProperties & Record<string, string | number | undefined> = {
            ...style,
            '--sidebar-width': `${resize.width}px`
        };

        if (miniIconScale !== undefined) {
            customStyle['--sidebar-mini-icon-scale'] = miniIconScale;
        }

        return customStyle as React.CSSProperties;
    }, [resize.width, miniIconScale, style]);

    return (
        <SidebarContext.Provider value={contextValue}>
            {isOverlay && (
                <div
                    className={clsx('sidebar-backdrop', isOpen && 'is-open')}
                    onClick={onClose}
                    aria-hidden="true"
                />
            )}
            <aside
                ref={setPanelRef}
                className={clsx(
                    'sidebar',
                    `sidebar-${variant}`,
                    isOpen && 'is-open',
                    isMini && 'is-mini',
                    resize.isResizing && 'sidebar-resizing',
                    className
                )}
                style={sidebarStyle}
                data-lyco-sidebar-managed="react"
                {...props}
                role={props.role ?? (isOverlay ? 'dialog' : undefined)}
                tabIndex={props.tabIndex ?? (isOverlay ? -1 : undefined)}
                aria-modal={isOverlay && isOpen ? true : props['aria-modal']}
                aria-hidden={isOverlay && !isOpen ? true : props['aria-hidden']}
                inert={props.inert || (isOverlay && !isOpen)}
            >
                {children}
                {resizable && !isMini && (
                    <div
                        ref={resize.handle}
                        className="sidebar-resizer"
                        role="separator"
                        tabIndex={0}
                        aria-label="Resize sidebar"
                        aria-controls={props.id}
                        aria-orientation="vertical"
                        aria-valuemin={resize.minWidth}
                        aria-valuemax={resize.maxWidth}
                        aria-valuenow={resize.width}
                    />
                )}
            </aside>
        </SidebarContext.Provider>
    );
});
SidebarComponent.displayName = 'Sidebar';


/**
 * SidebarRegionProps.
 */
export const Sidebar = Object.assign(SidebarComponent, {
    Header: SidebarHeader,
    Content: SidebarContent,
    Footer: SidebarFooter,
    Nav: SidebarNav,
    Item: SidebarItem,
    Link: SidebarLink,
    Icon: SidebarIcon,
    Label: SidebarLabel,
    Dropdown: SidebarDropdown,
    DropdownItem: SidebarDropdownItem,
});


