import test from 'node:test';
import assert from 'node:assert/strict';

import {
  parseCsv,
  stringifyCsv,
  upsertLabelRow,
  migrateLabels,
} from '../server/csvStore.js';

test('parseCsv reads quoted Chinese headers and values', () => {
  const rows = parseCsv('路径,阶段,质量\n"a/b,1.mp4",切开,好\n');
  assert.deepEqual(rows, [{ '路径': 'a/b,1.mp4', '阶段': '切开', '质量': '好' }]);
});

test('stringifyCsv escapes commas, quotes, and newlines', () => {
  const csv = stringifyCsv([{ '路径': 'a/b.mp4', '阶段': '切"开', '说明': 'a,b\nc' }], ['路径', '阶段', '说明']);
  assert.equal(csv, '路径,阶段,说明\na/b.mp4,"切""开","a,b\nc"\n');
});

test('upsertLabelRow updates existing video row and preserves other rows', () => {
  const rows = [
    { '路径': 'p/a.mp4', '阶段': '切开', '质量': '好' },
    { '路径': 'p/b.mp4', '阶段': '', '质量': '' },
  ];
  const next = upsertLabelRow(rows, 'p/b.mp4', { '阶段': '剥离', '质量': '差' }, ['路径', '阶段', '质量']);
  assert.deepEqual(next, [
    { '路径': 'p/a.mp4', '阶段': '切开', '质量': '好' },
    { '路径': 'p/b.mp4', '阶段': '剥离', '质量': '差' },
  ]);
});

test('migrateLabels renames series and label values, removes deleted series, clears deleted labels', () => {
  const rows = [
    { '路径': 'p/a.mp4', '阶段': '切开', '质量': '好', '器械': '刀' },
    { '路径': 'p/b.mp4', '阶段': '止血', '质量': '差', '器械': '钳' },
  ];
  const next = migrateLabels(rows, {
    seriesRenames: [{ from: '阶段', to: '操作阶段' }],
    removedSeries: ['器械'],
    labelRenames: [{ series: '操作阶段', from: '切开', to: '黏膜切开' }],
    removedLabels: [{ series: '操作阶段', label: '止血' }],
  });
  assert.deepEqual(next.rows, [
    { '路径': 'p/a.mp4', '质量': '好', '操作阶段': '黏膜切开' },
    { '路径': 'p/b.mp4', '质量': '差', '操作阶段': '' },
  ]);
  assert.deepEqual(next.headers, ['路径', '质量', '操作阶段']);
});

