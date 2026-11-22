import {useCallback, useState} from 'react';
import {DataTable, type DataTableColumn} from '@loreschaeffer/lyco-ui';

interface Step {
    id: number;
    step: string;
    description: string;
}

const initialSteps: Step[] = [
    {id: 1, step: 'Gather requirements', description: 'Collect specs from stakeholders'},
    {id: 2, step: 'Design mockups', description: 'Create wireframes and visual designs'},
    {id: 3, step: 'Set up project', description: 'Initialize repository and tooling'},
    {id: 4, step: 'Implement core', description: 'Build the main functionality'},
    {id: 5, step: 'Write tests', description: 'Add unit and integration tests'},
    {id: 6, step: 'Deploy to staging', description: 'Push to staging environment'},
    {id: 7, step: 'QA review', description: 'Quality assurance testing'},
    {id: 8, step: 'Deploy to production', description: 'Release to end users'},
];

const columns: DataTableColumn<Step>[] = [
    {id: 'id', header: 'No.', minWidth: '4rem', render: (_, index) => index + 1},
    {id: 'step', header: 'Step Name', minWidth: '12rem'},
    {id: 'description', header: 'Description', minWidth: '16rem'},
];

export const title = 'Drag & Drop Reorder';
export const description = (
    <p>
        Pass <code>onRowReorder</code> in React or set <code>data-reorderable</code> in Vanilla.
        Drag a row, use its move buttons, or press Alt and an arrow key while a move button has focus.
        Reordering uses the original row order, so search, pagination and sorting are disabled in this mode.
    </p>
);
export const order = 5;
export const vanillaHtml = `
<table class="table" data-lyco-datatable data-reorderable="true">
  <caption>Project steps</caption>
  <thead><tr><th>No.</th><th>Step Name</th><th>Description</th></tr></thead>
  <tbody>
    <tr><td>1</td><td>Gather requirements</td><td>Collect specs from stakeholders</td></tr>
    <tr><td>2</td><td>Design mockups</td><td>Create wireframes and visual designs</td></tr>
    <tr><td>3</td><td>Set up project</td><td>Initialize repository and tooling</td></tr>
  </tbody>
</table>
`;

export default function DragDropExample() {
    const [steps, setSteps] = useState(initialSteps);

    const handleReorder = useCallback((sourceIndex: number, destIndex: number) => {
        setSteps(prev => {
            const next = [...prev];
            const [moved] = next.splice(sourceIndex, 1);
            next.splice(destIndex, 0, moved);
            return next;
        });
    }, []);

    return (
        <DataTable<Step>
            columns={columns}
            data={steps}
            onRowReorder={handleReorder}
            bordered
        />
    );
}
