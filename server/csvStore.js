export function parseCsv(text) {
  const rows = [];
  let field = '';
  let row = [];
  let quoted = false;

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    const next = text[index + 1];

    if (quoted) {
      if (char === '"' && next === '"') {
        field += '"';
        index += 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        field += char;
      }
      continue;
    }

    if (char === '"') {
      quoted = true;
    } else if (char === ',') {
      row.push(field);
      field = '';
    } else if (char === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else if (char !== '\r') {
      field += char;
    }
  }

  if (field || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  if (rows.length === 0) return [];
  const headers = rows[0];
  return rows.slice(1).filter((cells) => cells.some((cell) => cell !== '')).map((cells) => {
    const record = {};
    headers.forEach((header, index) => {
      record[header] = cells[index] ?? '';
    });
    return record;
  });
}

export function stringifyCsv(rows, headers) {
  const lines = [headers.map(escapeCell).join(',')];
  rows.forEach((row) => {
    lines.push(headers.map((header) => escapeCell(row[header] ?? '')).join(','));
  });
  return `${lines.join('\n')}\n`;
}

export function getHeaders(rows, fallback = ['路径']) {
  const seen = new Set(fallback);
  rows.forEach((row) => {
    Object.keys(row).forEach((key) => seen.add(key));
  });
  return [...seen];
}

export function upsertLabelRow(rows, relativePath, labels, headers) {
  const normalizedHeaders = normalizeHeaders(headers, labels);
  const index = rows.findIndex((row) => row['路径'] === relativePath);
  const nextRow = createBlankRow(normalizedHeaders);
  nextRow['路径'] = relativePath;
  Object.entries(labels).forEach(([key, value]) => {
    nextRow[key] = value ?? '';
  });

  if (index === -1) {
    return [...rows, nextRow];
  }

  const nextRows = [...rows];
  nextRows[index] = { ...createBlankRow(normalizedHeaders), ...rows[index], ...nextRow };
  return nextRows;
}

export function migrateLabels(rows, migration) {
  let nextRows = rows.map((row) => ({ ...row }));
  const removedSeries = new Set(migration.removedSeries ?? []);

  (migration.seriesRenames ?? []).forEach(({ from, to }) => {
    nextRows = nextRows.map((row) => {
      if (!Object.hasOwn(row, from)) return row;
      const next = { ...row, [to]: row[from] };
      delete next[from];
      return next;
    });
  });

  nextRows = nextRows.map((row) => {
    const next = { ...row };
    removedSeries.forEach((series) => {
      delete next[series];
    });
    return next;
  });

  (migration.labelRenames ?? []).forEach(({ series, from, to }) => {
    nextRows = nextRows.map((row) => (
      row[series] === from ? { ...row, [series]: to } : row
    ));
  });

  (migration.removedLabels ?? []).forEach(({ series, label }) => {
    nextRows = nextRows.map((row) => (
      row[series] === label ? { ...row, [series]: '' } : row
    ));
  });

  const headers = getHeaders(nextRows).filter((header) => !removedSeries.has(header));
  return { rows: nextRows, headers };
}

function normalizeHeaders(headers, labels) {
  const seen = new Set(headers?.length ? headers : ['路径']);
  seen.add('路径');
  Object.keys(labels).forEach((key) => seen.add(key));
  return ['路径', ...[...seen].filter((key) => key !== '路径')];
}

function createBlankRow(headers) {
  return Object.fromEntries(headers.map((header) => [header, '']));
}

function escapeCell(value) {
  const text = String(value);
  if (/[",\n\r]/.test(text)) {
    return `"${text.replaceAll('"', '""')}"`;
  }
  return text;
}

