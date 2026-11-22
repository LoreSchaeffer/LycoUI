import {DataTable, type DataTableColumn} from '@loreschaeffer/lyco-ui';

interface Item {
    id: number;
    name: string;
    value: string;
}

const columns: DataTableColumn<Item>[] = [
    {id: 'id', header: '#'},
    {id: 'name', header: 'Name'},
    {id: 'value', header: 'Value'},
];

export const title = 'Loading State';
export const description = (
    <p>
        Set <code>loading=true</code> to display a centered <code>Spinner</code> instead
        of table rows. In Vanilla, use <code>data-loading="true"</code> for the initial state
        or call <code>setLoading(false)</code> on a controller you created to reveal its rows.
    </p>
);
export const order = 3;
export const vanillaHtml = `
<table class="table" data-lyco-datatable data-loading="true">
  <caption>Items</caption>
  <thead><tr><th>#</th><th>Name</th><th>Value</th></tr></thead>
  <tbody><tr><td>1</td><td>Project</td><td>Active</td></tr></tbody>
</table>
`;

export default function LoadingExample() {
    return (
        <DataTable<Item>
            columns={columns}
            data={[]}
            loading
            bordered
        />
    );
}
