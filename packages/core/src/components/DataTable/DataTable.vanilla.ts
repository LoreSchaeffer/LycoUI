import {BaseController} from '../../vanilla/BaseController';
import {controllerRegistry} from '../../vanilla/controller-registry';
import {elementsInRoot} from '../../vanilla/scoped-dom';
import {adjacentRow, deriveRows, positiveInteger, rowMoveDirection, updateTableSelection, type DataTableSortDirection, type DerivedRows} from './data-model';
import {renderDataTableRows, type VanillaDataTableColumn} from './DataTableRenderer';
import {dataTableSettings} from './DataTableSettings';

export interface VanillaDataTableOptions<T extends Record<string, unknown>> {
    rows?: T[];
    columns?: VanillaDataTableColumn<T>[];
    pageSize?: number;
    pageSizeOptions?: number[];
    defaultPage?: number;
    persistKey?: string;
    paginationPosition?: 'top' | 'bottom';
    paginationInfo?: 'full' | 'compact' | 'none';
    localization?: {
        rowsPerPage?: string;
        showingResults?: (from: number, to: number, total: number) => string;
    };
    searchable?: boolean;
    searchPlaceholder?: string;
    defaultSearchQuery?: string;
    defaultSortColumn?: string;
    defaultSortDirection?: DataTableSortDirection;
    selectable?: boolean;
    loading?: boolean;
    loadingMessage?: string;
    emptyMessage?: string;
    onSelectionChange?: (rows: T[]) => void;
    reorderable?: boolean;
    onRowReorder?: (sourceIndex: number, destinationIndex: number) => void;
}

interface RowControls {
    check?: HTMLInputElement;
    moves?: HTMLButtonElement[];
}

const INTERACTIVE = 'a[href], button, input, select, textarea, label, summary, [role="button"], [contenteditable]';

function flag(value: string | undefined): boolean {
    return value === '' || value === 'true';
}

function restoreAttributes(element: Element, names: string[]): () => void {
    const original = names.map(name => [name, element.getAttribute(name)] as const);
    return () => {
        original.forEach(([name, value]) => {
            if (value === null) element.removeAttribute(name);
            else element.setAttribute(name, value);
        });
    };
}

function move<T>(rows: T[], source: number, destination: number): void {
    const [row] = rows.splice(source, 1);
    rows.splice(destination, 0, row);
}

export class LycoDataTableController<T extends Record<string, unknown> = Record<string, unknown>> extends BaseController {
    private readonly table: HTMLTableElement;
    private readonly document: Document;
    private readonly body: HTMLTableSectionElement;
    private readonly root: HTMLDivElement;
    private readonly searchInput: HTMLInputElement;
    private readonly previous: HTMLButtonElement;
    private readonly next: HTMLButtonElement;
    private readonly pageInput: HTMLInputElement;
    private readonly pageCount: HTMLSpanElement;
    private readonly resultCount: HTMLDivElement;
    private readonly pagination: HTMLElement;
    private readonly settings: ReturnType<typeof dataTableSettings>;
    private readonly columns: VanillaDataTableColumn<T>[];
    private readonly rows: T[];
    private readonly authoredRows?: HTMLTableRowElement[];
    private readonly headers = new Map<HTMLTableCellElement, {id: string; icon: HTMLSpanElement}>();
    private readonly rendered = new Map<HTMLTableRowElement, number>();
    private readonly controls = new WeakMap<HTMLTableRowElement, RowControls>();
    private readonly selectable: boolean;
    private readonly selectAll?: HTMLInputElement;
    private readonly reorderable: boolean;
    private readonly options: VanillaDataTableOptions<T>;
    private readonly emptyMessage: string;
    private loadingMessage: string;
    private loading: boolean;
    private selected = new Set<T>();
    private result: DerivedRows<T> = deriveRows([], []);
    private dragged?: HTMLTableRowElement;
    private dragOver?: HTMLTableRowElement;

