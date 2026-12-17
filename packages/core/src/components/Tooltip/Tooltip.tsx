import './Tooltip.scss';
import type {ReactElement} from 'react';
import React, {forwardRef, memo, useCallback, useId, useLayoutEffect, useRef, useState} from 'react';
import {createPortal} from 'react-dom';
import clsx from 'clsx';
import {floatingPortalHost, type FloatingPlacement} from '../../interaction/floating-position';
import {attachTooltip, bindTooltipTrigger} from './tooltip-trigger';

export type TooltipPosition = FloatingPlacement;

export interface TooltipProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'content'> {
    /** The content to display inside the tooltip. */
    content: React.ReactNode;
    /** The preferred placement of the tooltip relative to its trigger. */
    position?: TooltipPosition;
    /** The trigger element. */
    children: ReactElement;
    /** The distance in pixels between the tooltip and the trigger. */
    offset?: number;
}

export const Tooltip = memo(forwardRef<HTMLDivElement, TooltipProps>((
    {id, className, content, position = 'top', children, offset = 8, ...props}, ref
) => {
    const [trigger, setTrigger] = useState<HTMLElement | null>(null);
    const generatedId = useId();
    const wrapper = useRef<HTMLDivElement>(null);
    const tooltip = useRef<HTMLDivElement>(null);
    const interaction = useRef<ReturnType<typeof bindTooltipTrigger> | null>(null);

    useLayoutEffect(() => {
        if (!wrapper.current) return;
        const binding = bindTooltipTrigger(wrapper.current, setTrigger);
        interaction.current = binding;
        return () => {
            binding.destroy();
            interaction.current = null;
        };
    }, []);

    useLayoutEffect(() => {
        if (!trigger || !tooltip.current || !interaction.current) return;
        const binding = interaction.current;
        const detach = attachTooltip(trigger, tooltip.current, position, offset, binding.hide);
        const releaseSurface = binding.bindSurface(tooltip.current);
        return () => {
            releaseSurface();
            detach();
        };
    }, [content, id, offset, position, trigger]);

    const attachRef = useCallback((node: HTMLDivElement | null) => {
        tooltip.current = node;
        if (typeof ref === 'function') return ref(node);
        if (ref) ref.current = node;
    }, [ref]);

    return <>
        <div ref={wrapper} className="tooltip-wrapper">{children}</div>
        {trigger && createPortal(
            <div {...props} ref={attachRef} role="tooltip" id={id || `lyco-tooltip-${generatedId}`}
                className={clsx('tooltip-content', className)}>{content}</div>,
            floatingPortalHost(trigger),
        )}
    </>;
}));
Tooltip.displayName = 'Tooltip';
