export interface VanillaDataTableColumn<T extends Record<string, unknown>> {
  id: keyof T & string;
  header?: string;
  sortable?: boolean;
  searchable?: boolean;
  compare?: (left: T, right: T) => number;
  searchValue?: (row: T) => string;
  render?: (row: T, rowIndex: number) => Node | string;
}

export function renderDataTableRows<T extends Record<string, unknown>>(body: HTMLTableSectionElement, rows: readonly T[], columns: readonly VanillaDataTableColumn<T>[], offset = 0): void {
  const document = body.ownerDocument;
  body.replaceChildren(...rows.map((row, rowIndex) => {
    const tr = document.createElement('tr');
    columns.forEach((column) => {
      const td = document.createElement('td');
      const content = column.render?.(row, offset + rowIndex) ?? String(row[column.id] ?? '');
      if (typeof content === 'string') td.textContent = content;
      else td.append(content);
      tr.append(td);
    });
    return tr;
  }));
}
