import {useEffect, useLayoutEffect, useRef, useState} from 'react';
import {normalizePageEdit} from './pagination-model';

export function usePageEditor(currentPage: number, totalPages: number, onChange: (page: number) => void) {
    const [isEditing, setIsEditing] = useState(false);
    const [inputValue, setInputValue] = useState(String(currentPage));
    const inputRef = useRef<HTMLInputElement>(null);
    const triggerRef = useRef<HTMLButtonElement>(null);
    const editing = useRef(false);
    const restoreFocus = useRef(false);
    useEffect(() => setInputValue(String(currentPage)), [currentPage]);
    useLayoutEffect(() => {
        if (isEditing) inputRef.current?.focus({preventScroll: true});
        else if (restoreFocus.current) triggerRef.current?.focus({preventScroll: true});
        restoreFocus.current = false;
    }, [isEditing]);
    const start = () => {
        editing.current = true;
        setIsEditing(true);
    };
    const finish = (commit: boolean, fromKeyboard = false) => {
        if (!editing.current) return;
        editing.current = false;
        restoreFocus.current = fromKeyboard;
        setIsEditing(false);
        setInputValue(String(currentPage));
        const page = commit ? normalizePageEdit(inputValue, totalPages) : null;
        if (page !== null && page !== currentPage) onChange(page);
    };
    return {isEditing, inputRef, triggerRef, inputValue, setInputValue, start, finish};
}
