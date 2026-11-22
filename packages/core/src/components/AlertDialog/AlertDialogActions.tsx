import React from 'react';
import clsx from 'clsx';
import {useAlertDialogContext} from './AlertDialogContext';
import {useComposedDialogRefs} from './useComposedDialogRefs';

export interface AlertDialogActionProps extends React.ButtonHTMLAttributes<HTMLButtonElement> { asChild?: boolean; }

const DialogAction = React.forwardRef<HTMLButtonElement, AlertDialogActionProps>(({
    asChild = false, children, onClick, className, style, autoFocus, type, ...props
}, ref) => {
    const {setIsOpen} = useAlertDialogContext();
    const child = asChild && React.isValidElement<React.ComponentPropsWithRef<'button'>>(children) && children.type !== React.Fragment
        ? children
        : null;
    const buttonRef = useComposedDialogRefs(ref, child?.props.ref);

    const focusOnOpen = autoFocus ?? child?.props.autoFocus;
    const buttonProps = {
        ...props,
        ref: buttonRef,
        type: type ?? child?.props.type ?? 'button',
        className: clsx(child?.props.className, className) || undefined,
        style: {...child?.props.style, ...style},
        autoFocus: focusOnOpen,
        'data-lyco-initial-focus': focusOnOpen ? '' : undefined,
        onClick: (event: React.MouseEvent<HTMLButtonElement>) => {
            child?.props.onClick?.(event);
            onClick?.(event);
            if (!event.defaultPrevented) setIsOpen(false);
        },
    };
    return child ? React.cloneElement(child, buttonProps) : <button {...buttonProps}>{children}</button>;
});
DialogAction.displayName = 'AlertDialogAction';
export const AlertDialogAction = DialogAction;
export const AlertDialogCancel = React.forwardRef<HTMLButtonElement, AlertDialogActionProps>((props, ref) => <DialogAction {...props} ref={ref} autoFocus={props.autoFocus ?? true}/>);
AlertDialogCancel.displayName = 'AlertDialogCancel';
