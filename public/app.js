import {
  statusShortText,
  toggleSeriesLabel,
} from './uiState.js';

const state = {
  view: 'annotate',
  projects: [],
  videos: [],
  labelsConfig: { series: [] },
  selectedProject: '',
  selectedVideoPath: '',
  selectedSeriesId: '',
  draftLabels: {},
  autoPlay: false,
  loopPlay: false,
  theme: 'light',
};

const els = {
  statusLine: document.querySelector('#statusLine'),
  themeToggle: document.querySelector('#themeToggle'),
  tabs: [...document.querySelectorAll('.tab')],
  views: {
    annotate: document.querySelector('#annotateView'),
    labels: document.querySelector('#labelsView'),
  },
  projectList: document.querySelector('#projectList'),
  videoList: document.querySelector('#videoList'),
  videoProgress: document.querySelector('#videoProgress'),
  videoPlayer: document.querySelector('#videoPlayer'),
  videoStage: document.querySelector('.video-stage'),
  autoPlayToggle: document.querySelector('#autoPlayToggle'),
  loopPlayToggle: document.querySelector('#loopPlayToggle'),
  seriesGrid: document.querySelector('#seriesGrid'),
  prevVideo: document.querySelector('#prevVideo'),
  nextVideo: document.querySelector('#nextVideo'),
  saveLabel: document.querySelector('#saveLabel'),
  saveNext: document.querySelector('#saveNext'),
  seriesList: document.querySelector('#seriesList'),
  addSeries: document.querySelector('#addSeries'),
  saveConfig: document.querySelector('#saveConfig'),
  seriesForm: document.querySelector('#seriesForm'),
  labelRows: document.querySelector('#labelRows'),
  addLabel: document.querySelector('#addLabel'),
};

init();

async function init() {
  loadPreferences();
  bindEvents();
  applyPreferences();
  await loadLabels();
  await loadProjects();
  render();
}

function bindEvents() {
  els.tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      state.view = tab.dataset.view;
      render();
    });
  });

  els.prevVideo.addEventListener('click', () => moveVideo(-1));
  els.nextVideo.addEventListener('click', () => moveVideo(1));
  els.saveLabel.addEventListener('click', () => saveCurrent(false));
  els.saveNext.addEventListener('click', () => saveCurrent(true));
  els.addSeries.addEventListener('click', addSeries);
  els.saveConfig.addEventListener('click', saveLabelConfig);
  els.addLabel.addEventListener('click', addLabel);
  els.themeToggle.addEventListener('click', () => {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    applyTheme();
    savePreferences();
  });
  els.autoPlayToggle.addEventListener('change', () => {
    state.autoPlay = els.autoPlayToggle.checked;
    savePreferences();
    requestAutoPlay();
  });
  els.loopPlayToggle.addEventListener('change', () => {
    state.loopPlay = els.loopPlayToggle.checked;
    els.videoPlayer.loop = state.loopPlay;
    savePreferences();
  });

  document.addEventListener('keydown', handleHotkeys);
  window.addEventListener('resize', () => {
    if (state.view === 'annotate') {
      renderAnnotationLabels();
    }
  });
}

function loadPreferences() {
  const preferences = readPreferences();
  state.theme = preferences.theme === 'dark' ? 'dark' : 'light';
  state.autoPlay = Boolean(preferences.autoPlay);
  state.loopPlay = Boolean(preferences.loopPlay);
}

function applyPreferences() {
  applyTheme();
  els.autoPlayToggle.checked = state.autoPlay;
  els.loopPlayToggle.checked = state.loopPlay;
  els.videoPlayer.loop = state.loopPlay;
}

function applyTheme() {
  document.documentElement.dataset.theme = state.theme;
  const isDark = state.theme === 'dark';
  els.themeToggle.setAttribute('aria-pressed', String(isDark));
  els.themeToggle.setAttribute('aria-label', isDark ? '切换为白色主题' : '切换为暗黑主题');
}

function readPreferences() {
  try {
    return JSON.parse(localStorage.getItem('annotationPlatformPreferences') || '{}');
  } catch {
    return {};
  }
}

function savePreferences() {
  try {
    localStorage.setItem('annotationPlatformPreferences', JSON.stringify({
      theme: state.theme,
      autoPlay: state.autoPlay,
      loopPlay: state.loopPlay,
    }));
  } catch {
    // Keep annotation usable when browser storage is unavailable.
  }
}