    constructor(table: HTMLTableElement, options: VanillaDataTableOptions<T> = {}) {
        super();
        this.table = table;
        this.document = table.ownerDocument;
        this.options = options;
        this.settings = dataTableSettings(table, options);
        this.selectable = options.selectable ?? flag(table.dataset.selectable);
        this.reorderable = options.reorderable ?? flag(table.dataset.reorderable);
        this.loading = options.loading ?? flag(table.dataset.loading);
        this.loadingMessage = options.loadingMessage ?? table.dataset.loadingMessage ?? 'Loading';
        this.emptyMessage = options.emptyMessage ?? table.dataset.emptyMessage ?? 'No data available';

        const parent = table.parentNode ?? this.document.body;
        const nextSibling = table.nextSibling;
        const originalBody = table.tBodies[0];
        this.body = originalBody ?? table.createTBody();
        const originalRows = [...this.body.childNodes];
        this.addCleanup(() => {
            if (originalBody) this.body.replaceChildren(...originalRows);
            else this.body.remove();
        });
        this.addCleanup(restoreAttributes(table, ['class', 'aria-busy', 'data-search']));
        table.classList.add('table');

        this.columns = options.columns ?? this.readColumns();
        if (!options.rows) {
            this.authoredRows = [...this.body.rows].filter(row => !row.hidden);
            for (const row of this.authoredRows) this.addCleanup(restoreAttributes(row, ['aria-selected', 'draggable', 'tabindex']));
        }
        this.rows = options.rows ? [...options.rows] : this.authoredRows!.map(row =>
            Object.fromEntries([...row.cells].map((cell, index) => [
                this.columns[index]?.id ?? String(index), cell.dataset.value ?? cell.textContent?.trim() ?? '',
            ])) as T
        );

        this.root = this.element('div', this.reorderable ? 'data-table is-drag-enabled' : 'data-table');
        const toolbar = this.element('div', 'data-table-toolbar');
        this.searchInput = this.element('input', 'input input-sm data-table-native-search');
        this.searchInput.type = 'search';
        this.searchInput.placeholder = options.searchPlaceholder ?? table.dataset.searchPlaceholder ?? 'Search...';
        this.searchInput.setAttribute('aria-label', this.searchInput.placeholder);
        const search = this.element('div', 'data-table-search');
        if (!this.reorderable && (options.searchable ?? table.dataset.searchable !== 'false')) {
            search.append(this.searchInput);
            toolbar.append(search);
        }
        this.resultCount = this.element('div', 'data-table-results-info');
        this.previous = this.button('pagination-btn pagination-btn-prev', 'Previous page', '‹');
        this.next = this.button('pagination-btn pagination-btn-next', 'Next page', '›');
        this.pageInput = this.element('input', 'pagination-current-page-input');
        this.pageInput.type = 'number';
        this.pageInput.min = '1';
        this.pageInput.setAttribute('aria-label', 'Current page');
        this.pageCount = this.element('span', 'pagination-total-pages');
        this.pagination = this.element('nav', 'pagination pagination-sm pagination-compact');
        this.pagination.setAttribute('aria-label', 'Pagination');
        let footer: HTMLDivElement | undefined;
        if (!this.reorderable) {
            const actions = this.buildPagination();
            if ((options.paginationPosition ?? table.dataset.paginationPosition) === 'bottom') {
                footer = this.element('div', 'data-table-footer');
                footer.append(actions);
            } else {
                toolbar.append(actions);
            }
        } else {
            const information = this.element('div', 'data-table-drag-info');
            information.textContent = 'Drag rows or use the move buttons';
            toolbar.append(information);
        }

        const container = this.element('div', 'data-table-container');
        if (table.parentNode) parent.insertBefore(this.root, table);
        else parent.appendChild(this.root);
        this.root.append(toolbar, container);
        if (footer) this.root.append(footer);
        container.append(table);
        this.addCleanup(() => {
            parent.insertBefore(table, nextSibling?.parentNode === parent ? nextSibling : null);
            this.root.remove();
        });

        const headerRow = this.prepareHeaders();
        if (this.selectable) {
            const cell = this.headerCell(headerRow, 'data-table-select-cell');
            this.selectAll = this.checkbox(cell, 'Select all rows');
            this.listen(this.selectAll, 'change', () => this.changeSelection(this.result.allRows, this.selectAll!.checked));
        }
        if (this.reorderable) this.headerCell(headerRow, 'data-table-drag-header').setAttribute('aria-label', 'Reorder rows');
        this.listen(this.searchInput, 'input', () => this.setSearch(this.searchInput.value));
        this.listen(this.body, 'click', this.onBodyClick);
        this.listen(this.body, 'change', this.onBodyChange);
        if (this.reorderable) this.bindReorder();
        this.render();
    }

    private element<K extends keyof HTMLElementTagNameMap>(tag: K, className: string): HTMLElementTagNameMap[K] {
        const element = this.document.createElement(tag);
        element.className = className;
        return element;
    }

