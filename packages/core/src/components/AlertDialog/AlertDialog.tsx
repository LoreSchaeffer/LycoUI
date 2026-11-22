import React from 'react';
import clsx from 'clsx';
import {Modal} from '../Modal';
import {AlertDialogAction, AlertDialogCancel, type AlertDialogActionProps} from './AlertDialogActions';
import {AlertDialogProvider, useAlertDialogContext, type AlertDialogProviderProps} from './AlertDialogContext';
import {useComposedDialogRefs} from './useComposedDialogRefs';

export interface AlertDialogProps extends AlertDialogProviderProps {}
export const AlertDialog = AlertDialogProvider;

export interface AlertDialogTriggerProps extends React.ButtonHTMLAttributes<HTMLButtonElement> { children: React.ReactElement; asChild?: boolean; }
type TriggerSlotProps = React.HTMLAttributes<HTMLElement> & React.RefAttributes<HTMLElement> & Pick<AlertDialogTriggerProps, 'type'>;

export const AlertDialogTrigger = React.forwardRef<HTMLElement, AlertDialogTriggerProps>(({children, asChild = false, onClick, type, className, style, ...props}, ref) => {
    const {setIsOpen} = useAlertDialogContext();
    const child = asChild && React.isValidElement<TriggerSlotProps>(children) && children.type !== React.Fragment ? children : null;
    const triggerRef = useComposedDialogRefs(ref, child?.props.ref);
    const handleClick = (event: React.MouseEvent<HTMLElement>) => {
        child?.props.onClick?.(event);
        onClick?.(event as React.MouseEvent<HTMLButtonElement>);
        if (event.defaultPrevented) return;
        event.currentTarget.focus();
        setIsOpen(true);
    };
    if (child) {
        const defaultType = typeof child.type === 'string' && child.type !== 'button' ? undefined : 'button';
        return React.cloneElement(child, {
            ...props,
            type: type ?? child.props.type ?? defaultType,
            className: clsx(child.props.className, className) || undefined,
            style: {...child.props.style, ...style},
            onClick: handleClick,
            ref: triggerRef,
        });
    }
    return <button {...props} type={type ?? 'button'} className={className} style={style} ref={ref as React.Ref<HTMLButtonElement>} onClick={handleClick}>{children}</button>;
});
AlertDialogTrigger.displayName = 'AlertDialogTrigger';

export interface AlertDialogContentProps extends Pick<React.AriaAttributes, 'aria-label' | 'aria-labelledby' | 'aria-describedby'> {
    children: React.ReactNode;
    className?: string;
    size?: 'sm' | 'md' | 'lg' | 'xl';
}
export const AlertDialogContent = React.forwardRef<HTMLDialogElement, AlertDialogContentProps>(({children, className = '', size = 'md', ...aria}, ref) => {
    const {isOpen, setIsOpen} = useAlertDialogContext();
    return <Modal {...aria} isOpen={isOpen} onClose={() => setIsOpen(false)} closeOnOverlayClick={false} closeOnEscape={false} role="alertdialog" size={size} className={className} ref={ref}>{children}</Modal>;
});
AlertDialogContent.displayName = 'AlertDialogContent';
export const AlertDialogHeader = Modal.Header;
export const AlertDialogTitle = Modal.Title;
export const AlertDialogBody = Modal.Body;
export const AlertDialogFooter = Modal.Footer;
export {AlertDialogAction, AlertDialogCancel, type AlertDialogActionProps};
