import {useMemo} from 'react';
import type {SelectOption} from './Select';
import {filterSelectOptions} from './select-model';

export function useSelectState(options: SelectOption[], query: string, searchable: boolean, isOpen: boolean) {
    const allOptions = useMemo(() => options.map((option, index) => ({...option, id: String(index)})), [options]);
    const visibleOptions = useMemo(() => searchable && isOpen ? filterSelectOptions(allOptions, query) : allOptions,
        [allOptions, isOpen, query, searchable]);
    return {allOptions, visibleOptions};
}
