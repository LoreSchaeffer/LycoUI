import React from 'react';
import type {DataTableColumn} from '@loreschaeffer/lyco-ui';
import {DataTable} from '@loreschaeffer/lyco-ui';

export const title = 'Translated & Compact';
export const description = <p>Demonstrates full Italian translation using the <code>localization</code> prop, compact pagination info, and footer pagination positioning.</p>;
export const order = 2;

export const vanillaHtml = `
<table class="table table-striped" lang="it" data-lyco-datatable data-page-size="3"
    data-page-size-options="3,5,10" data-pagination-position="bottom" data-search-placeholder="Cerca utenti..."
    data-rows-per-page-label="Righe per pagina:" data-results-format="Mostrando {from}–{to} di {total}"
    data-empty-message="Nessun utente trovato">
  <caption>Utenti</caption>
  <thead><tr><th data-column="name">Nome</th><th data-column="role">Ruolo</th></tr></thead>
  <tbody>
    <tr><td>Riccardo Verdi</td><td>Amministratore</td></tr>
    <tr><td>Mario Rossi</td><td>Redattore</td></tr>
    <tr><td>Chiara Bianchi</td><td>Lettore</td></tr>
    <tr><td>Laura Neri</td><td>Redattrice</td></tr>
  </tbody>
</table>
`;

interface User {
    id: number;
    name: string;
    role: string;
}

const mockUsers: User[] = [
    {id: 1, name: 'Riccardo Verdi', role: 'Admin'},
    {id: 2, name: 'Mario Rossi', role: 'Editor'},
    {id: 3, name: 'Giulia Bianchi', role: 'Viewer'},
    {id: 4, name: 'Luca Rosa', role: 'Editor'},
    {id: 5, name: 'Anna Neri', role: 'Viewer'},
    {id: 6, name: 'Marco Gialli', role: 'Viewer'},
    {id: 7, name: 'Sofia Viola', role: 'Admin'},
];

const columns: DataTableColumn<User>[] = [
    {id: 'id', header: 'ID', minWidth: '80px'},
    {id: 'name', header: 'Nome'},
    {id: 'role', header: 'Ruolo'},
];

export default function TranslatedExample() {
    return (
        <DataTable
            columns={columns}
            data={mockUsers}
            searchPlaceholder="Cerca utenti..."
            paginationPosition="bottom"
            paginationInfo="compact"
            pageSizeOptions={[3, 5, 10]}
            defaultPageSize={3}
            striped
            localization={{
                rowsPerPage: 'Righe per pagina:',
                showingResults: (from, to, total) => `Mostrando ${from}-${to} di ${total}`
            }}
        />
    );
}
