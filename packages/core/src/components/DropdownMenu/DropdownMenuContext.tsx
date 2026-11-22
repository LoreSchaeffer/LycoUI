import {createContext, useContext} from 'react';
import {MenuTree} from '../../primitives/Menu/menu-surface';

/**
 * DropdownMenuContextValue.
 */
export interface DropdownMenuContextValue {
    isOpen: boolean;
    menuId: string;
    setIsOpen: (isOpen: boolean) => void;
    closeMenu: (returnFocus?: boolean) => void;
    triggerRef: React.RefObject<HTMLButtonElement | null>;
}

interface DropdownMenuNavigation {
    tree: MenuTree;
    surfaceRef: React.RefObject<HTMLDivElement | null>;
    focusLast: React.RefObject<boolean>;
    rootElement?: HTMLDivElement | null;
}

/**
 * DropdownMenuContext component.
 * A UI component for LycoUI.
 */
export const DropdownMenuContext = createContext<DropdownMenuContextValue | undefined>(undefined);
export const DropdownMenuNavigationContext = createContext<DropdownMenuNavigation | undefined>(undefined);
const customNavigation = new WeakMap<DropdownMenuContextValue['triggerRef'], DropdownMenuNavigation>();

export const useDropdownMenuContext = (): DropdownMenuContextValue => {
    const context = useContext(DropdownMenuContext);
    if (!context) {
        throw new Error('DropdownMenu components must be used within a DropdownMenu wrapper');
    }
    return context;
};

export function useDropdownMenuNavigation(triggerRef: DropdownMenuContextValue['triggerRef']): DropdownMenuNavigation {
    const supplied = useContext(DropdownMenuNavigationContext);
    if (supplied) return supplied;
    let navigation = customNavigation.get(triggerRef);
    if (!navigation) {
        navigation = {tree: new MenuTree(), surfaceRef: {current: null}, focusLast: {current: false}};
        customNavigation.set(triggerRef, navigation);
    }
    return navigation;
}