async function loadLabels() {
  state.labelsConfig = await api('/api/labels');
  if (!state.selectedSeriesId && state.labelsConfig.series[0]) {
    state.selectedSeriesId = state.labelsConfig.series[0].id;
  }
}

async function loadProjects() {
  const { projects } = await api('/api/projects');
  state.projects = projects;
  if (!state.selectedProject && projects[0]) {
    await selectProject(projects[0]);
  }
}

async function selectProject(project) {
  state.selectedProject = project;
  state.selectedVideoPath = '';
  state.draftLabels = {};
  const { videos } = await api(`/api/projects/${encodeURIComponent(project)}/videos`);
  state.videos = videos;
  if (videos[0]) {
    selectVideo(videos[0].path);
  }
  render();
}

function selectVideo(path) {
  state.selectedVideoPath = path;
  const video = currentVideo();
  state.draftLabels = { ...(video?.labels ?? {}) };
  els.videoPlayer.src = `/media/${encodeURIComponent(path).replaceAll('%2F', '/')}`;
  els.videoPlayer.loop = state.loopPlay;
  els.videoStage.classList.add('has-video');
  render();
  requestAutoPlay();
}

function requestAutoPlay() {
  if (!state.autoPlay || !state.selectedVideoPath) return;
  const play = () => {
    els.videoPlayer.play().catch(() => {
      els.videoPlayer.muted = true;
      els.videoPlayer.play().catch(() => {});
    });
  };
  if (els.videoPlayer.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
    play();
    return;
  }
  els.videoPlayer.addEventListener('loadedmetadata', play, { once: true });
  els.videoPlayer.addEventListener('canplay', play, { once: true });
}

function render() {
  renderTabs();
  renderProjects();
  renderVideos();
  renderVideoProgress();
  renderAnnotationLabels();
  renderLabelManager();
  updateStatus();
}

function renderTabs() {
  els.tabs.forEach((tab) => tab.classList.toggle('active', tab.dataset.view === state.view));
  Object.entries(els.views).forEach(([view, element]) => {
    element.classList.toggle('active', view === state.view);
  });
}

function renderProjects() {
  els.projectList.innerHTML = state.projects.map((project) => (
    `<button class="list-item ${project === state.selectedProject ? 'active' : ''}" data-project="${escapeHtml(project)}">
      <strong>${escapeHtml(project)}</strong>
    </button>`
  )).join('') || '<div class="empty-copy">data 目录下还没有项目文件夹</div>';

  els.projectList.querySelectorAll('[data-project]').forEach((button) => {
    button.addEventListener('click', () => selectProject(button.dataset.project));
  });
}

function renderVideos() {
  els.videoList.innerHTML = state.videos.map((video) => (
    `<button class="list-item video-item ${video.path === state.selectedVideoPath ? 'active' : ''}" data-video="${escapeHtml(video.path)}">
      <span class="badge ${badgeClass(video.annotationStatus)}">${statusShortText(video.annotationStatus)}</span>
      <strong>${escapeHtml(video.name)}</strong>
    </button>`
  )).join('') || '<div class="empty-copy">当前项目没有视频</div>';

  els.videoList.querySelectorAll('[data-video]').forEach((button) => {
    button.addEventListener('click', () => selectVideo(button.dataset.video));
  });
}

function badgeClass(annotationStatus) {
  return {
    full: 'done',
    partial: 'partial',
    none: 'empty',
  }[annotationStatus] ?? 'empty';
}

function renderVideoProgress() {
  const total = state.videos.length;
  const done = state.videos.filter((video) => video.annotated).length;
  els.videoProgress.textContent = `已标注 ${done}/${total}`;
}

function renderAnnotationLabels() {
  const activeSeries = sortedSeries().filter((series) => series.enabled);
  els.seriesGrid.innerHTML = renderMasonrySeries(activeSeries);

  els.seriesGrid.querySelectorAll('[data-series][data-label]').forEach((button) => {
    button.addEventListener('click', () => {
      const series = seriesById(button.dataset.series);
      const label = labelById(series, button.dataset.label);
      state.draftLabels = toggleSeriesLabel(state.draftLabels, series.name, label.name);
      renderAnnotationLabels();
    });
  });
}

