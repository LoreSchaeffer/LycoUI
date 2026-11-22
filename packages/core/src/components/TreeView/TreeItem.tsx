import React, {forwardRef, useCallback, useContext, useId, useLayoutEffect, useRef, useState} from 'react';
import clsx from 'clsx';
import {TreeContext} from './TreeView';

/**
 * Props for the TreeItem component.
 */
export interface TreeItemProps extends Omit<React.LiHTMLAttributes<HTMLLIElement>, 'id' | 'onSelect' | 'onToggle'> {
    /** Unique identifier for the item */
    id: string;
    /** The label to display */
    label: React.ReactNode;
    /** Optional custom icon. If undefined, a default chevron is used if it has children. */
    icon?: React.ReactNode;
    /** Whether the item is expanded by default (uncontrolled) */
    defaultExpanded?: boolean;
    /** Whether the item is currently expanded (controlled) */
    expanded?: boolean;
    /** Callback fired when expansion state changes */
    onToggle?: (expanded: boolean) => void;
    /** Nested TreeItem components */
    children?: React.ReactNode;
}

const DefaultChevron = () => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
        <path d="M10 6L8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6-6-6z"/>
    </svg>
);

/**
 * TreeItem component.
 * A UI component for LycoUI.
 */
export const TreeItem = forwardRef<HTMLLIElement, TreeItemProps>(
    (
        {
            id,
            label,
            icon,
            defaultExpanded = false,
            expanded,
            onToggle,
            children,
            className,
            ...props
        },
        ref
    ) => {
        const {selectedId, onSelect, registerExpander} = useContext(TreeContext);
        const itemRef = useRef<HTMLLIElement>(null);
        const labelId = useId();
        const setRefs = useCallback((node: HTMLLIElement | null) => {
            itemRef.current = node;
            if (typeof ref === 'function') return ref(node);
            if (ref) ref.current = node;
        }, [ref]);

        const [isExpandedInternal, setIsExpandedInternal] = useState(defaultExpanded);
        const isExpanded = expanded !== undefined ? expanded : isExpandedInternal;
        const isSelected = selectedId === id;

        const hasChildren = React.Children.count(children) > 0;

        const setExpanded = useCallback((open: boolean) => {
            if (!hasChildren || open === isExpanded) return;
            if (expanded === undefined) setIsExpandedInternal(open);
            onToggle?.(open);
        }, [expanded, hasChildren, isExpanded, onToggle]);

        useLayoutEffect(() => {
            const item = itemRef.current;
            if (item && hasChildren) return registerExpander?.(item, setExpanded);
        }, [hasChildren, registerExpander, setExpanded]);

        return (
            <li
                ref={setRefs}
                className={clsx('treeview-item', className)}
                role="treeitem"
                aria-expanded={hasChildren ? isExpanded : undefined}
                aria-selected={isSelected}
                aria-labelledby={props['aria-label'] ? undefined : labelId}
                tabIndex={-1} // Handled by TreeView roving tabindex
                id={id}
                {...props}
            >
                <div
                    className={clsx('treeview-item-content', {'is-selected': isSelected})}
                    onClick={event => {
                        event.stopPropagation();
                        itemRef.current?.focus();
                        setExpanded(!isExpanded);
                        onSelect?.(id);
                    }}
                >
                    <span className={clsx('treeview-icon', {'treeview-icon-chevron': !icon && hasChildren})} aria-hidden="true">
                        {icon ? icon : (hasChildren ? <DefaultChevron/> : null)}
                    </span>
                    <span className="treeview-label" id={labelId}>{label}</span>
                </div>
                {hasChildren && (
                    <ul className="treeview-group" role="group" hidden={!isExpanded}>
                        {children}
                    </ul>
                )}
            </li>
        );
    }
);

TreeItem.displayName = 'TreeItem';


