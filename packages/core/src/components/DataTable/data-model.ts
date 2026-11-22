export type DataTableSortDirection = 'asc' | 'desc';

export interface DataTableModelColumn<T> {
    id: string;
    sortable?: boolean;
    searchable?: boolean;
    compare?: (a: T, b: T) => number;
    searchValue?: (row: T) => string;
}

export interface DeriveRowsOptions {
    query?: string;
    sortColumn?: string;
    sortDirection?: DataTableSortDirection;
    page?: number;
    pageSize?: number;
}

export interface DerivedRows<T> {
    rows: T[];
    allRows: T[];
    sourceIndices: number[];
    total: number;
    page: number;
    totalPages: number;
    from: number;
    to: number;
}

export const DEFAULT_PAGE_SIZES = [10, 25, 50, 100];
export const DEFAULT_PAGE_SIZE = 25;

export function updateTableSelection<T>(selected: Iterable<T>, affected: Iterable<T>, checked: boolean): T[] {
    const next = new Set(selected);
    for (const row of affected) {
        if (checked) next.add(row);
        else next.delete(row);
    }
    return [...next];
}

export function adjacentRow(index: number, direction: -1 | 1, total: number): number | null {
    const target = index + direction;
    return index >= 0 && index < total && target >= 0 && target < total ? target : null;
}

export function rowMoveDirection(event: {altKey: boolean; key: string}): -1 | 1 | null {
    if (!event.altKey) return null;
    if (event.key === 'ArrowUp') return -1;
    if (event.key === 'ArrowDown') return 1;
    return null;
}

export function normalizeDataTableText(value: unknown): string {
    return String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

function valueFor<T>(row: T, id: string): unknown {
    return (row as Record<string, unknown>)[id];
}

/** A stable, framework-free filter/sort/page pipeline. */
export function deriveRows<T>(rows: readonly T[], columns: readonly DataTableModelColumn<T>[], options: DeriveRowsOptions = {}): DerivedRows<T> {
    const query = normalizeDataTableText(options.query);
    const indexed = rows.map((row, index) => ({row, index}));
    const filtered = query
        ? indexed.filter(({row}) => columns.some((column) => column.searchable !== false && normalizeDataTableText(column.searchValue?.(row) ?? valueFor(row, column.id)).includes(query)))
        : indexed;
    const column = columns.find((candidate) => candidate.id === options.sortColumn && candidate.sortable !== false);
    const direction = options.sortDirection === 'desc' ? -1 : 1;
    if (column) {
        filtered.sort((left, right) => {
            const compared = column.compare ? column.compare(left.row, right.row) : compareValues(valueFor(left.row, column.id), valueFor(right.row, column.id));
            return compared === 0 ? left.index - right.index : compared * direction;
        });
    }
    const allRows = filtered.map(({row}) => row);
    const sourceIndices = filtered.map(({index}) => index);
    const pageSize = positiveInteger(options.pageSize) ?? Math.max(allRows.length, 1);
    const totalPages = Math.max(1, Math.ceil(allRows.length / pageSize));
    const page = Math.min(positiveInteger(options.page) ?? 1, totalPages);
    const from = allRows.length === 0 ? 0 : (page - 1) * pageSize + 1;
    const to = Math.min(page * pageSize, allRows.length);
    return {rows: allRows.slice(from === 0 ? 0 : from - 1, to), allRows, sourceIndices, total: allRows.length, page, totalPages, from, to};
}

export function positiveInteger(value: unknown): number | undefined {
    const number = typeof value === 'number' || typeof value === 'string' ? Number(value) : NaN;
    return Number.isSafeInteger(number) && number > 0 ? number : undefined;
}

function compareValues(left: unknown, right: unknown): number {
    if (left == null && right == null) return 0;
    if (left == null) return 1;
    if (right == null) return -1;
    if (typeof left === 'number' && typeof right === 'number') return left - right;
    return String(left).localeCompare(String(right));
}