function renderMasonrySeries(seriesList) {
  if (!seriesList.length) {
    return '<div class="empty-copy">没有启用的标签系列</div>';
  }

  const gridWidth = Math.max(els.seriesGrid.clientWidth - 12, 250);
  const columnCount = Math.max(1, Math.floor((gridWidth + 10) / 260));
  const columns = Array.from({ length: columnCount }, () => ({ weight: 0, cards: [] }));

  seriesList.forEach((series) => {
    const activeLabelCount = sortedLabels(series).filter((label) => label.enabled).length;
    const selectedValue = state.draftLabels[series.name] || '';
    const hasDisabledValue = selectedValue && !sortedLabels(series).some((label) => label.enabled && label.name === selectedValue);
    const weight = 52 + Math.ceil((activeLabelCount + (hasDisabledValue ? 1 : 0)) / 3) * 40;
    const target = columns.reduce((best, column) => (column.weight < best.weight ? column : best), columns[0]);
    target.cards.push(renderSeriesCard(series));
    target.weight += weight;
  });

  return columns.map((column) => (
    `<div class="series-masonry-column">${column.cards.join('')}</div>`
  )).join('');
}

function renderSeriesCard(series) {
  const value = state.draftLabels[series.name] || '';
  const activeLabels = sortedLabels(series).filter((label) => label.enabled);
  const known = activeLabels.some((label) => label.name === value);
  const disabledValue = value && !known
    ? `<button class="label-pill disabled-value" disabled>已停用：${escapeHtml(value)}</button>`
    : '';

  return `<div class="series-card">
    <div class="series-name">${escapeHtml(series.name)}</div>
    <div class="pill-row">
      ${activeLabels.map((label) => `
        <button class="label-pill ${value === label.name ? 'selected' : ''}" style="--pill-color:${escapeAttr(label.color)}" data-series="${escapeAttr(series.id)}" data-label="${escapeAttr(label.id)}">
          ${escapeHtml(label.name)}${label.hotkey ? `<span class="hotkey">${escapeHtml(label.hotkey)}</span>` : ''}
        </button>
      `).join('')}
      ${disabledValue}
    </div>
  </div>`;
}

function renderLabelManager() {
  renderSeriesList();
  renderSeriesForm();
  renderLabelRows();
}

function renderSeriesList() {
  els.seriesList.innerHTML = sortedSeries().map((series) => (
    `<button class="list-item ${series.id === state.selectedSeriesId ? 'active' : ''}" data-series-select="${escapeAttr(series.id)}">
      <strong>${escapeHtml(series.name)}</strong>
      <span>${series.enabled ? '启用' : '停用'} · 排序 ${series.order}</span>
    </button>`
  )).join('') || '<div class="empty-copy">还没有标签系列</div>';

  els.seriesList.querySelectorAll('[data-series-select]').forEach((button) => {
    button.addEventListener('click', () => {
      state.selectedSeriesId = button.dataset.seriesSelect;
      renderLabelManager();
    });
  });
}

function renderSeriesForm() {
  const series = selectedSeries();
  if (!series) {
    els.seriesForm.innerHTML = '';
    return;
  }

  els.seriesForm.innerHTML = `
    <label class="field">显示名<input name="name" value="${escapeAttr(series.name)}"></label>
    <label class="field">排序<input name="order" type="number" value="${series.order}"></label>
    <label class="field">状态<select name="enabled"><option value="true">启用</option><option value="false">停用</option></select></label>
    <label class="field">稳定 ID<input value="${escapeAttr(series.id)}" disabled></label>
    <button class="button danger" type="button" id="deleteSeries">删除系列</button>
  `;
  els.seriesForm.elements.enabled.value = String(series.enabled);
  els.seriesForm.addEventListener('change', updateSelectedSeries);
  els.seriesForm.querySelector('#deleteSeries').addEventListener('click', deleteSeries);
}

