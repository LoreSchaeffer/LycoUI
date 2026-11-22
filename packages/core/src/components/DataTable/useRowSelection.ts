import {useCallback, useState} from 'react';
import {updateTableSelection} from './data-model';

export type RowKey = string | number;

export function useRowSelection(controlledKeys: readonly RowKey[] | undefined, defaultKeys: readonly RowKey[], onChange?: (keys: RowKey[]) => void) {
    const [uncontrolledKeys, setUncontrolledKeys] = useState<RowKey[]>([...defaultKeys]);
    const keys = controlledKeys ?? uncontrolledKeys;
    const commit = useCallback((next: RowKey[]) => {
        if (controlledKeys === undefined) setUncontrolledKeys(next);
        onChange?.(next);
    }, [controlledKeys, onChange]);
    const toggleAll = useCallback((available: readonly RowKey[], checked: boolean) => commit(updateTableSelection(keys, available, checked)), [commit, keys]);
    const toggle = useCallback((key: RowKey, checked: boolean) => toggleAll([key], checked), [toggleAll]);
    return {keys, toggle, toggleAll};
}
