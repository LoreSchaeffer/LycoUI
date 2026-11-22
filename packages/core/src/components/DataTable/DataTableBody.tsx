import type {DragEvent, ReactElement, ReactNode} from 'react';
import clsx from 'clsx';
import {Checkbox} from '../Checkbox';
import {Spinner} from '../Spinner';
import {TableBody as TableBodyRegion, TableCell, TableRow} from '../Table';
import type {DataTableColumn} from './DataTable.types.ts';
import type {RowKey} from './useRowSelection.ts';
import {adjacentRow, rowMoveDirection} from './data-model';

export interface DataTableBodyProps<T> {
    columns: readonly DataTableColumn<T>[];
    rows: readonly T[];
    loading: boolean;
    emptyMessage: string;
    dragEnabled: boolean;
    selectable: boolean;
    selectedKeys: readonly RowKey[];
    rowOffset: number;
    sourceIndices: readonly number[];
    draggedIndex: number | null;
    dragOverIndex: number | null;
    getRowKey: (row: T, index: number) => RowKey;
    rowClassName?: (row: T) => string | undefined;
    onRowClick?: (event: React.MouseEvent, row: T, index: number) => void;
    onRowContextMenu?: (event: React.MouseEvent, row: T, index: number) => void;
    onToggleSelection: (key: RowKey, checked: boolean) => void;
    onMoveRow: (index: number, direction: -1 | 1) => void;
    onDragStart: (event: DragEvent<HTMLTableRowElement>, index: number) => void;
    onDragOver: (event: DragEvent<HTMLTableRowElement>, index: number) => void;
    onDragLeave: () => void;
    onDrop: (event: DragEvent<HTMLTableRowElement>, index: number) => void;
    onDragEnd: () => void;
}

export function DataTableBody<T>({columns, rows, loading, emptyMessage, dragEnabled, selectable, selectedKeys, rowOffset, sourceIndices, draggedIndex, dragOverIndex, getRowKey, rowClassName, onRowClick, onRowContextMenu, onToggleSelection, onMoveRow, onDragStart, onDragOver, onDragLeave, onDrop, onDragEnd}: DataTableBodyProps<T>): ReactElement {
    const columnSpan = Math.max(1, columns.length + Number(dragEnabled) + Number(selectable));
    if (loading || !rows.length) return <TableBodyRegion><TableRow>
        <TableCell colSpan={columnSpan} className="data-table-empty-cell"><div role="status" aria-live="polite">
            {loading ? <><Spinner size="lg" aria-hidden="true" role={undefined}/><span className="visually-hidden">Loading</span></> : emptyMessage}
        </div></TableCell>
    </TableRow></TableBodyRegion>;
    return <TableBodyRegion>{rows.map((row, index) => {
        const absoluteIndex = dragEnabled ? index : rowOffset + index;
        const key = getRowKey(row, sourceIndices[absoluteIndex] ?? absoluteIndex);
        const selected = selectedKeys.includes(key);
        return <TableRow key={key}
            className={clsx(rowClassName?.(row), onRowClick && 'data-table-row-clickable', draggedIndex === absoluteIndex && 'is-dragging', dragOverIndex === absoluteIndex && 'is-drag-over')}
            aria-selected={selectable ? selected : undefined}
            onClick={onRowClick ? event => onRowClick(event, row, absoluteIndex) : undefined}
            onContextMenu={onRowContextMenu ? event => onRowContextMenu(event, row, absoluteIndex) : undefined}
            draggable={dragEnabled}
            onKeyDown={dragEnabled ? event => {
                if (event.target !== event.currentTarget && !(event.target as Element).closest('.data-table-reorder-button')) return;
                const direction = rowMoveDirection(event);
                if (direction === null) return;
                event.preventDefault();
                onMoveRow(absoluteIndex, direction);
            } : undefined}
            onDragStart={dragEnabled ? event => onDragStart(event as DragEvent<HTMLTableRowElement>, absoluteIndex) : undefined}
            onDragOver={dragEnabled ? event => onDragOver(event as DragEvent<HTMLTableRowElement>, absoluteIndex) : undefined}
            onDragLeave={dragEnabled ? onDragLeave : undefined}
            onDrop={dragEnabled ? event => onDrop(event as DragEvent<HTMLTableRowElement>, absoluteIndex) : undefined}
            onDragEnd={dragEnabled ? onDragEnd : undefined}>
            {dragEnabled && <TableCell className="data-table-drag-cell">
                <div className="data-table-reorder-controls">
                    {([-1, 1] as const).map(direction => <button
                        key={direction} type="button" className="data-table-reorder-button"
                        aria-label={`Move row ${index + 1} ${direction === -1 ? 'up' : 'down'}`}
                        aria-disabled={adjacentRow(index, direction, rows.length) === null}
                        onClick={event => {event.stopPropagation(); onMoveRow(absoluteIndex, direction);}}>
                        {direction === -1 ? '↑' : '↓'}
                    </button>)}
                </div>
            </TableCell>}
            {selectable && <TableCell className="data-table-select-cell" onClick={(event) => event.stopPropagation()}><Checkbox checked={selected} onChange={(event) => onToggleSelection(key, event.target.checked)} aria-label={`Select row ${String(key)}`}/></TableCell>}
            {columns.map((column) => <TableCell key={`${key}_${column.id}`}>{column.render ? column.render(row, absoluteIndex) : valueFor(row, column.id) as ReactNode}</TableCell>)}
        </TableRow>;
    })}</TableBodyRegion>;
}

function valueFor<T>(row: T, id: string): unknown {
    return (row as Record<string, unknown>)[id];
}

