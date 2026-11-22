import './DropdownMenu.scss';
import React, {forwardRef, useCallback, useId, useRef, useState} from 'react';
import {DropdownMenuContext, DropdownMenuNavigationContext, useDropdownMenuContext, useDropdownMenuNavigation} from './DropdownMenuContext';
import {useControllableState} from '../../hooks/useControllableState';
import {classContract} from '../../styles/class-contract';
import {focusMenuTrigger, MenuTree} from '../../primitives/Menu/menu-surface';

/**
 * Props for the DropdownMenu component.
 */
export interface DropdownMenuProps {
    children: React.ReactNode;
    isOpen?: boolean;
    onOpenChange?: (isOpen: boolean) => void;
}

/**
 * DropdownMenu component.
 * A UI component for LycoUI.
 */
export const DropdownMenu: React.FC<DropdownMenuProps> = ({children, isOpen: controlledIsOpen, onOpenChange}) => {
    const triggerRef = useRef<HTMLButtonElement>(null);
    const surfaceRef = useRef<HTMLDivElement>(null);
    const focusLast = useRef(false);
    const [tree] = useState(() => new MenuTree());
    const [rootElement, setRootElement] = useState<HTMLDivElement | null>(null);
    const menuId = `lyco-dropdown-${useId().replace(/:/g, '')}`;
    const [isOpen, setIsOpen] = useControllableState({
        value: controlledIsOpen,
        defaultValue: false,
        onChange: onOpenChange
    });

    const closeMenu = useCallback((returnFocus = true) => {
        setIsOpen(false);
        if (returnFocus && triggerRef.current) focusMenuTrigger(triggerRef.current);
    }, [setIsOpen]);

    return (
        <DropdownMenuContext.Provider value={{isOpen, menuId, setIsOpen, closeMenu, triggerRef}}>
            <DropdownMenuNavigationContext.Provider value={{tree, surfaceRef, focusLast, rootElement}}>
                <div className={classContract.dropdown.root} ref={setRootElement}>
                    {children}
                </div>
            </DropdownMenuNavigationContext.Provider>
        </DropdownMenuContext.Provider>
    );
};
DropdownMenu.displayName = 'DropdownMenu';

/**
 * Props for the DropdownMenuTrigger component.
 */
export interface DropdownMenuTriggerProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    children: React.ReactNode;
    asChild?: boolean;
}

/**
 * DropdownMenuTrigger component.
 * A UI component for LycoUI.
 */
