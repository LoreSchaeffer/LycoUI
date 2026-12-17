import {type ReactNode} from 'react';
import clsx from 'clsx';
import {usePageEditor} from './usePageEditor';
interface Props {
    currentPage: number;
    totalPages: number;
    disabled: boolean;
    prevIcon: ReactNode;
    nextIcon: ReactNode;
    onChange: (page: number) => void;
}

export const PaginationCompact = ({currentPage, totalPages, disabled, prevIcon, nextIcon, onChange}: Props) => {
    const editor = usePageEditor(currentPage, totalPages, onChange);
    const previousDisabled = disabled || currentPage <= 1;
    const nextDisabled = disabled || currentPage >= totalPages;

    return <>
        <button type="button" className={clsx('pagination-btn pagination-btn-prev', previousDisabled && 'is-disabled')}
                onClick={() => onChange(currentPage - 1)} disabled={previousDisabled} aria-label="Previous page">
            {prevIcon}
        </button>
        <div className="pagination-compact-info">
            {editor.isEditing
                ? <input ref={editor.inputRef} type="number" className="pagination-current-page-input"
                         aria-label="Current page" value={editor.inputValue} min={1} max={totalPages}
                         onChange={event => editor.setInputValue(event.target.value)}
                         onBlur={() => editor.finish(true)}
                         onKeyDown={event => {
                             if (event.key !== 'Enter' && event.key !== 'Escape') return;
                             event.preventDefault();
                             editor.finish(event.key === 'Enter', true);
                         }}/>
                : <button ref={editor.triggerRef} type="button" disabled={disabled}
                          className={clsx('pagination-current-page', disabled && 'is-disabled')}
                          onClick={editor.start} aria-label={`Page ${currentPage} of ${totalPages}. Click to jump to page.`}>
                    {currentPage}
                </button>}
            <span className="pagination-separator" aria-hidden="true">/</span>
            <span className="pagination-total-pages">{totalPages}</span>
        </div>
        <button type="button" className={clsx('pagination-btn pagination-btn-next', nextDisabled && 'is-disabled')}
                onClick={() => onChange(currentPage + 1)} disabled={nextDisabled} aria-label="Next page">
            {nextIcon}
        </button>
    </>;
};

