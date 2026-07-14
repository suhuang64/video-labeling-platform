import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('project and video list rows cannot shrink vertically', async () => {
  const css = await readFile(new URL('../public/styles.css', import.meta.url), 'utf8');
  assert.match(css, /\.project-panel \.list-item,\n\.video-panel \.list-item \{[\s\S]*flex: 0 0 38px;/);
});

test('save button stack uses a narrow fixed control column', async () => {
  const css = await readFile(new URL('../public/styles.css', import.meta.url), 'utf8');
  assert.match(css, /\.label-console \{[\s\S]*grid-template-columns: minmax\(0, 1fr\) 112px;/);
  assert.match(css, /\.save-stack \{[\s\S]*width: 112px;/);
});

test('project and video names both render ellipsis', async () => {
  const css = await readFile(new URL('../public/styles.css', import.meta.url), 'utf8');
  assert.match(css, /\.list-item strong,[\s\S]*\.list-item span \{[\s\S]*display: block;[\s\S]*text-overflow: ellipsis;/);
});

test('label manager series rows are taller without changing annotation rows', async () => {
  const css = await readFile(new URL('../public/styles.css', import.meta.url), 'utf8');
  assert.match(css, /\.series-panel \.list-item \{[\s\S]*flex: 0 0 58px;[\s\S]*height: 58px;/);
  assert.match(css, /\.project-panel \.list-item,[\s\S]*\.video-panel \.list-item \{[\s\S]*flex: 0 0 38px;/);
});

test('delete series button aligns with series form inputs', async () => {
  const css = await readFile(new URL('../public/styles.css', import.meta.url), 'utf8');
  assert.match(css, /#deleteSeries \{[\s\S]*align-self: end;[\s\S]*height: 34px;/);
});