export const DropdownMenuTrigger = forwardRef<HTMLButtonElement, DropdownMenuTriggerProps>(
    ({children, asChild, onClick, onKeyDown, className = '', ...props}, ref) => {
        const {isOpen, menuId, setIsOpen, triggerRef} = useDropdownMenuContext();
        const {tree, surfaceRef, focusLast} = useDropdownMenuNavigation(triggerRef);

        const handleRef = (node: HTMLButtonElement) => {
            triggerRef.current = node;
            if (typeof ref === 'function') {
                ref(node);
            } else if (ref) {
                ref.current = node;
            }
        };

        const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
            onClick?.(e);
            if (e.defaultPrevented) return;
            if (e.currentTarget.matches('a[href]')) e.preventDefault();
            focusLast.current = false;
            setIsOpen(!isOpen);
        };

        const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
            onKeyDown?.(e);
            if (e.defaultPrevented) return;
            if (!e.currentTarget.matches('button, input') && (e.key === ' ' || (e.key === 'Enter' && !e.currentTarget.matches('a[href]')))) {
                e.preventDefault();
                e.currentTarget.click();
                return;
            }
            if (!['ArrowDown', 'ArrowUp'].includes(e.key)) return;
            e.preventDefault();
            focusLast.current = e.key === 'ArrowUp';
            if (surfaceRef.current) tree.edge(surfaceRef.current, focusLast.current);
            else setIsOpen(true);
        };

        if (asChild) {
            if (!React.isValidElement(children)) {
                console.error('DropdownMenuTrigger with asChild=true requires a single React Element as a child.');
                return null;
            }

            const child = children as React.ReactElement<React.HTMLAttributes<HTMLElement> & { ref?: React.Ref<HTMLElement> }>;

            return React.cloneElement(child, {
                ...props,
                ref: (node: HTMLElement) => {
                    handleRef(node as HTMLButtonElement);
                    const childRef = child.props.ref;
                    if (typeof childRef === 'function') {
                        childRef(node);
                    } else if (childRef) {
                        (childRef as React.MutableRefObject<HTMLElement>).current = node;
                    }
                },
                onClick: (e: React.MouseEvent<HTMLElement>) => {
                    child.props.onClick?.(e);
                    handleClick(e as unknown as React.MouseEvent<HTMLButtonElement>);
                },
                onKeyDown: (e: React.KeyboardEvent<HTMLElement>) => {
                    child.props.onKeyDown?.(e);
                    handleKeyDown(e as unknown as React.KeyboardEvent<HTMLButtonElement>);
                },
                'aria-haspopup': 'menu',
                'aria-expanded': isOpen,
                'aria-controls': menuId
            } as React.HTMLAttributes<HTMLElement>);
        }

        return (
            <button
                ref={handleRef}
                type="button"
                className={`${classContract.dropdown.trigger} ${isOpen ? 'is-open' : ''} ${className}`}
                {...props}
                aria-haspopup="menu"
                aria-expanded={isOpen}
                aria-controls={menuId}
                onClick={handleClick}
                onKeyDown={handleKeyDown}
            >
                {children}
            </button>
        );
    }
);
DropdownMenuTrigger.displayName = 'DropdownMenuTrigger';

/**
 * Props for the DropdownMenuContent component.
 */
export {DropdownMenuContent, type DropdownMenuContentProps} from './DropdownMenuContent';
export interface DropdownMenuItemProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    children: React.ReactNode;
    disabled?: boolean;
    destructive?: boolean;
}

/**
 * DropdownMenuItem component.
 * A UI component for LycoUI.
 */
export const DropdownMenuItem = forwardRef<HTMLButtonElement, DropdownMenuItemProps>(
    ({children, disabled = false, destructive = false, className = '', onClick, ...props}, ref) => {
        const context = React.useContext(DropdownMenuContext);
        if (!context) throw new Error('DropdownMenuItem must be used within DropdownMenu');

        const {closeMenu} = context;

        const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
            if (disabled) {
                e.preventDefault();
                return;
            }
            onClick?.(e);
            if (!e.defaultPrevented) closeMenu();
        };

        return (
            <button
                ref={ref}
                type="button"
                role="menuitem"
                tabIndex={-1}
                aria-disabled={disabled}
                disabled={disabled}
                className={`${classContract.dropdown.item} ${disabled ? 'is-disabled' : ''} ${destructive ? 'dropdown-item-destructive' : ''} ${className}`}
                onClick={handleClick}
                {...props}
            >
                {children}
            </button>
        );
    }
);
DropdownMenuItem.displayName = 'DropdownMenuItem';

/**
 * Props for the DropdownMenuSeparator component.
 */
export interface DropdownMenuSeparatorProps extends React.HTMLAttributes<HTMLDivElement> {
}

/**
 * DropdownMenuSeparator component.
 * A UI component for LycoUI.
 */
export const DropdownMenuSeparator = forwardRef<HTMLDivElement, DropdownMenuSeparatorProps>(
    ({className = '', ...props}, ref) => {
        return (
            <div
                ref={ref}
                role="separator"
                className={`${classContract.dropdown.divider} ${className}`}
                {...props}
            />
        );
    }
);
DropdownMenuSeparator.displayName = 'DropdownMenuSeparator';

/**
 * Props for the DropdownMenuSubMenu component.
 */
export {DropdownMenuSubMenu, type DropdownMenuSubMenuProps} from './DropdownMenuSubMenu';


