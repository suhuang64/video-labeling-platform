import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
  createDataStore,
  defaultLabelConfig,
} from '../server/dataStore.js';

test('listProjects returns direct data subfolders only', async () => {
  const root = await mkdtemp(join(tmpdir(), 'label-platform-'));
  await mkdir(join(root, 'data', 'ProjectA'), { recursive: true });
  await mkdir(join(root, 'data', 'ProjectB'), { recursive: true });
  await writeFile(join(root, 'data', '.DS_Store'), '');
  const store = createDataStore(root);
  assert.deepEqual(await store.listProjects(), ['ProjectA', 'ProjectB']);
});

test('listVideos returns project video files with annotation status', async () => {
  const root = await mkdtemp(join(tmpdir(), 'label-platform-'));
  await mkdir(join(root, 'data', 'ProjectA'), { recursive: true });
  await writeFile(join(root, 'data', 'ProjectA', 'a.mp4'), '');
  await writeFile(join(root, 'data', 'ProjectA', 'b.txt'), '');
  await writeFile(join(root, 'data', 'ProjectA', 'label.csv'), '路径,阶段\nProjectA/a.mp4,切开\n');
  const store = createDataStore(root);
  assert.deepEqual(await store.listVideos('ProjectA'), [
    { name: 'a.mp4', path: 'ProjectA/a.mp4', annotated: true, labels: { '阶段': '切开' } },
  ]);
});

test('saveProjectLabels upserts one row into label.csv', async () => {
  const root = await mkdtemp(join(tmpdir(), 'label-platform-'));
  await mkdir(join(root, 'data', 'ProjectA'), { recursive: true });
  const store = createDataStore(root);
  await store.saveProjectLabels('ProjectA', 'ProjectA/a.mp4', { '阶段': '切开', '质量': '好' }, ['阶段', '质量']);
  const csv = await readFile(join(root, 'data', 'ProjectA', 'label.csv'), 'utf8');
  assert.equal(csv, '路径,阶段,质量\nProjectA/a.mp4,切开,好\n');
});

test('defaultLabelConfig includes stable ids and enabled series', () => {
  const config = defaultLabelConfig();
  assert.equal(config.series[0].id, 'phase');
  assert.equal(config.series[0].enabled, true);
  assert.equal(config.series[0].labels[0].enabled, true);
});

test('saveLabelConfig migrates project CSV files using stable ids', async () => {
  const root = await mkdtemp(join(tmpdir(), 'label-platform-'));
  await mkdir(join(root, 'data', 'ProjectA'), { recursive: true });
  const store = createDataStore(root);
  await store.saveLabelConfig({
    series: [{
      id: 'phase',
      name: '阶段',
      enabled: true,
      order: 1,
      labels: [{ id: 'incision', name: '切开', enabled: true, color: '#111111', hotkey: 'A', description: '', order: 1 }],
    }, {
      id: 'tool',
      name: '器械',
      enabled: true,
      order: 2,
      labels: [{ id: 'knife', name: '刀', enabled: true, color: '#222222', hotkey: 'K', description: '', order: 1 }],
    }],
  }, { migrate: false });
  await writeFile(join(root, 'data', 'ProjectA', 'label.csv'), '路径,阶段,器械\nProjectA/a.mp4,切开,刀\n');

  await store.saveLabelConfig({
    series: [{
      id: 'phase',
      name: '操作阶段',
      enabled: true,
      order: 1,
      labels: [{ id: 'incision', name: '黏膜切开', enabled: true, color: '#111111', hotkey: 'A', description: '', order: 1 }],
    }],
  });

  const csv = await readFile(join(root, 'data', 'ProjectA', 'label.csv'), 'utf8');
  assert.equal(csv, '路径,操作阶段\nProjectA/a.mp4,黏膜切开\n');
});
