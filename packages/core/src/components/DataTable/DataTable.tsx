import './DataTable.scss';
import {forwardRef, type ReactElement, type Ref, useCallback, useImperativeHandle, useMemo, useState} from 'react';
import clsx from 'clsx';
import {Table} from '../Table';
import {Select, type SelectOption} from '../Select';
import {Pagination} from '../Pagination';
import {adjacentRow, DEFAULT_PAGE_SIZE, DEFAULT_PAGE_SIZES, deriveRows, positiveInteger} from './data-model.ts';
import {useRowSelection} from './useRowSelection.ts';
import {useRowReorder} from './useRowReorder.ts';
import {DataTableToolbar} from './DataTableToolbar.tsx';
import {DataTableHead} from './DataTableHead.tsx';
import {DataTableBody} from './DataTableBody.tsx';


import type {DataTableProps, DataTableRef, SortDirection} from './DataTable.types.ts';
const DragHandleIcon = () => (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" width="16" height="16">
        <circle cx="9" cy="6" r="1.5"/>
        <circle cx="15" cy="6" r="1.5"/>
        <circle cx="9" cy="12" r="1.5"/>
        <circle cx="15" cy="12" r="1.5"/>
        <circle cx="9" cy="18" r="1.5"/>
        <circle cx="15" cy="18" r="1.5"/>
    </svg>
);