    private button(className: string, label: string, text: string): HTMLButtonElement {
        const button = this.element('button', className);
        button.type = 'button';
        button.setAttribute('aria-label', label);
        button.textContent = text;
        return button;
    }

    private readColumns(): VanillaDataTableColumn<T>[] {
        const headers = [...this.table.tHead?.rows.item(this.table.tHead.rows.length - 1)?.cells ?? []];
        const ids = this.table.dataset.columns?.split(',').map(id => id.trim()) ?? [];
        const count = Math.max(headers.length, ids.length, this.body.rows[0]?.cells.length ?? 0);
        return Array.from({length: count}, (_, index) => {
            const header = headers[index];
            const id = (header?.dataset.column || ids[index] || String(index)) as keyof T & string;
            return {
                id,
                header: header?.textContent?.trim() || id,
                sortable: header?.dataset.sortable !== 'false',
                searchable: header?.dataset.searchable !== 'false',
                compare: header?.dataset.sortType === 'number' ? (left, right) =>
                    Number(left[id]) - Number(right[id]) : undefined,
            };
        });
    }

    private headerCell(row: HTMLTableRowElement, className: string): HTMLTableCellElement {
        const cell = this.element('th', className);
        cell.scope = 'col';
        row.prepend(cell);
        this.addCleanup(() => cell.remove());
        return cell;
    }

    private prepareHeaders(): HTMLTableRowElement {
        const existing = this.table.tHead;
        const head = existing ?? this.table.createTHead();
        if (!existing) this.addCleanup(() => head.remove());
        const originalRow = head.rows.item(head.rows.length - 1);
        const row = originalRow ?? head.insertRow();
        if (!originalRow) this.addCleanup(() => row.remove());
        const cells = [...row.cells];
        this.columns.forEach((column, index) => {
            const existingCell = cells[index];
            const cell = existingCell ?? this.element('th', '');
            if (!existingCell) {
                cell.textContent = column.header ?? column.id;
                row.append(cell);
                this.addCleanup(() => cell.remove());
            }
            this.addCleanup(restoreAttributes(cell, ['class', 'scope', 'aria-sort']));
            cell.classList.add('data-table-th');
            if (!cell.scope) cell.scope = 'col';
            if (this.reorderable || column.sortable === false) {
                cell.removeAttribute('aria-sort');
                return;
            }
            cell.classList.add('data-table-th-sortable');
            const button = this.element('button', 'data-table-th-content data-table-sort-button');
            button.type = 'button';
            const nodes = [...cell.childNodes];
            if (cell.querySelector(INTERACTIVE)) {
                button.setAttribute('aria-label', `Sort by ${column.header ?? column.id}`);
            } else {
                button.append(...nodes);
            }
            const icon = this.element('span', 'data-table-sort-icon');
            icon.setAttribute('aria-hidden', 'true');
            button.append(icon);
            cell.append(button);
            this.addCleanup(() => cell.replaceChildren(...nodes));
            this.headers.set(cell, {id: column.id, icon});
        });
        this.listen(head, 'click', this.onHeaderClick);
        this.listen(head, 'keydown', this.onHeaderKey);
        return row;
    }

    private buildPagination(): HTMLDivElement {
        const actions = this.element('div', 'data-table-toolbar-actions');
        const controls = this.element('div', 'data-table-controls');
        const sizeLabel = this.element('label', 'data-table-page-size');
        const title = this.element('span', 'data-table-page-size-label');
        title.textContent = this.options.localization?.rowsPerPage ?? this.table.dataset.rowsPerPageLabel ?? 'Rows per page:';
        const size = this.element('select', 'data-table-native-page-size');
        for (const pageSize of this.settings.pageSizes) {
            const option = this.document.createElement('option');
            option.value = String(pageSize);
            option.textContent = String(pageSize);
            size.append(option);
        }
        size.value = String(this.settings.state.pageSize);
        sizeLabel.append(title, size);
        const pageInfo = this.element('div', 'pagination-compact-info');
        const separator = this.element('span', 'pagination-separator');
        separator.textContent = '/';
        separator.setAttribute('aria-hidden', 'true');
        pageInfo.append(this.pageInput, separator, this.pageCount);
        this.pagination.append(this.previous, pageInfo, this.next);
        controls.append(sizeLabel, this.pagination);
        actions.append(this.resultCount, controls);

        this.listen(size, 'change', () => {
            this.settings.state.pageSize = positiveInteger(size.value) ?? this.settings.state.pageSize;
            this.setPage(1);
        });
        this.listen(this.previous, 'click', () => this.setPage(this.result.page - 1));
        this.listen(this.next, 'click', () => this.setPage(this.result.page + 1));
        const commitPage = () => this.setPage(positiveInteger(this.pageInput.value) ?? this.result.page);
        this.listen(this.pageInput, 'change', commitPage);
        this.listen(this.pageInput, 'keydown', event => {
            const key = (event as KeyboardEvent).key;
            if (key === 'Escape') this.pageInput.value = String(this.result.page);
            if (key === 'Enter') {
                event.preventDefault();
                commitPage();
            }
        });
        return actions;
    }

