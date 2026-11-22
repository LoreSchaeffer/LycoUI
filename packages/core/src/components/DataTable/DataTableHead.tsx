import type {ReactElement} from 'react';
import clsx from 'clsx';
import {Checkbox} from '../Checkbox';
import {TableCell, TableHead as TableHeadRegion, TableRow} from '../Table';
import type {DataTableColumn, SortDirection} from './DataTable.types.ts';

function SortIcon({sorted, direction}: {sorted: boolean; direction: SortDirection}): ReactElement {
    if (!sorted) return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{opacity: 0.35}}><polyline points="8 6 12 2 16 6"/><polyline points="8 18 12 22 16 18"/></svg>;
    return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><polyline points={direction === 'asc' ? '18 15 12 9 6 15' : '6 9 12 15 18 9'}/></svg>;
}

export interface DataTableHeadProps<T> {
    columns: readonly DataTableColumn<T>[];
    dragEnabled: boolean;
    selectable: boolean;
    allSelected: boolean;
    someSelected: boolean;
    selectionDisabled: boolean;
    sortColumn?: string;
    sortDirection: SortDirection;
    onSort: (columnId: string) => void;
    onSelectAll: (checked: boolean) => void;
}

export function DataTableHead<T>({columns, dragEnabled, selectable, allSelected, someSelected, selectionDisabled, sortColumn, sortDirection, onSort, onSelectAll}: DataTableHeadProps<T>): ReactElement {
    return <TableHeadRegion><TableRow>
        {dragEnabled && <TableCell isHeader className="data-table-drag-header" aria-label="Reorder rows"/>}
        {selectable && <TableCell isHeader className="data-table-select-cell"><Checkbox checked={allSelected} indeterminate={someSelected} disabled={selectionDisabled} onChange={(event) => onSelectAll(event.target.checked)} aria-label="Select all rows"/></TableCell>}
        {columns.map((column) => {
            const sortable = !dragEnabled && column.sortable !== false;
            const sorted = sortable && sortColumn === column.id;
            return <TableCell key={column.id} isHeader className={clsx('data-table-th', sortable && 'data-table-th-sortable', sorted && 'data-table-th-sorted')} style={column.minWidth ? {minWidth: column.minWidth} : undefined} aria-sort={sorted ? (sortDirection === 'asc' ? 'ascending' : 'descending') : undefined}>
                {sortable ? <button type="button" className="data-table-th-content data-table-sort-button" onClick={() => onSort(column.id)}>
                    <span>{column.header}</span>
                    <span className="data-table-sort-icon"><SortIcon sorted={sorted} direction={sortDirection}/></span>
                </button> : <span className="data-table-th-content">{column.header}</span>}
            </TableCell>;
        })}
    </TableRow></TableHeadRegion>;
}

