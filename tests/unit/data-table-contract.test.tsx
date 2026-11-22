import {act, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {DataTable} from '../../packages/core/src/components/DataTable/DataTable';
import {LycoDataTableController, type VanillaDataTableOptions} from '../../packages/core/src/components/DataTable/DataTable.vanilla';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

type Item = {id: number; name: string};
const columns = [{id: 'name', header: 'Name'}];
const items = [{id: 1, name: 'Zoe'}, {id: 2, name: 'Ada'}, {id: 3, name: 'Bob'}];
const tableHtml = '<table data-lyco-datatable><thead><tr><th data-column="name">Name</th></tr></thead><tbody><tr><td>Zoe</td></tr><tr><td>Ada</td></tr><tr><td>Bob</td></tr></tbody></table>';

describe('DataTable contracts', () => {
    let fixture: HTMLDivElement;
    let controller: LycoDataTableController | undefined;
    let root: ReturnType<typeof createRoot> | undefined;

    beforeEach(() => {
        fixture = document.createElement('div');
        document.body.append(fixture);
    });

    afterEach(async () => {
        controller?.destroy();
        controller = undefined;
        if (root) await act(() => root?.unmount());
        root = undefined;
        fixture.remove();
        localStorage.removeItem('lyco:datatable:people');
    });

    function nativeTable(attributes: Record<string, string> = {}, options?: VanillaDataTableOptions<Record<string, unknown>>) {
        fixture.innerHTML = tableHtml;
        const table = fixture.querySelector('table')!;
        for (const [name, value] of Object.entries(attributes)) table.setAttribute(name, value);
        controller = new LycoDataTableController(table, options);
        return table;
    }

    function rowNames() {
        return Array.from(fixture.querySelectorAll<HTMLTableRowElement>('tbody tr:not([hidden])'), row => row.cells[row.cells.length - 1].textContent);
    }

    function button(label: string) {
        return fixture.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`);
    }

    it('paginates the initial authored rows and restores state saved by the controls', () => {
        nativeTable({'data-page-size': '1', 'data-persist-key': 'people'});
        expect(rowNames()).toEqual(['Zoe']);
        expect(button('Next page')).not.toBeNull();
        button('Next page')?.click();
        expect(rowNames()).toEqual(['Ada']);

        controller?.destroy();
        nativeTable({'data-page-size': '1', 'data-persist-key': 'people'});
        expect(rowNames()).toEqual(['Ada']);

        controller?.destroy();
        nativeTable({'data-page-size': '1', 'data-persist-key': 'people'}, {pageSize: 2});
        expect(rowNames()).toEqual(['Zoe', 'Ada']);
    });

    it('makes one live status row and restores the same authored cells after loading or filtering', () => {
        fixture.innerHTML = tableHtml;
        const table = fixture.querySelector('table')!;
        const firstCell = table.tBodies[0].rows[0].cells[0];
        table.dataset.loading = 'true';
        table.dataset.selectable = 'true';
        table.dataset.emptyMessage = 'No matching people';
        controller = new LycoDataTableController(table);

        expect(table.getAttribute('aria-busy')).toBe('true');
        expect(table.querySelectorAll('[role="status"]')).toHaveLength(1);
        expect(table.querySelector('tbody td')?.colSpan).toBe(2);

        controller.setLoading(false);
        expect(table.hasAttribute('aria-busy')).toBe(false);
        expect(firstCell.isConnected).toBe(true);
        expect(table.querySelector('[role="status"]')).toBeNull();
        controller.setSearch('unmatchable');
        expect(table.querySelector('[role="status"]')?.textContent).toBe('No matching people');
        expect(table.querySelector('tbody td')?.colSpan).toBe(2);
        controller.setSearch('');
        expect(rowNames()).toEqual(['Zoe', 'Ada', 'Bob']);
        expect(firstCell.isConnected).toBe(true);
    });

    it('lets explicit loading=false override declarative configuration', () => {
        const table = nativeTable({'data-loading': 'true'}, {loading: false});
        expect(table.hasAttribute('aria-busy')).toBe(false);
        expect(rowNames()).toEqual(['Zoe', 'Ada', 'Bob']);
    });

    it('sorts the authored table by a native header button and reports the current direction', () => {
        const table = nativeTable();
        const header = table.querySelector('th')!;
        const sort = header.querySelector('button');
        expect(sort).not.toBeNull();
        sort?.click();
        expect(header.getAttribute('aria-sort')).toBe('ascending');
        expect(rowNames()).toEqual(['Ada', 'Bob', 'Zoe']);
        sort?.click();
        expect(header.getAttribute('aria-sort')).toBe('descending');
        expect(rowNames()).toEqual(['Zoe', 'Bob', 'Ada']);
    });

    it('uses selectable checkboxes and keeps checked rows outside the current filter', () => {
        const selected = vi.fn();
        const table = nativeTable({'data-selectable': 'true', 'data-page-size': '1'}, {onSelectionChange: selected});
        const selectAll = table.querySelector<HTMLInputElement>('thead input[type="checkbox"]')!;
        const selectFirst = table.querySelector<HTMLInputElement>('tbody input[type="checkbox"]')!;
        expect(selectFirst).not.toBeNull();
        selectFirst.click();
        expect(selectAll.indeterminate).toBe(true);
        selectAll.click();
        expect(selected.mock.lastCall?.[0].map((row: {name: string}) => row.name)).toEqual(['Zoe', 'Ada', 'Bob']);

        controller?.setSearch('Ada');
        selectAll.click();
        expect(selected.mock.lastCall?.[0].map((row: {name: string}) => row.name)).toEqual(['Zoe', 'Bob']);
    });

    it('moves the authored row to the reported destination via a reorder button', () => {
        const moved = vi.fn();
        const table = nativeTable({'data-reorderable': 'true'}, {onRowReorder: moved});
        expect(table.querySelector('th[aria-sort]')).toBeNull();
        const down = button('Move row 1 down');
        expect(down).not.toBeNull();
        down?.click();
        expect(rowNames()).toEqual(['Ada', 'Zoe', 'Bob']);
        expect(moved).toHaveBeenCalledExactlyOnceWith(0, 1);
    });

    it('renders React sort and selection as native controls and sets aria-sort on the header', async () => {
        root = createRoot(fixture);
        await act(() => root?.render(<DataTable data={items} columns={columns} selectable/>));
        const header = fixture.querySelector<HTMLTableCellElement>('th[aria-sort]')!;
        const sort = header.querySelector('button');
        expect(sort).not.toBeNull();
        expect(header.getAttribute('aria-sort')).toBe('ascending');
        await act(() => sort?.click());
        expect(header.getAttribute('aria-sort')).toBe('descending');
        const first = fixture.querySelector<HTMLInputElement>('tbody input[type="checkbox"]')!;
        await act(() => first.click());
        const selectAll = fixture.querySelector<HTMLInputElement>('thead input[type="checkbox"]');
        expect(selectAll?.indeterminate).toBe(true);
    });

    it('uses the same React row move callback for buttons and keyboard shortcuts', async () => {
        const moved = vi.fn();
        function Example() {
            const [rows, setRows] = useState<Item[]>(items);
            return <DataTable data={rows} columns={columns} onRowReorder={(from, to) => {
                moved(from, to);
                setRows(previous => {
                    const next = [...previous];
                    const [row] = next.splice(from, 1);
                    next.splice(to, 0, row);
                    return next;
                });
            }}/>;
        }
        root = createRoot(fixture);
        await act(() => root?.render(<Example/>));
        expect(fixture.querySelector('th[aria-sort]')).toBeNull();
        const down = button('Move row 1 down');
        expect(down).not.toBeNull();
        down?.focus();
        await act(() => down?.click());
        expect(rowNames()).toEqual(['Ada', 'Zoe', 'Bob']);
        expect(document.activeElement).toBe(button('Move row 2 down'));
        const up = button('Move row 2 up')!;
        await act(() => up.dispatchEvent(new KeyboardEvent('keydown', {key: 'ArrowUp', altKey: true, bubbles: true, cancelable: true})));
        expect(rowNames()).toEqual(['Zoe', 'Ada', 'Bob']);
        expect(moved.mock.calls).toEqual([[0, 1], [1, 0]]);
    });
});
