import values from './tokens/breakpoints.module.scss';

export type Breakpoint = 'sm' | 'md' | 'lg' | 'xl' | 'xxl';

export const breakpoints: Readonly<Record<Breakpoint, string>> = Object.freeze({
    sm: values.sm,
    md: values.md,
    lg: values.lg,
    xl: values.xl,
    xxl: values.xxl,
});
