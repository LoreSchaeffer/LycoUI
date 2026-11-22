import {useCallback, useState} from 'react';
import {Col, DataTable, type DataTableColumn, Row, type SortDirection} from '@loreschaeffer/lyco-ui';

interface Task {
    id: number;
    title: string;
    priority: string;
    assignee: string;
}

const tasks: Task[] = [
    {id: 1, title: 'Fix login bug', priority: 'High', assignee: 'Alice'},
    {id: 2, title: 'Update documentation', priority: 'Low', assignee: 'Bob'},
    {id: 3, title: 'Add dark mode', priority: 'Medium', assignee: 'Carol'},
    {id: 4, title: 'Optimize queries', priority: 'High', assignee: 'David'},
    {id: 5, title: 'Write unit tests', priority: 'Medium', assignee: 'Eva'},
    {id: 6, title: 'Deploy to staging', priority: 'High', assignee: 'Frank'},
    {id: 7, title: 'Review PR #42', priority: 'Low', assignee: 'Grace'},
    {id: 8, title: 'Set up CI/CD', priority: 'Medium', assignee: 'Hank'},
    {id: 9, title: 'Migrate database', priority: 'High', assignee: 'Iris'},
    {id: 10, title: 'Create API docs', priority: 'Low', assignee: 'Jack'},
    {id: 11, title: 'Refactor auth module', priority: 'Medium', assignee: 'Kate'},
    {id: 12, title: 'Performance audit', priority: 'High', assignee: 'Liam'},
];

const columns: DataTableColumn<Task>[] = [
    {id: 'id', header: '#', minWidth: '3rem'},
    {id: 'title', header: 'Title', minWidth: '10rem'},
    {id: 'priority', header: 'Priority'},
    {id: 'assignee', header: 'Assignee'},
];

export const title = 'State Persistence';
export const description = (
    <p>
        React exposes callbacks for saving search, sort and pagination state. The preview logs those changes.
        In Vanilla, add <code>data-persist-key</code> and reload the page after making a change.
        Explicit controller options take precedence over saved state, HTML attributes and defaults, in that order.
    </p>
);
export const order = 4;
export const vanillaHtml = `
<table class="table" data-lyco-datatable data-persist-key="tasks" data-page-size="2" data-page-size-options="2,4">
  <caption>Tasks</caption>
  <thead><tr><th data-column="id" data-sort-type="number">#</th><th data-column="title">Title</th><th data-column="priority">Priority</th><th data-column="assignee">Assignee</th></tr></thead>
  <tbody>
    <tr><td>1</td><td>Fix login bug</td><td>High</td><td>Alice</td></tr>
    <tr><td>2</td><td>Update documentation</td><td>Low</td><td>Bob</td></tr>
    <tr><td>3</td><td>Add dark mode</td><td>Medium</td><td>Carol</td></tr>
    <tr><td>4</td><td>Optimize queries</td><td>High</td><td>David</td></tr>
  </tbody>
</table>
`;

export default function PersistenceExample() {
    const [log, setLog] = useState<string[]>([]);

    const addLog = useCallback((entry: string) => {
        setLog(prev => [`[${new Date().toLocaleTimeString()}] ${entry}`, ...prev.slice(0, 9)]);
    }, []);

    const handleSearchChange = useCallback((query: string) => {
        addLog(`Search → "${query}"`);
        // Example: localStorage.setItem('myTable_search', query);
    }, [addLog]);

    const handleSortChange = useCallback((columnId: string, direction: SortDirection) => {
        addLog(`Sort → ${columnId} ${direction}`);
        // Example: localStorage.setItem('myTable_sortBy', columnId);
        // Example: localStorage.setItem('myTable_sortDir', direction);
    }, [addLog]);

    const handlePageSizeChange = useCallback((pageSize: number) => {
        addLog(`Page size → ${pageSize}`);
        // Example: localStorage.setItem('myTable_pageSize', String(pageSize));
    }, [addLog]);

    const handlePageChange = useCallback((page: number, pageSize: number) => {
        addLog(`Page → ${page} (size: ${pageSize})`);
    }, [addLog]);

    return (
        <Row>
            <Col span={12}>
                <div>
                    <DataTable<Task>
                        columns={columns}
                        data={tasks}
                        defaultPageSize={10}
                        bordered
                        onSearchChange={handleSearchChange}
                        onSortChange={handleSortChange}
                        onPageSizeChange={handlePageSizeChange}
                        onPageChange={handlePageChange}
                    />
                    <div style={{
                        marginTop: 'var(--spacing-4)',
                        padding: 'var(--spacing-4)',
                        background: 'var(--color-bg-surface)',
                        borderRadius: 'var(--radius-md)',
                        border: '1px solid var(--color-border-base)',
                        fontFamily: 'monospace',
                        fontSize: 'var(--font-size-xs)',
                        maxHeight: '12rem',
                        overflowY: 'auto',
                    }}>
                        <strong style={{color: 'var(--color-text-secondary)', display: 'block', marginBottom: 'var(--spacing-2)'}}>
                            Event Log:
                        </strong>
                        {log.length === 0 ? (
                            <span style={{color: 'var(--color-text-muted)'}}>Interact with the table to see events...</span>
                        ) : (
                            log.map((entry, i) => (
                                <div key={i} style={{color: 'var(--color-text-primary)', padding: '2px 0'}}>
                                    {entry}
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </Col>
        </Row>
    );
}