function renderLabelRows() {
  const series = selectedSeries();
  if (!series) {
    els.labelRows.innerHTML = '<div class="empty-copy">选择或新增一个标签系列</div>';
    return;
  }
  els.labelRows.innerHTML = sortedLabels(series).map((label) => `
    <div class="label-row" data-label-row="${escapeAttr(label.id)}">
      <div class="name-stack">
        <input name="name" value="${escapeAttr(label.name)}" aria-label="标签名">
        <textarea name="description" rows="1" aria-label="定义">${escapeHtml(label.description)}</textarea>
      </div>
      <input name="color" type="color" value="${escapeAttr(label.color)}" aria-label="颜色">
      <input name="hotkey" value="${escapeAttr(label.hotkey)}" maxlength="1" aria-label="快捷键">
      <select name="enabled" aria-label="状态">
        <option value="true">启用</option>
        <option value="false">停用</option>
      </select>
      <button class="button danger" type="button" data-delete-label="${escapeAttr(label.id)}">删除</button>
    </div>
  `).join('');

  els.labelRows.querySelectorAll('.label-row').forEach((row) => {
    const label = labelById(series, row.dataset.labelRow);
    row.elements = Object.fromEntries([...row.querySelectorAll('input, textarea, select')].map((input) => [input.name, input]));
    row.elements.enabled.value = String(label.enabled);
    row.addEventListener('input', () => updateLabelFromRow(label, row));
  });
  els.labelRows.querySelectorAll('[data-delete-label]').forEach((button) => {
    button.addEventListener('click', () => deleteLabel(button.dataset.deleteLabel));
  });
}

function updateSelectedSeries(shouldRender = true) {
  const series = selectedSeries();
  if (!series) return;
  const form = els.seriesForm.elements;
  series.name = form.name.value.trim();
  series.order = Number(form.order.value) || series.order;
  series.enabled = form.enabled.value === 'true';
  if (shouldRender) render();
}

function updateLabelFromRow(label, row) {
  label.name = row.elements.name.value.trim();
  label.description = row.elements.description.value;
  label.color = row.elements.color.value;
  label.hotkey = row.elements.hotkey.value.toUpperCase();
  label.enabled = row.elements.enabled.value === 'true';
  renderAnnotationLabels();
  renderSeriesList();
}

function addSeries() {
  const id = uniqueId('series');
  state.labelsConfig.series.push({
    id,
    name: '',
    enabled: true,
    order: state.labelsConfig.series.length + 1,
    labels: [],
  });
  state.selectedSeriesId = id;
  render();
}

function deleteSeries() {
  const series = selectedSeries();
  if (!series || !confirm(`删除标签系列「${series.name}」？对应 CSV 列会在保存配置后删除。`)) return;
  state.labelsConfig.series = state.labelsConfig.series.filter((item) => item.id !== series.id);
  state.selectedSeriesId = state.labelsConfig.series[0]?.id || '';
  render();
}

function addLabel() {
  const series = selectedSeries();
  if (!series) return;
  series.labels.push({
    id: uniqueId('label'),
    name: '',
    color: randomLabelColor(),
    hotkey: '',
    enabled: true,
    description: '',
    order: series.labels.length + 1,
  });
  render();
}

function deleteLabel(labelId) {
  const series = selectedSeries();
  const label = labelById(series, labelId);
  if (!series || !label || !confirm(`删除标签「${label.name}」？对应 CSV 值会在保存配置后清空。`)) return;
  series.labels = series.labels.filter((item) => item.id !== labelId);
  render();
}

async function saveLabelConfig() {
  updateSelectedSeries(false);
  const validation = validateLabelsConfig();
  if (!validation.valid) {
    alert(validation.message);
    return;
  }
  await api('/api/labels', {
    method: 'PUT',
    body: JSON.stringify(state.labelsConfig),
  });
  await loadLabels();
  if (state.selectedProject) {
    await selectProject(state.selectedProject);
  }
  alert('标签配置已保存并迁移 CSV');
}

async function saveCurrent(goNext) {
  if (!state.selectedProject || !state.selectedVideoPath) return;
  const seriesNames = sortedSeries().filter((series) => series.enabled).map((series) => series.name);
  await api(`/api/projects/${encodeURIComponent(state.selectedProject)}/labels/${encodeURIComponent(state.selectedVideoPath).replaceAll('%2F', '/')}`, {
    method: 'PUT',
    body: JSON.stringify({ labels: state.draftLabels, seriesNames }),
  });
  const { videos } = await api(`/api/projects/${encodeURIComponent(state.selectedProject)}/videos`);
  state.videos = videos;
  toast('已保存');
  if (goNext) {
    const next = nextUnannotatedVideo() || relativeVideo(1);
    if (next) selectVideo(next.path);
  } else {
    render();
  }
}

