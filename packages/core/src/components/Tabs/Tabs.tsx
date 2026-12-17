import './Tabs.scss';
import React, {createContext, forwardRef, useCallback, useContext, useLayoutEffect, useMemo, useRef, useState} from 'react';
import clsx from 'clsx';
import type {SemanticVariant} from '../../types/types';
import {handleTabListKey, tabListItems} from './tab-list';

interface TabsContextValue {
    value: string;
    setValue: (key: string) => void;
    normalizeValue: (key: string) => void;
    idPrefix: string;
}

const TabsContext = createContext<TabsContextValue | null>(null);

/**
 * Props for the Tabs component.
 */
export interface TabsProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onChange'> {
    /** The value of the tab that should be active initially (uncontrolled mode) */
    defaultValue?: string;
    /** The value of the tab that is currently active (controlled mode) */
    value?: string;
    /** The color variant for the active tab indicator */
    color?: SemanticVariant;
    /** Callback fired when the active tab changes */
    onChange?: (value: string) => void;
}

/**
 * Tabs component.
 * A UI component for LycoUI.
 */
export const Tabs = forwardRef<HTMLDivElement, TabsProps>((
    {
        className,
        defaultValue = '',
        value: controlledValue,
        color = 'primary',
        onChange,
        children,
        style,
        ...props
    },
    ref
) => {
    const [internalValue, setInternalValue] = useState<string>(defaultValue);
    const isControlled = controlledValue !== undefined;
    const currentValue = isControlled ? controlledValue : internalValue;
    const idPrefix = React.useId();

    const setValue = useCallback((newValue: string) => {
        if (!isControlled) {
            setInternalValue(newValue);
        }
        onChange?.(newValue);
    }, [isControlled, onChange]);
    const normalizeValue = useCallback((newValue: string) => {
        if (!isControlled) setInternalValue(newValue);
    }, [isControlled]);

    const contextValue = useMemo(() => ({
        value: currentValue,
        setValue,
        normalizeValue,
        idPrefix
    }), [currentValue, setValue, normalizeValue, idPrefix]);

    return (
        <TabsContext.Provider value={contextValue}>
            <div
                ref={ref}
                className={clsx('tabs', color && `tabs-${color}`, className)}
                {...props}
            >
                {children}
            </div>
        </TabsContext.Provider>
    );
});
Tabs.displayName = 'Tabs';

/**
 * Props for the TabsList component.
 */
export interface TabsListProps extends React.HTMLAttributes<HTMLDivElement> {
}

/**
 * TabsList component.
 * A UI component for LycoUI.
 */
export const TabsList = forwardRef<HTMLDivElement, TabsListProps>((
    {className, onKeyDown, tabIndex = -1, ...props}, ref
) => {
    const ctx = useContext(TabsContext);
    const listRef = useRef<HTMLDivElement | null>(null);
    const attachRef = useCallback((list: HTMLDivElement | null) => {
        listRef.current = list;
        if (typeof ref === 'function') return ref(list);
        if (ref) ref.current = list;
    }, [ref]);
    useLayoutEffect(() => {
        const list = listRef.current;
        if (!list || !ctx) return;
        const reconcile = () => {
            const owned = tabListItems(list);
            const selected = owned.find(tab => tab.dataset.lycoTabValue === ctx.value);
            const tabbable = selected ?? owned[0];
            if (!selected && tabbable) ctx.normalizeValue(tabbable.dataset.lycoTabValue!);
            for (const tab of owned) tab.tabIndex = tab === tabbable ? 0 : -1;
        };
        reconcile();
        const Observer = list.ownerDocument.defaultView?.MutationObserver;
        const observer = Observer && new Observer(reconcile);
        observer?.observe(list, {childList: true, subtree: true, attributeFilter: ['disabled', 'aria-disabled', 'data-lyco-tab-value']});
        return () => observer?.disconnect();
    }, [ctx]);

    return (
        <div
            ref={attachRef}
            className={clsx('tabs-list', className)}
            role="tablist"
            tabIndex={tabIndex}
            onKeyDown={(e) => {
                onKeyDown?.(e);
                handleTabListKey(e, e.currentTarget);
            }}
            {...props}
        />
    );
});
TabsList.displayName = 'TabsList';

/**
 * Props for the TabTrigger component.
 */
export interface TabTriggerProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'title'> {
    /** Unique identifier for the tab, matches a TabContent value */
    value: string;
}

/**
 * TabTrigger component.
 * A UI component for LycoUI.
 */
export const TabTrigger = forwardRef<HTMLButtonElement, TabTriggerProps>((
    {className, value, children, disabled, onClick, ...props}, ref
) => {
    const ctx = useContext(TabsContext);
    if (!ctx) throw new Error('TabTrigger must be used within Tabs');

    const isActive = ctx.value === value;
    const isDisabled = disabled || props['aria-disabled'] === true || props['aria-disabled'] === 'true';

    const handleClick = useCallback((e: React.MouseEvent<HTMLButtonElement>) => {
        if (!isDisabled) {
            ctx.setValue(value);
            onClick?.(e);
        }
    }, [isDisabled, ctx, value, onClick]);

    return (
        <button
            ref={ref}
            type="button"
            role="tab"
            id={`${ctx.idPrefix}-tab-${value}`}
            aria-controls={`${ctx.idPrefix}-panel-${value}`}
            aria-selected={isActive}
            disabled={disabled}
            className={clsx('tabs-trigger', isActive && 'is-active', isDisabled && 'is-disabled', className)}
            onClick={handleClick}
            data-lyco-tab-value={value}
            {...props}
            tabIndex={isActive && !isDisabled ? 0 : -1}
        >
            {children}
        </button>
    );
});
TabTrigger.displayName = 'TabTrigger';

/**
 * Props for the TabContent component.
 */
export interface TabContentProps extends React.HTMLAttributes<HTMLDivElement> {
    /** Unique identifier for the tab content, matches a TabTrigger value */
    value: string;
}

/**
 * TabContent component.
 * A UI component for LycoUI.
 */
export const TabContent = forwardRef<HTMLDivElement, TabContentProps>((
    {className, value, children, ...props}, ref
) => {
    const ctx = useContext(TabsContext);
    if (!ctx) throw new Error('TabContent must be used within Tabs');

    const isActive = ctx.value === value;

    return (
        <div
            ref={ref}
            role="tabpanel"
            id={`${ctx.idPrefix}-panel-${value}`}
            aria-labelledby={`${ctx.idPrefix}-tab-${value}`}
            className={clsx('tabs-content', className)}
            data-lyco-tab-value={value}
            hidden={!isActive}
            aria-hidden={!isActive}
            style={{display: isActive ? undefined : 'none', ...props.style}}
            {...props}
        >
            {children}
        </div>
    );
});
TabContent.displayName = 'TabContent';


