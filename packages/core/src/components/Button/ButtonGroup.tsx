import './ButtonGroup.scss';
import {forwardRef, type HTMLAttributes, type ReactNode} from 'react';
import clsx from 'clsx';
import type {Orientation} from "../../types/types.ts";

/**
 * ButtonGroupProps.
 */
export interface ButtonGroupProps extends HTMLAttributes<HTMLDivElement> {
    children: ReactNode;
    orientation?: Orientation;
    /** Stack a horizontal group on small screens. */
    responsive?: boolean;
}

/**
 * ButtonGroup component.
 */
export const ButtonGroup = forwardRef<HTMLDivElement, ButtonGroupProps>((
    {
        children,
        orientation = 'horizontal',
        responsive = false,
        className,
        ...props
    }, ref) => {

    return (
        <div
            ref={ref}
            role="group"
            className={clsx(
                orientation === 'vertical' ? 'btn-group-vertical' : 'btn-group',
                responsive && orientation === 'horizontal' && 'btn-group-responsive',
                className
            )}
            {...props}
        >
            {children}
        </div>
    );
});

ButtonGroup.displayName = 'ButtonGroup';