    private checkbox(cell: HTMLTableCellElement, label: string): HTMLInputElement {
        const wrapper = this.element('label', 'checkbox');
        const input = this.element('input', 'checkbox-input');
        input.type = 'checkbox';
        input.setAttribute('aria-label', label);
        const control = this.element('span', 'checkbox-control');
        control.setAttribute('aria-hidden', 'true');
        wrapper.append(input, control);
        cell.append(wrapper);
        return input;
    }

    private onHeaderClick = (event: Event): void => {
        const target = event.target as Element;
        const cell = target.closest<HTMLTableCellElement>('th');
        const header = cell && this.headers.get(cell);
        if (!header || (target.closest(INTERACTIVE) && !target.closest('.data-table-sort-button'))) return;
        this.sort(header.id);
    };

    private onHeaderKey = (event: Event): void => {
        const key = (event as KeyboardEvent).key;
        const cell = event.target as HTMLTableCellElement;
        const header = this.headers.get(cell);
        if (!header || !cell.hasAttribute('tabindex') || (key !== 'Enter' && key !== ' ')) return;
        event.preventDefault();
        this.sort(header.id);
    };

    private sort(id: string): void {
        const state = this.settings.state;
        state.sortDirection = state.sortColumn === id && state.sortDirection === 'asc' ? 'desc' : 'asc';
        state.sortColumn = id;
        state.page = 1;
        this.render();
        this.emit('sort', {column: id, direction: state.sortDirection});
    }

    private emit(name: string, detail: unknown): void {
        const TableEvent = this.document.defaultView?.CustomEvent ?? CustomEvent;
        this.table.dispatchEvent(new TableEvent(`lyco:datatable-${name}`, {bubbles: true, detail}));
    }

    private onBodyClick = (event: Event): void => {
        const target = event.target as Element;
        const row = target.closest<HTMLTableRowElement>('tr');
        const index = row && this.rendered.get(row);
        if (index == null) return;
        const direction = target.closest<HTMLButtonElement>('.data-table-reorder-button')?.dataset.direction;
        if (direction) {
            this.moveAdjacent(index, direction === 'up' ? -1 : 1);
        } else if (this.selectable && !target.closest(INTERACTIVE)) {
            const data = this.rows[index];
            this.changeSelection([data], !this.selected.has(data));
        }
    };

    private onBodyChange = (event: Event): void => {
        const input = event.target as HTMLInputElement;
        const row = input.closest<HTMLTableRowElement>('tr');
        const index = row && this.rendered.get(row);
        if (index == null || this.controls.get(row!)?.check !== input) return;
        this.changeSelection([this.rows[index]], input.checked);
    };

    private changeSelection(affected: T[], checked: boolean): void {
        const selectedRows = updateTableSelection(this.selected, affected, checked);
        this.selected = new Set(selectedRows);
        this.renderSelection();
        this.options.onSelectionChange?.(selectedRows);
        this.emit('selection-change', {rows: selectedRows});
    }

    private renderSelection(): void {
        if (!this.selectAll) return;
        const available = this.result.allRows;
        const selectedCount = available.filter(row => this.selected.has(row)).length;
        this.selectAll.disabled = this.loading || available.length === 0;
        this.selectAll.checked = available.length > 0 && selectedCount === available.length;
        this.selectAll.indeterminate = selectedCount > 0 && !this.selectAll.checked;
        for (const [row, index] of this.rendered) {
            const checked = this.selected.has(this.rows[index]);
            row.setAttribute('aria-selected', String(checked));
            this.controls.get(row)!.check!.checked = checked;
        }
    }

