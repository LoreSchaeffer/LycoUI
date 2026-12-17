import './Accordion.scss';
import React, {createContext, type CSSProperties, forwardRef, useCallback, useContext, useId, useLayoutEffect, useMemo, useRef, useState} from 'react';
import clsx from 'clsx';
import type {FullVariant} from '../../types/types';
import {manageAccordionPanel} from './accordion-panel';

interface AccordionContextValue {
    activeKeys: string[];
    toggleKey: (key: string) => void;
    variant: FullVariant;
}

const AccordionContext = createContext<AccordionContextValue | null>(null);

/**
 * Props for the Accordion component.
 */
export interface AccordionProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onChange'> {
    /** The contextual variant of the accordion */
    variant?: FullVariant;
    /** Whether the accordion should be rendered flush (without borders) */
    flush?: boolean;
    /** Whether multiple items can be open at the same time */
    allowMultiple?: boolean;
    /** The keys of the initially opened items (uncontrolled) */
    defaultActiveKeys?: string[];
    /** The keys of the opened items (controlled) */
    activeKeys?: string[];
    /** Callback fired when an item is toggled */
    onChange?: (keys: string[]) => void;
}

/**
 * Accordion component for displaying collapsible content panels.
 */
export const Accordion = forwardRef<HTMLDivElement, AccordionProps>((
    {
        className,
        variant = 'primary',
        flush = false,
        allowMultiple = false,
        defaultActiveKeys = [],
        activeKeys: controlledKeys,
        onChange,
        children,
        style,
        ...props
    },
    ref
) => {
    const [internalKeys, setInternalKeys] = useState<string[]>(defaultActiveKeys);
    const isControlled = controlledKeys !== undefined;
    const currentKeys = isControlled ? controlledKeys : internalKeys;

    const toggleKey = useCallback((key: string) => {
        let newKeys: string[];
        if (allowMultiple) {
            if (currentKeys.includes(key)) {
                newKeys = currentKeys.filter(k => k !== key);
            } else {
                newKeys = [...currentKeys, key];
            }
        } else {
            if (currentKeys.includes(key)) {
                newKeys = [];
            } else {
                newKeys = [key];
            }
        }

        if (!isControlled) {
            setInternalKeys(newKeys);
        }
        onChange?.(newKeys);
    }, [allowMultiple, currentKeys, isControlled, onChange]);

    const contextValue = useMemo(() => ({
        activeKeys: currentKeys,
        toggleKey,
        variant
    }), [currentKeys, toggleKey, variant]);

    return (
        <AccordionContext.Provider value={contextValue}>
            <div
                ref={ref}
                className={clsx(
                    'accordion',
                    flush && 'accordion-flush',
                    className
                )}
                style={{
                    '--accordion-color-base': `var(--${variant}-500, var(--color-${variant}))`,
                    ...style
                } as CSSProperties}
                {...props}
            >
                {children}
            </div>
        </AccordionContext.Provider>
    );
});
Accordion.displayName = 'Accordion';

/**
 * Props for the AccordionItem component.
 */
export interface AccordionItemProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
    /** The title of the accordion item */
    title: React.ReactNode;
    /** The unique key for the item. If not provided, an ID is generated. */
    eventKey?: string;
    /** Whether the item is disabled */
    disabled?: boolean;
}

/**
 * AccordionItem component containing a trigger and a collapsible body.
 */
export const AccordionItem = forwardRef<HTMLDivElement, AccordionItemProps>((
    {
        className,
        title,
        eventKey,
        disabled = false,
        children,
        ...props
    },
    ref
) => {
    const ctx = useContext(AccordionContext);
    if (!ctx) {
        throw new Error('AccordionItem must be used within an Accordion');
    }

    const generatedId = useId();
    const key = eventKey ?? generatedId;
    const headerId = `${key}-header`;
    const collapseId = `${key}-collapse`;

    const isOpen = !disabled && ctx.activeKeys.includes(key);
    const buttonRef = useRef<HTMLButtonElement>(null);
    const panelRef = useRef<HTMLDivElement>(null);
    const panelController = useRef<ReturnType<typeof manageAccordionPanel> | null>(null);
    useLayoutEffect(() => {
        const controller = manageAccordionPanel(panelRef.current!, buttonRef.current!);
        panelController.current = controller;
        return controller.destroy;
    }, []);
    useLayoutEffect(() => panelController.current?.setOpen(isOpen), [isOpen]);

    const handleToggle = useCallback(() => {
        if (!disabled) {
            ctx.toggleKey(key);
        }
    }, [disabled, ctx, key]);

    return (
        <div
            ref={ref}
            className={clsx(
                'accordion-item',
                isOpen && 'is-open',
                disabled && 'is-disabled',
                className
            )}
            {...props}
        >
            <h2 className="accordion-header" id={headerId}>
                <button
                    ref={buttonRef}
                    type="button"
                    className="accordion-button"
                    aria-expanded={isOpen}
                    aria-controls={collapseId}
                    disabled={disabled}
                    onClick={handleToggle}
                >
                    {title}
                    <svg
                        className="accordion-chevron"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                    >
                        <polyline points="6 9 12 15 18 9"/>
                    </svg>
                </button>
            </h2>
            <div
                ref={panelRef}
                className="accordion-collapse"
                id={collapseId}
                aria-labelledby={headerId}
                aria-hidden={!isOpen}
                role="region"
            >
                <div className="accordion-collapse-inner">
                    <div className="accordion-body">
                        {children}
                    </div>
                </div>
            </div>
        </div>
    );
});
AccordionItem.displayName = 'AccordionItem';

