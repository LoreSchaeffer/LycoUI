import './Checkbox.scss';
import {forwardRef, type InputHTMLAttributes, memo, type ReactNode, useId, useImperativeHandle, useLayoutEffect, useRef} from 'react';
import clsx from 'clsx';
import type {FullVariant, SizeVariant} from "../../types/types.ts";
import {onCheckboxReset} from './checkbox-state';

/**
 * CheckboxProps.
 */
export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
    /**
     * The label text or ReactNode to display next to the checkbox.
     */
    label?: ReactNode;

    /**
     * The semantic color variant of the checkbox.
     * @default 'primary'
     */
    variant?: FullVariant | 'default';

    /**
     * The size of the checkbox.
     * @default 'md'
     */
    size?: SizeVariant;

    /**
     * Whether the checkbox displays a mixed state. The checked value still controls form submission.
     */
    indeterminate?: boolean;
}

/**
 * Checkbox component.
 */
export const Checkbox = memo(forwardRef<HTMLInputElement, CheckboxProps>((
    {
        label,
        variant = 'primary',
        size = 'md',
        className,
        disabled,
        id,
        style,
        indeterminate,
        ...props
    }, ref) => {

    const generatedId = useId();
    const inputId = id ?? generatedId;
    const isColored = variant !== 'default';
    const inputRef = useRef<HTMLInputElement>(null);
    const managedMixedState = useRef(indeterminate !== undefined);
    useLayoutEffect(() => {
        const input = inputRef.current;
        if (!input || (!managedMixedState.current && indeterminate === undefined)) return;
        input.indeterminate = indeterminate ?? false;
        managedMixedState.current = indeterminate !== undefined;
        if (indeterminate !== undefined) return onCheckboxReset(input, () => indeterminate);
    }, [indeterminate]);
    useImperativeHandle(ref, () => inputRef.current!, []);

    return (
        <label
            htmlFor={inputId}
            className={clsx(
                'checkbox',
                isColored && `checkbox-${variant}`,
                disabled && 'is-disabled',
                size !== 'md' && `checkbox-${size}`,
                className
            )}
            style={style}
        >
            <input
                ref={inputRef}
                type="checkbox"
                id={inputId}
                disabled={disabled}
                className="checkbox-input"
                {...props}
            />
            <span className="checkbox-control" aria-hidden="true"/>
            {label && <span className="checkbox-label">{label}</span>}
        </label>
    );
}));

Checkbox.displayName = 'Checkbox';