    private bindReorder(): void {
        this.listen(this.body, 'keydown', event => {
            const target = event.target as Element;
            const row = target.closest<HTMLTableRowElement>('tr');
            const index = row && this.rendered.get(row);
            const direction = rowMoveDirection(event as KeyboardEvent);
            if (index == null || direction === null || (target !== row && !target.closest('.data-table-reorder-button'))) return;
            event.preventDefault();
            this.moveAdjacent(index, direction);
        });
        this.listen(this.body, 'dragstart', event => {
            const row = (event.target as Element).closest<HTMLTableRowElement>('tr');
            if (!row || !this.rendered.has(row)) return;
            this.dragged = row;
            row.classList.add('is-dragging');
            const transfer = (event as DragEvent).dataTransfer;
            if (transfer) {
                transfer.effectAllowed = 'move';
                transfer.setData('text/plain', 'lyco-row');
            }
        });
        this.listen(this.body, 'dragover', event => {
            const row = (event.target as Element).closest<HTMLTableRowElement>('tr');
            if (!this.dragged || !row || !this.rendered.has(row)) return;
            event.preventDefault();
            this.dragOver?.classList.remove('is-drag-over');
            this.dragOver = row;
            row.classList.add('is-drag-over');
            const transfer = (event as DragEvent).dataTransfer;
            if (transfer) transfer.dropEffect = 'move';
        });
        this.listen(this.body, 'dragleave', event => {
            if (this.dragOver?.contains((event as DragEvent).relatedTarget as Node | null)) return;
            this.dragOver?.classList.remove('is-drag-over');
            this.dragOver = undefined;
        });
        this.listen(this.body, 'dragend', () => this.clearDrag());
        this.listen(this.body, 'drop', event => {
            const row = (event.target as Element).closest<HTMLTableRowElement>('tr');
            const source = this.dragged && this.rendered.get(this.dragged);
            const destination = row && this.rendered.get(row);
            if (source == null || destination == null) return;
            event.preventDefault();
            this.clearDrag();
            this.moveRow(source, destination);
        });
    }

    private clearDrag(): void {
        this.dragged?.classList.remove('is-dragging');
        this.dragOver?.classList.remove('is-drag-over');
        this.dragged = undefined;
        this.dragOver = undefined;
    }

    private moveAdjacent(source: number, direction: -1 | 1): void {
        const destination = adjacentRow(source, direction, this.rows.length);
        if (destination !== null) this.moveRow(source, destination);
    }

    private moveRow(sourceIndex: number, destinationIndex: number): void {
        if (sourceIndex === destinationIndex) return;
        const active = this.document.activeElement as HTMLElement | null;
        const sourceRow = this.body.rows[sourceIndex];
        const focusDirection = sourceRow?.contains(active) ? active?.dataset.direction : undefined;
        const focusRow = active === sourceRow;
        move(this.rows, sourceIndex, destinationIndex);
        if (this.authoredRows) move(this.authoredRows, sourceIndex, destinationIndex);
        this.render();
        const destination = this.body.rows[destinationIndex];
        if (focusDirection) destination.querySelector<HTMLElement>(`.data-table-reorder-button[data-direction="${focusDirection}"]`)?.focus();
        if (focusRow) destination.focus();
        this.options.onRowReorder?.(sourceIndex, destinationIndex);
        this.emit('row-reorder', {sourceIndex, destinationIndex});
    }

    setSearch(query: string): void {
        this.settings.state.query = query;
        this.settings.state.page = 1;
        this.render();
    }

    setPage(page: number): void {
        this.settings.state.page = page;
        this.render();
    }

    setLoading(loading: boolean, message?: string): void {
        this.loading = loading;
        if (message !== undefined) this.loadingMessage = message;
        this.render();
    }

    private statusRow(): HTMLTableRowElement {
        const row = this.element('tr', '');
        row.dataset.lycoDatatableStatus = 'true';
        const cell = this.element('td', 'data-table-empty-cell');
        cell.colSpan = Math.max(1, this.columns.length + Number(this.selectable) + Number(this.reorderable));
        const status = this.element('div', '');
        status.setAttribute('role', 'status');
        status.setAttribute('aria-live', 'polite');
        if (this.loading) {
            const spinner = this.element('span', 'spinner spinner-classic spinner-lg');
            spinner.setAttribute('aria-hidden', 'true');
            const message = this.element('span', 'visually-hidden');
            message.textContent = this.loadingMessage;
            status.append(spinner, message);
        } else {
            status.textContent = this.emptyMessage;
        }
        cell.append(status);
        row.append(cell);
        return row;
    }

