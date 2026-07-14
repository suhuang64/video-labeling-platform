import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('project and video list rows cannot shrink vertically', async () => {
  const css = await readFile(new URL('../public/styles.css', import.meta.url), 'utf8');
  assert.match(css, /\.project-panel \.list-item,\n\.video-panel \.list-item \{[\s\S]*flex: 0 0 38px;/);
});

test('annotation list rows keep extra horizontal text padding', async () => {
  const css = await readFile(new URL('../public/styles.css', import.meta.url), 'utf8');
  assert.match(css, /\.project-panel \.list-item,\n\.video-panel \.list-item \{[\s\S]*padding-left: 12px;[\s\S]*padding-right: 12px;/);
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
  assert.match(css, /\.series-panel \.list-item \{[\s\S]*flex: 0 0 68px;[\s\S]*height: 68px;[\s\S]*display: grid;[\s\S]*grid-template-rows: 1fr 1fr;[\s\S]*padding: 10px 14px;/);
  assert.match(css, /\.project-panel \.list-item,[\s\S]*\.video-panel \.list-item \{[\s\S]*flex: 0 0 38px;/);
});

test('delete series button aligns with series form inputs', async () => {
  const css = await readFile(new URL('../public/styles.css', import.meta.url), 'utf8');
  assert.match(css, /#deleteSeries \{[\s\S]*align-self: end;[\s\S]*height: 36px;/);
});

test('status line is hidden outside annotation view', async () => {
  const app = await readFile(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(app, /if \(state\.view !== 'annotate'\) \{[\s\S]*els\.statusLine\.hidden = true;[\s\S]*els\.statusLine\.textContent = '';/);
  assert.match(app, /els\.statusLine\.hidden = false;/);
  assert.match(app, /function toast\(message\) \{[\s\S]*els\.statusLine\.hidden = false;[\s\S]*els\.statusLine\.textContent = message;/);
});

test('label manager series items render as two text rows only', async () => {
  const app = await readFile(new URL('../public/app.js', import.meta.url), 'utf8');
  const renderSeriesList = app.match(/function renderSeriesList\(\) \{[\s\S]*?\n\}/)?.[0] ?? '';
  assert.doesNotMatch(renderSeriesList, /<br>/);
});

test('top navigation includes a theme switch before page tabs', async () => {
  const html = await readFile(new URL('../public/index.html', import.meta.url), 'utf8');
  assert.match(html, /<div class="nav-cluster">[\s\S]*id="themeToggle"[\s\S]*<nav class="tabs"/);
});

test('theme and playback preferences persist to browser storage', async () => {
  const app = await readFile(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(app, /function loadPreferences\(\) \{[\s\S]*state\.theme[\s\S]*state\.autoPlay[\s\S]*state\.loopPlay/);
  assert.match(app, /localStorage\.setItem\('annotationPlatformPreferences'[\s\S]*theme: state\.theme,[\s\S]*autoPlay: state\.autoPlay,[\s\S]*loopPlay: state\.loopPlay/);
});

test('dark theme tokens and switch styles are defined', async () => {
  const css = await readFile(new URL('../public/styles.css', import.meta.url), 'utf8');
  assert.match(css, /\[data-theme="dark"\] \{[\s\S]*--bg: #[0-9a-f]{6};[\s\S]*--surface: #[0-9a-f]{6};[\s\S]*--switch-bg:/);
  assert.match(css, /\.theme-switch \{[\s\S]*grid-template-columns: 42px 64px 42px;/);
  assert.match(css, /\[data-theme="dark"\] \.switch-thumb \{[\s\S]*transform: translateX\(34px\);/);
});
