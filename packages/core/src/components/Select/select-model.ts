export interface SelectModelOption {
    id: string;
    label?: string;
    value?: string | number;
    disabled?: boolean;
    isSpacer?: boolean;
}

export const SELECT_CHEVRON_POINTS = '15 18 9 12 15 6';

export function isSelectableOption<T extends SelectModelOption>(option: T | undefined): option is T & {value: string | number} {
    return option?.value !== undefined && !option.disabled && !option.isSpacer;
}

export function selectOptionLabel(option: SelectModelOption | undefined): string {
    return option?.label || String(option?.value ?? '');
}

export function filterSelectOptions<T extends SelectModelOption>(options: T[], query: string): T[] {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return options;
    return options.filter(option => option.isSpacer || selectOptionLabel(option).toLowerCase().includes(normalized));
}

export function findSelectableOption(options: SelectModelOption[], start: number, direction: 1 | -1, includeStart = false): number {
    const from = start < 0 ? (direction === 1 ? 0 : options.length - 1) : includeStart ? start : start + direction;
    for (let index = from; index >= 0 && index < options.length; index += direction) {
        if (isSelectableOption(options[index])) return index;
    }
    return isSelectableOption(options[start]) ? start : -1;
}

export type SelectValidator = (value: string) => string | null | undefined;

export function resolveSelectDraft<T extends SelectModelOption>(
    options: T[],
    draft: string,
    allowCustomValues: boolean,
    validate?: SelectValidator,
): {option: T} | {value: string} | {error: string} | null {
    const option = options.find(candidate => isSelectableOption(candidate) &&
        (selectOptionLabel(candidate) === draft || String(candidate.value) === draft));
    if (option) return {option};
    if (!allowCustomValues) return null;
    if (!draft.trim()) return {value: ''};
    const error = validate?.(draft);
    return error ? {error} : {value: draft};
}