function DataTableInner<T>(
    {
        columns,
        data = [],

        searchable = true,
        searchPlaceholder = 'Search...',
        defaultSearchQuery = '',
        onSearchChange,

        defaultSortColumn,
        defaultSortDirection = 'asc',
        onSortChange,

        pageSizeOptions = DEFAULT_PAGE_SIZES,
        defaultPageSize = DEFAULT_PAGE_SIZE,
        onPageChange,
        onPageSizeChange,
        paginationPosition = 'top',
        paginationInfo = 'full',

        localization,

        loading = false,
        emptyMessage = 'No data available',

        rowKey,
        rowClassName,
        onRowClick,
        onRowContextMenu,

        selectable = false,
        selectedRowKeys,
        defaultSelectedRowKeys = [],
        onSelectionChange,

        onRowReorder,

        variant,
        striped = false,
        hover = true,
        bordered = false,
        borderless = false,
        size,
        stickyToolbar = false,

        className,
        ...props
    }: DataTableProps<T>,
    ref: Ref<DataTableRef>
) {
    const [searchQuery, setSearchQuery] = useState(defaultSearchQuery);
    const [sortColumn, setSortColumn] = useState<string | undefined>(
        defaultSortColumn ?? columns.find(c => c.sortable !== false)?.id
    );
    const [sortDirection, setSortDirection] = useState<SortDirection>(defaultSortDirection);
    const [pageSize, setPageSize] = useState(positiveInteger(defaultPageSize) ?? DEFAULT_PAGE_SIZE);
    const [currentPage, setCurrentPage] = useState(1);

    const {keys: activeSelectedKeys, toggle: toggleSelection, toggleAll: toggleAllSelection} = useRowSelection(selectedRowKeys, defaultSelectedRowKeys, onSelectionChange);

    const {dragIndex, dragOverIndex, onDragStart, onDragOver, onDragLeave, onDrop, onDragEnd} = useRowReorder(onRowReorder);

    const isDragEnabled = Boolean(onRowReorder);

    useImperativeHandle(ref, () => ({
        setSearch: (query: string) => {
            setSearchQuery(query);
            setCurrentPage(1);
            onSearchChange?.(query);
        },
        setPage: (page: number) => {
            setCurrentPage(page);
        },
    }));

    const handleSearch = useCallback((query: string) => {
        setSearchQuery(query);
        setCurrentPage(1);
        onSearchChange?.(query);
    }, [onSearchChange]);

    const handleSort = useCallback((columnId: string) => {
        if (isDragEnabled) return;
        const nextDirection = sortColumn === columnId && sortDirection === 'asc' ? 'desc' : 'asc';
        setSortColumn(columnId);
        setSortDirection(nextDirection);
        setCurrentPage(1);
        onSortChange?.(columnId, nextDirection);
    }, [sortColumn, sortDirection, onSortChange, isDragEnabled]);

    const handlePageSizeChange = useCallback((value: string | number) => {
        const newSize = Number(value);
        setPageSize(newSize);
        setCurrentPage(1);
        onPageSizeChange?.(newSize);
    }, [onPageSizeChange]);

    const handlePageChange = useCallback((page: number) => {
        setCurrentPage(page);
        onPageChange?.(page, pageSize);
    }, [pageSize, onPageChange]);

    const derivedRows = useMemo(() => deriveRows(data, columns, isDragEnabled ? {} : {
        query: searchQuery, sortColumn, sortDirection, page: currentPage, pageSize,
    }), [data, columns, currentPage, isDragEnabled, pageSize, searchQuery, sortColumn, sortDirection]);

    const getRowKey = useCallback((row: T, idx: number): string | number => {
        if (rowKey) return rowKey(row, idx);
        const r = row as Record<string, unknown>;
        if (r.id !== undefined) return `id_${r.id}`;
        return `idx_${idx}`;
    }, [rowKey]);

    const pageSizeSelectOptions: SelectOption[] = useMemo(() =>
            [...new Set([...pageSizeOptions, pageSize])].map(s => ({
                label: String(s),
                value: s,
            })),
        [pageSizeOptions, pageSize]);

    const filteredKeys = useMemo(() => derivedRows.allRows.map((row, idx) => getRowKey(row, derivedRows.sourceIndices[idx])), [derivedRows, getRowKey]);
    const handleSelectAll = (checked: boolean) => toggleAllSelection(filteredKeys, checked);
    const selectedCount = filteredKeys.filter(key => activeSelectedKeys.includes(key)).length;
    const isAllSelected = filteredKeys.length > 0 && selectedCount === filteredKeys.length;
    const isSomeSelected = selectedCount > 0 && !isAllSelected;

    const moveRow = (source: number, direction: -1 | 1) => {
        const destination = adjacentRow(source, direction, data.length);
        if (destination !== null) onRowReorder?.(source, destination);
    };
    const {from: resultsStart, to: resultsEnd, total: totalResults, totalPages, page: activePage} = derivedRows;

    const renderPaginationInfo = () => {
        if (totalResults === 0 || paginationInfo === 'none') return null;

        if (localization?.showingResults) {
            return <div className="data-table-results-info">{localization.showingResults(resultsStart, resultsEnd, totalResults)}</div>;
        }

        if (paginationInfo === 'compact') {
            return (
                <div className="data-table-results-info">
                    {resultsStart}–{resultsEnd} of {totalResults}
                </div>
            );
        }

        const defaultShowingResults = (from: number, to: number, total: number) => (
            <span>Showing <strong>{from}</strong> to <strong>{to}</strong> of <strong>{total}</strong> results</span>
        );

        return (
            <div className="data-table-results-info">
                {defaultShowingResults(resultsStart, resultsEnd, totalResults)}
            </div>
        );
    };

    const renderPaginationControls = () => {
        return (
            <div className="data-table-controls">
                {/* Page size select */}
                <div className="data-table-page-size">
                    <span className="data-table-page-size-label">
                        {localization?.rowsPerPage || 'Rows per page:'}
                    </span>
                    <Select
                        options={pageSizeSelectOptions}
                        value={pageSize}
                        onChange={handlePageSizeChange}
                        aria-label={localization?.rowsPerPage ?? 'Rows per page'}
                        size="sm"
                        variant="default"
                    />
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                    <Pagination
                        variant="compact"
                        currentPage={activePage}
                        totalPages={totalPages}
                        onChange={handlePageChange}
                        size="sm"
                    />
                )}
            </div>
        );
    };

    return (
        <div
            className={clsx(
                'data-table',
                stickyToolbar && 'is-sticky',
                isDragEnabled && 'is-drag-enabled',
                className
            )}
            {...props}
        >
            <DataTableToolbar
                searchable={searchable}
                dragEnabled={isDragEnabled}
                searchPlaceholder={searchPlaceholder}
                searchQuery={searchQuery}
                onSearch={handleSearch}
                topActions={paginationPosition === 'top' ? <>{renderPaginationInfo()}{renderPaginationControls()}</> : undefined}
                dragInfo={<><DragHandleIcon/><span>Drag rows or use the move buttons</span></>}
            />

            {/* ========== TABLE ========== */}
            <div className="data-table-container">
                <Table
                    aria-busy={loading || undefined}
                    variant={variant}
                    striped={!isDragEnabled && striped}
                    hover={hover}
                    bordered={bordered}
                    borderless={borderless}
                    size={size}
                >
                    <DataTableHead
                        columns={columns}
                        dragEnabled={isDragEnabled}
                        selectable={selectable}
                        allSelected={isAllSelected}
                        someSelected={isSomeSelected}
                        selectionDisabled={loading || filteredKeys.length === 0}
                        sortColumn={sortColumn}
                        sortDirection={sortDirection}
                        onSort={handleSort}
                        onSelectAll={handleSelectAll}
                    />
                    <DataTableBody
                        columns={columns}
                        rows={derivedRows.rows}
                        loading={loading}
                        emptyMessage={emptyMessage}
                        dragEnabled={isDragEnabled}
                        selectable={selectable}
                        selectedKeys={activeSelectedKeys}
                        rowOffset={Math.max(0, resultsStart - 1)}
                        sourceIndices={derivedRows.sourceIndices}
                        draggedIndex={dragIndex}
                        dragOverIndex={dragOverIndex}
                        getRowKey={getRowKey}
                        rowClassName={rowClassName}
                        onRowClick={onRowClick}
                        onRowContextMenu={onRowContextMenu}
                        onToggleSelection={toggleSelection}
                        onMoveRow={moveRow}
                        onDragStart={onDragStart}
                        onDragOver={onDragOver}
                        onDragLeave={onDragLeave}
                        onDrop={onDrop}
                        onDragEnd={onDragEnd}
                    />
                </Table>
            </div>

            {/* ========== FOOTER ========== */}
            {!isDragEnabled && paginationPosition === 'bottom' && (
                <div className="data-table-footer">
                    {renderPaginationInfo()}
                    <div className="data-table-footer-controls">
                        {renderPaginationControls()}
                    </div>
                </div>
            )}
        </div>
    );
}


export const DataTable = forwardRef(DataTableInner) as <T>(
    props: DataTableProps<T> & { ref?: Ref<DataTableRef> }
) => ReactElement;

(DataTable as { displayName?: string }).displayName = 'DataTable';


export type {DataTableColumn, DataTableProps, DataTableRef, SortDirection} from './DataTable.types.ts';

