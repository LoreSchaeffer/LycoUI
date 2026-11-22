import {useState} from 'react';
import {createRoot} from 'react-dom/client';
import {DataTable} from '../../packages/core/src/components/DataTable/DataTable';
import type {LycoDataTableController} from '../../packages/core/src/components/DataTable/DataTable.vanilla';
import {controllerRegistry} from '../../packages/core/src/vanilla/controller-registry';

const data = [{id: 1, name: 'Zoe'}, {id: 2, name: 'Ada'}, {id: 3, name: 'Bob'}];
const columns = [{id: 'name', header: 'Name'}];

export function mountDataTable(reorderable: boolean): void {
    function Example() {
        const [rows, setRows] = useState(data);
        const [lastMove, setLastMove] = useState('');
        return <>
            <DataTable columns={columns} data={rows} selectable={!reorderable}
                pageSizeOptions={[2, 3]} defaultPageSize={2}
                onRowReorder={reorderable ? (from, to) => {
                    setLastMove(`${from} → ${to}`);
                    setRows(previous => {
                        const moved = [...previous];
                        const [row] = moved.splice(from, 1);
                        moved.splice(to, 0, row);
                        return moved;
                    });
                } : undefined}/>
            <output aria-label="Last move">{lastMove}</output>
        </>;
    }
    const host = document.createElement('div');
    document.body.append(host);
    createRoot(host).render(<Example/>);
}

export function showDataTableRows(table: HTMLTableElement): void {
    const controller = controllerRegistry.get(table, 'datatable') as LycoDataTableController | undefined;
    controller?.setLoading(false);
}