function moveVideo(offset) {
  const next = relativeVideo(offset);
  if (next) selectVideo(next.path);
}

function relativeVideo(offset) {
  const index = state.videos.findIndex((video) => video.path === state.selectedVideoPath);
  return state.videos[index + offset] || null;
}

function nextUnannotatedVideo() {
  const index = state.videos.findIndex((video) => video.path === state.selectedVideoPath);
  return state.videos.slice(index + 1).find((video) => !video.annotated)
    || state.videos.find((video) => !video.annotated);
}

function handleHotkeys(event) {
  if (event.target.matches('input, textarea, select')) return;
  const player = els.videoPlayer;
  const key = event.key.toUpperCase();

  if (event.code === 'Space') {
    event.preventDefault();
    if (player.paused) player.play();
    else player.pause();
    return;
  }
  if (event.key === 'ArrowLeft') {
    player.currentTime = Math.max(0, player.currentTime - 1 / 30);
    return;
  }
  if (event.key === 'ArrowRight') {
    player.currentTime += 1 / 30;
    return;
  }
  if (key === 'J') {
    player.currentTime = Math.max(0, player.currentTime - 5);
    return;
  }
  if (key === 'L') {
    player.currentTime += 5;
    return;
  }
  if (['1', '2', '3'].includes(event.key)) {
    player.playbackRate = { 1: 0.5, 2: 1, 3: 2 }[event.key];
    toast(`播放速度 ${player.playbackRate}x`);
    return;
  }

  sortedSeries().filter((series) => series.enabled).forEach((series) => {
    sortedLabels(series).filter((label) => label.enabled).forEach((label) => {
      if (label.hotkey && label.hotkey.toUpperCase() === key) {
        state.draftLabels[series.name] = label.name;
        renderAnnotationLabels();
      }
    });
  });
}

function currentVideo() {
  return state.videos.find((video) => video.path === state.selectedVideoPath);
}

function selectedSeries() {
  return seriesById(state.selectedSeriesId);
}

function seriesById(id) {
  return state.labelsConfig.series.find((series) => series.id === id);
}

function labelById(series, id) {
  return series?.labels.find((label) => label.id === id);
}

function sortedSeries() {
  return [...state.labelsConfig.series].sort((a, b) => a.order - b.order);
}

function sortedLabels(series) {
  return [...(series?.labels ?? [])].sort((a, b) => a.order - b.order);
}

function validateLabelsConfig() {
  const seriesNameMap = new Map();
  for (const series of state.labelsConfig.series) {
    const seriesName = series.name.trim();
    if (!seriesName) {
      return { valid: false, message: '标签系列名不能为空' };
    }
    if (seriesNameMap.has(seriesName)) {
      return { valid: false, message: `标签系列名不能重复：${seriesName}` };
    }
    seriesNameMap.set(seriesName, true);

    const labelNameMap = new Map();
    for (const label of series.labels ?? []) {
      const labelName = label.name.trim();
      if (!labelName) {
        return { valid: false, message: `标签系列「${seriesName}」内的标签名不能为空` };
      }
      if (labelNameMap.has(labelName)) {
        return { valid: false, message: `标签系列「${seriesName}」内标签名不能重复：${labelName}` };
      }
      labelNameMap.set(labelName, true);
    }
  }
  return { valid: true, message: '' };
}

function randomLabelColor() {
  return `#${Math.floor(Math.random() * 0xffffff).toString(16).padStart(6, '0')}`;
}

function updateStatus() {
  if (!els.statusLine.textContent) {
    els.statusLine.hidden = true;
  }
}

async function api(path, options = {}) {
  const response = await fetch(path, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new Error(payload.error || `HTTP ${response.status}`);
  }
  return response.json();
}

function toast(message) {
  els.statusLine.hidden = false;
  els.statusLine.textContent = message;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => {
    els.statusLine.textContent = '';
    els.statusLine.hidden = true;
  }, 3000);
}

function uniqueId(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function escapeAttr(value) {
  return escapeHtml(value);
}
