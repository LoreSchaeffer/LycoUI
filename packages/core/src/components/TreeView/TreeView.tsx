import {createContext, forwardRef, useCallback, useLayoutEffect, useRef, useState, type HTMLAttributes} from 'react';
import clsx from 'clsx';
import './TreeView.scss';
import {TreeNavigation, treeRow} from './tree-navigation';

export interface TreeViewProps extends Omit<HTMLAttributes<HTMLUListElement>, 'onSelect'> {
    /** ID of the selected item (controlled). */
    selectedId?: string;
    /** Initially selected item when selection is uncontrolled. */
    defaultSelectedId?: string;
    /** Callback fired when an item is activated. */
    onSelect?: (id: string) => void;
}

interface TreeContextType {
    selectedId?: string;
    onSelect?: (id: string) => void;
    registerExpander?: (item: HTMLElement, expand: (open: boolean) => void) => () => void;
}

export const TreeContext = createContext<TreeContextType>({});

export const TreeView = forwardRef<HTMLUListElement, TreeViewProps>(
    ({className, selectedId, defaultSelectedId, onSelect, onKeyDown, children, ...props}, forwardedRef) => {
        const localRef = useRef<HTMLUListElement>(null);
        const navigation = useRef<TreeNavigation>(null);
        const expanders = useRef(new WeakMap<HTMLElement, (isOpen: boolean) => void>());
        const [internalSelection, setInternalSelection] = useState(defaultSelectedId);
        const selection = selectedId ?? internalSelection;

        const setRefs = useCallback((node: HTMLUListElement | null) => {
            localRef.current = node;
            if (typeof forwardedRef === 'function') return forwardedRef(node);
            if (forwardedRef) forwardedRef.current = node;
        }, [forwardedRef]);

        const registerExpander = useCallback((item: HTMLElement, expand: (open: boolean) => void) => {
            expanders.current.set(item, expand);
            return () => { expanders.current.delete(item); };
        }, []);

        useLayoutEffect(() => {
            const tree = localRef.current;
            if (!tree) return;
            const instance = new TreeNavigation(tree, {
                activate: item => treeRow(item)?.click(),
                expand: (item, open) => expanders.current.get(item)?.(open),
            });
            navigation.current = instance;
            return () => {
                navigation.current = null;
                instance.destroy();
            };
        }, []);

        useLayoutEffect(() => navigation.current?.sync(), [selection]);

        const select = (id: string) => {
            if (selectedId === undefined) setInternalSelection(id);
            onSelect?.(id);
        };

        return (
            <TreeContext.Provider value={{selectedId: selection, onSelect: select, registerExpander}}>
                <ul
                    {...props}
                    ref={setRefs}
                    className={clsx('treeview', className)}
                    role="tree"
                    data-lyco-react
                    onKeyDown={event => {
                        onKeyDown?.(event);
                        navigation.current?.keyDown(event);
                    }}
                >
                    {children}
                </ul>
            </TreeContext.Provider>
        );
    },
);

TreeView.displayName = 'TreeView';