    private decorateRow(row: HTMLTableRowElement, index: number): void {
        let controls = this.controls.get(row);
        if (!controls) {
            controls = {};
            if (this.selectable) {
                const cell = this.element('td', 'data-table-select-cell');
                controls.check = this.checkbox(cell, '');
                row.prepend(cell);
                if (this.authoredRows) this.addCleanup(() => cell.remove());
            }
            if (this.reorderable) {
                const cell = this.element('td', 'data-table-drag-cell');
                const moves = this.element('div', 'data-table-reorder-controls');
                controls.moves = ['up', 'down'].map(direction => {
                    const button = this.button('data-table-reorder-button', '', direction === 'up' ? '↑' : '↓');
                    button.dataset.direction = direction;
                    moves.append(button);
                    return button;
                });
                cell.append(moves);
                row.prepend(cell);
                row.draggable = true;
                if (!row.hasAttribute('tabindex')) row.tabIndex = -1;
                if (this.authoredRows) this.addCleanup(() => cell.remove());
            }
            this.controls.set(row, controls);
        }
        controls.check?.setAttribute('aria-label', `Select row ${index + 1}`);
        controls.moves?.forEach((button, i) => {
            const direction = i === 0 ? -1 : 1;
            button.setAttribute('aria-label', `Move row ${index + 1} ${i === 0 ? 'up' : 'down'}`);
            button.setAttribute('aria-disabled', String(adjacentRow(index, direction, this.rows.length) === null));
        });
        this.rendered.set(row, index);
    }

    private renderHeader(): void {
        const {sortColumn, sortDirection} = this.settings.state;
        for (const [cell, {id, icon}] of this.headers) {
            const sorted = sortColumn === id;
            cell.classList.toggle('data-table-th-sorted', sorted);
            if (sorted) cell.setAttribute('aria-sort', sortDirection === 'asc' ? 'ascending' : 'descending');
            else cell.removeAttribute('aria-sort');
            icon.textContent = !sorted ? '↕' : sortDirection === 'asc' ? '↑' : '↓';
        }
    }

    private renderPagination(): void {
        const {from, to, total, page, totalPages} = this.result;
        const info = this.options.paginationInfo ?? this.table.dataset.paginationInfo;
        const format = this.table.dataset.resultsFormat;
        const counts = {from, to, total};
        this.resultCount.textContent = !total || info === 'none' ? '' :
            this.options.localization?.showingResults?.(from, to, total) ??
            (format ? format.replace(/\{(from|to|total)\}/g, (_, name: keyof typeof counts) => String(counts[name])) :
                info === 'compact' ? `${from}–${to} of ${total}` : `Showing ${from} to ${to} of ${total} results`);
        this.pagination.hidden = totalPages < 2;
        this.previous.disabled = page <= 1;
        this.next.disabled = page >= totalPages;
        this.pageInput.value = String(page);
        this.pageInput.max = String(totalPages);
        this.pageCount.textContent = String(totalPages);
    }

    private render(): void {
        const state = this.settings.state;
        this.result = deriveRows(this.rows, this.columns, this.reorderable ? {} : state);
        state.page = this.result.page;
        this.searchInput.value = state.query;
        this.table.dataset.search = state.query;
        if (this.loading) this.table.setAttribute('aria-busy', 'true');
        else this.table.removeAttribute('aria-busy');
        this.rendered.clear();
        if (this.loading || !this.result.rows.length) {
            this.body.replaceChildren(this.statusRow());
        } else {
            const indices = this.result.sourceIndices.slice(this.result.from - 1, this.result.to);
            if (this.authoredRows) this.body.replaceChildren(...indices.map(index => this.authoredRows![index]));
            else renderDataTableRows(this.body, this.result.rows, this.columns, this.result.from - 1);
            [...this.body.rows].forEach((row, index) => this.decorateRow(row, indices[index]));
        }
        this.renderHeader();
        this.renderSelection();
        this.renderPagination();
        this.settings.persist();
        this.emit('update', this.result);
    }

    public override destroy(): void {
        this.clearDrag();
        super.destroy();
    }
}

export function initLycoDataTables(root: ParentNode = document): void {
    const tables = elementsInRoot<HTMLTableElement>(root, 'table[data-lyco-datatable]');
    tables.forEach(table => {
        if (table.parentNode && !controllerRegistry.get(table, 'datatable')) controllerRegistry.register(table, 'datatable', new LycoDataTableController(table));
    });
}
