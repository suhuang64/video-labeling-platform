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
  assert.match(css, /\.project-panel \.list,\n\.video-panel \.list \{[\s\S]*height: calc\(100% - 28px\);[\s\S]*max-height: none;[\s\S]*overflow-y: scroll;[\s\S]*padding-left: 10px;[\s\S]*padding-right: 10px;/);
  assert.match(css, /\.list::-webkit-scrollbar-track,\n\.manager-scroll::-webkit-scrollbar-track \{[\s\S]*background: var\(--scrollbar-track\);/);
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
  assert.match(css, /\.series-panel \.list \{[\s\S]*height: calc\(100% - 42px\);[\s\S]*max-height: none;[\s\S]*overflow-y: scroll;[\s\S]*padding-left: 0;[\s\S]*padding-right: 10px;/);
  assert.match(css, /\.series-panel \.list-item \{[\s\S]*flex: 0 0 68px;[\s\S]*height: 68px;[\s\S]*display: grid;[\s\S]*grid-template-rows: 1fr 1fr;[\s\S]*padding: 10px 14px;/);
  assert.match(css, /\.project-panel \.list-item,[\s\S]*\.video-panel \.list-item \{[\s\S]*flex: 0 0 38px;/);
});

test('label manager detail keeps a full-height permanent scrollbar', async () => {
  const html = await readFile(new URL('../public/index.html', import.meta.url), 'utf8');
  const css = await readFile(new URL('../public/styles.css', import.meta.url), 'utf8');
  assert.match(html, /<section class="manager-detail">\s*<div class="manager-scroll">[\s\S]*<\/div>\s*<\/section>/);
  assert.match(css, /\.manager-detail \{[\s\S]*padding: 16px 10px 16px 16px;[\s\S]*overflow: hidden;/);
  assert.match(css, /\.manager-scroll \{[\s\S]*height: 100%;[\s\S]*overflow-x: hidden;[\s\S]*overflow-y: scroll;[\s\S]*padding-right: 10px;[\s\S]*scrollbar-gutter: stable;/);
  assert.match(css, /\.list::-webkit-scrollbar-track,\n\.manager-scroll::-webkit-scrollbar-track \{[\s\S]*background: var\(--scrollbar-track\);/);
});

test('delete series button aligns with series form inputs', async () => {
  const css = await readFile(new URL('../public/styles.css', import.meta.url), 'utf8');
  assert.match(css, /#deleteSeries \{[\s\S]*align-self: end;[\s\S]*height: 36px;/);
});

test('save feedback is rendered in the video toolbar and auto-clears', async () => {
  const html = await readFile(new URL('../public/index.html', import.meta.url), 'utf8');
  const app = await readFile(new URL('../public/app.js', import.meta.url), 'utf8');
  const css = await readFile(new URL('../public/styles.css', import.meta.url), 'utf8');
  assert.match(html, /<div class="video-toolbar">[\s\S]*<div class="status-line" id="statusLine" hidden><\/div>[\s\S]*<div class="playback-options">/);
  assert.match(app, /function toast\(message\) \{[\s\S]*els\.statusLine\.hidden = false;[\s\S]*setTimeout\(\(\) => \{[\s\S]*els\.statusLine\.textContent = '';[\s\S]*\}, 3000\);/);
  assert.match(css, /\.playback-options \{[\s\S]*margin-left: auto;/);
  assert.match(css, /\.video-toolbar \.status-line \{[\s\S]*flex: 0 1 auto;/);
  assert.match(css, /\.playback-options \{[\s\S]*justify-content: flex-end;/);
});

test('label manager series items render as two text rows only', async () => {
  const app = await readFile(new URL('../public/app.js', import.meta.url), 'utf8');
  const renderSeriesList = app.match(/function renderSeriesList\(\) \{[\s\S]*?\n\}/)?.[0] ?? '';
  assert.doesNotMatch(renderSeriesList, /<br>/);
});

test('top navigation centers tabs and keeps theme switch on the right', async () => {
  const html = await readFile(new URL('../public/index.html', import.meta.url), 'utf8');
  const css = await readFile(new URL('../public/styles.css', import.meta.url), 'utf8');
  assert.match(html, /<nav class="tabs"[\s\S]*<\/nav>\s*<button class="theme-switch" id="themeToggle"/);
  assert.doesNotMatch(html, /<div class="status-line" id="statusLine">/);
  assert.match(css, /\.topbar \{[\s\S]*grid-template-columns: minmax\(220px, 1fr\) auto minmax\(220px, 1fr\);/);
  assert.match(css, /\.tabs \{[\s\S]*justify-self: center;/);
  assert.match(css, /\.theme-switch \{[\s\S]*justify-self: end;/);
});

test('theme and playback preferences persist to browser storage', async () => {
  const app = await readFile(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(app, /function loadPreferences\(\) \{[\s\S]*state\.theme[\s\S]*state\.autoPlay[\s\S]*state\.loopPlay/);
  assert.match(app, /localStorage\.setItem\('annotationPlatformPreferences'[\s\S]*theme: state\.theme,[\s\S]*autoPlay: state\.autoPlay,[\s\S]*loopPlay: state\.loopPlay/);
});

test('dark theme tokens and switch styles are defined', async () => {
  const css = await readFile(new URL('../public/styles.css', import.meta.url), 'utf8');
  assert.match(css, /\[data-theme="dark"\] \{[\s\S]*--bg: #[0-9a-f]{6};[\s\S]*--surface: #[0-9a-f]{6};[\s\S]*--switch-bg:/);
  assert.match(css, /\.theme-switch \{[\s\S]*grid-template-columns: 42px 68px 42px;/);
  assert.match(css, /\.switch-track \{[\s\S]*width: 68px;[\s\S]*height: 32px;/);
  assert.match(css, /\.switch-thumb \{[\s\S]*top: 3px;[\s\S]*left: 3px;[\s\S]*width: 24px;[\s\S]*height: 24px;/);
  assert.match(css, /\[data-theme="dark"\] \.switch-thumb \{[\s\S]*transform: translateX\(36px\);/);
});

test('video progress is shown in the video panel title', async () => {
  const html = await readFile(new URL('../public/index.html', import.meta.url), 'utf8');
  const app = await readFile(new URL('../public/app.js', import.meta.url), 'utf8');
  const css = await readFile(new URL('../public/styles.css', import.meta.url), 'utf8');
  assert.match(html, /<div class="panel-title">视频 <span class="title-progress" id="videoProgress">已标注 0\/0<\/span><\/div>/);
  assert.match(app, /function renderVideoProgress\(\) \{[\s\S]*els\.videoProgress\.textContent = `已标注 \$\{done\}\/\$\{total\}`;/);
  assert.match(css, /\.video-panel \.panel-title \{[\s\S]*display: flex;[\s\S]*justify-content: space-between;[\s\S]*padding-right: 10px;/);
  assert.match(css, /\.title-progress \{[\s\S]*margin-left: 0;/);
});

test('label manager save validates duplicate names and uses alert feedback', async () => {
  const app = await readFile(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(app, /function validateLabelsConfig\(\) \{[\s\S]*标签系列名不能重复[\s\S]*标签名不能重复/);
  assert.match(app, /async function saveLabelConfig\(\) \{[\s\S]*const validation = validateLabelsConfig\(\);[\s\S]*alert\(validation\.message\);[\s\S]*alert\('标签配置已保存并迁移 CSV'\);/);
});

test('label manager detail typography matches save config button size', async () => {
  const css = await readFile(new URL('../public/styles.css', import.meta.url), 'utf8');
  assert.match(css, /\.manager-detail \{[\s\S]*font-size: 14px;/);
  assert.match(css, /\.manager-detail \.panel-title,[\s\S]*\.manager-detail button \{[\s\S]*font-size: 14px;/);
});
