import {DEFAULT_PAGE_SIZE, DEFAULT_PAGE_SIZES, positiveInteger, type DataTableSortDirection} from './data-model';

interface DataTableSettingsOptions {
    pageSize?: number;
    pageSizeOptions?: number[];
    defaultPage?: number;
    defaultSearchQuery?: string;
    defaultSortColumn?: string;
    defaultSortDirection?: DataTableSortDirection;
    persistKey?: string;
}

interface DataTableState {
    query: string;
    sortColumn?: string;
    sortDirection: DataTableSortDirection;
    page: number;
    pageSize: number;
}

function readState(table: HTMLTableElement, key: string | undefined): Partial<DataTableState> {
    if (!key) return {};
    try {
        const raw = table.ownerDocument.defaultView?.localStorage.getItem(key);
        const stored: unknown = raw ? JSON.parse(raw) : null;
        if (!stored || typeof stored !== 'object') return {};
        const data = stored as Partial<DataTableState>;
        return {
            query: typeof data.query === 'string' ? data.query : undefined,
            sortColumn: typeof data.sortColumn === 'string' ? data.sortColumn : undefined,
            sortDirection: sortDirection(data.sortDirection),
            page: positiveInteger(data.page),
            pageSize: positiveInteger(data.pageSize),
        };
    } catch {
        return {};
    }
}

function sortDirection(value: unknown): DataTableSortDirection | undefined {
    return value === 'asc' || value === 'desc' ? value : undefined;
}

export function dataTableSettings(table: HTMLTableElement, options: DataTableSettingsOptions) {
    const data = table.dataset;
    const persistKey = options.persistKey ?? data.persistKey;
    const storageKey = persistKey ? `lyco:datatable:${persistKey}` : undefined;
    const saved = readState(table, storageKey);
    const state: DataTableState = {
        query: options.defaultSearchQuery ?? saved.query ?? data.search ?? '',
        sortColumn: options.defaultSortColumn ?? saved.sortColumn ?? data.sortColumn,
        sortDirection: options.defaultSortDirection ?? saved.sortDirection ?? sortDirection(data.sortDirection) ?? 'asc',
        pageSize: positiveInteger(options.pageSize) ?? saved.pageSize ?? positiveInteger(data.pageSize) ?? DEFAULT_PAGE_SIZE,
        page: 1,
    };
    const sameView = (saved.pageSize === undefined || saved.pageSize === state.pageSize) &&
        (saved.query === undefined || saved.query === state.query) &&
        (saved.sortColumn === undefined || saved.sortColumn === state.sortColumn) &&
        (saved.sortDirection === undefined || saved.sortDirection === state.sortDirection);
    state.page = positiveInteger(options.defaultPage) ?? (sameView ? saved.page : 1) ?? positiveInteger(data.page) ?? 1;
    const candidates = options.pageSizeOptions ?? data.pageSizeOptions?.split(',') ?? DEFAULT_PAGE_SIZES;
    const pageSizes = candidates.map(positiveInteger).filter((size): size is number => size !== undefined);
    return {
        state,
        pageSizes: [...new Set([...pageSizes, state.pageSize])].sort((left, right) => left - right),
        persist() {
            if (!storageKey) return;
            try {
                table.ownerDocument.defaultView?.localStorage.setItem(storageKey, JSON.stringify(state));
            } catch {
                // Storage may be unavailable for an otherwise usable table.
            }
        },
    };
}
