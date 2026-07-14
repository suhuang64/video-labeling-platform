import { mkdir, readFile, readdir, stat, writeFile } from 'node:fs/promises';
import { join, resolve, sep } from 'node:path';

import {
  getHeaders,
  migrateLabels,
  parseCsv,
  stringifyCsv,
  upsertLabelRow,
} from './csvStore.js';

const VIDEO_EXTENSIONS = new Set(['.mp4', '.mov', '.m4v', '.avi', '.mkv', '.webm']);

export function defaultLabelConfig() {
  return {
    series: [
      {
        id: 'phase',
        name: '阶段',
        enabled: true,
        order: 1,
        labels: [
          {
            id: 'incision',
            name: '切开',
            color: '#157f68',
            hotkey: 'A',
            enabled: true,
            description: '黏膜切开相关片段',
            order: 1,
          },
          {
            id: 'dissection',
            name: '剥离',
            color: '#c9821f',
            hotkey: 'S',
            enabled: true,
            description: '黏膜下剥离相关片段',
            order: 2,
          },
        ],
      },
    ],
  };
}

export function createDataStore(rootDir) {
  const root = resolve(rootDir);
  const dataDir = join(root, 'data');
  const labelsPath = join(root, 'labels.json');

  async function listProjects() {
    await mkdir(dataDir, { recursive: true });
    const entries = await readdir(dataDir, { withFileTypes: true });
    return entries
      .filter((entry) => entry.isDirectory() && !entry.name.startsWith('.'))
      .map((entry) => entry.name)
      .sort((a, b) => a.localeCompare(b));
  }

  async function listVideos(project) {
    const projectDir = safeProjectDir(dataDir, project);
    const entries = await readdir(projectDir, { withFileTypes: true });
    const labelRows = await readProjectRows(project);
    const rowMap = new Map(labelRows.map((row) => [row['路径'], row]));
    const activeSeries = (await loadLabelConfig()).series
      .filter((series) => series.enabled)
      .map((series) => series.name);

    return entries
      .filter((entry) => entry.isFile() && isVideo(entry.name))
      .map((entry) => {
        const relativePath = `${project}/${entry.name}`;
        const labels = rowMap.get(relativePath) ?? {};
        const filledSeries = activeSeries.filter((name) => Boolean(labels[name])).length;
        const annotationStatus = activeSeries.length > 0 && filledSeries === activeSeries.length
          ? 'full'
          : filledSeries > 0
            ? 'partial'
            : 'none';
        return {
          name: entry.name,
          path: relativePath,
          annotated: annotationStatus === 'full',
          annotationStatus,
          labels: Object.fromEntries(Object.entries(labels).filter(([key]) => key !== '路径')),
        };
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  async function readProjectRows(project) {
    const path = labelCsvPath(project);
    try {
      return parseCsv(await readFile(path, 'utf8'));
    } catch (error) {
      if (error.code === 'ENOENT') return [];
      throw error;
    }
  }

  async function saveProjectLabels(project, relativePath, labels, seriesNames) {
    const rows = await readProjectRows(project);
    const headers = ['路径', ...seriesNames];
    const nextRows = upsertLabelRow(rows, relativePath, labels, headers);
    await writeFile(labelCsvPath(project), stringifyCsv(nextRows, getHeaders(nextRows, headers)));
    return nextRows.find((row) => row['路径'] === relativePath);
  }

  async function loadLabelConfig() {
    try {
      const config = JSON.parse(await readFile(labelsPath, 'utf8'));
      return normalizeConfig(config);
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
      const config = defaultLabelConfig();
      await saveLabelConfig(config);
      return config;
    }
  }

  async function saveLabelConfig(config, options = { migrate: true }) {
    const normalized = normalizeConfig(config);
    if (options.migrate !== false) {
      const previous = await loadExistingLabelConfig();
      if (previous) {
        await migrateProjectCsvFiles(previous, normalized);
      }
    }
    await writeFile(labelsPath, `${JSON.stringify(normalized, null, 2)}\n`);
    return normalized;
  }

  async function loadExistingLabelConfig() {
    try {
      return normalizeConfig(JSON.parse(await readFile(labelsPath, 'utf8')));
    } catch (error) {
      if (error.code === 'ENOENT') return null;
      throw error;
    }
  }

  async function migrateProjectCsvFiles(previous, next) {
    const migration = buildMigration(previous, next);
    if (!hasMigration(migration)) return;
    const projects = await listProjects();
    await Promise.all(projects.map(async (project) => {
      const rows = await readProjectRows(project);
      if (rows.length === 0) return;
      const result = migrateLabels(rows, migration);
      await writeFile(labelCsvPath(project), stringifyCsv(result.rows, result.headers));
    }));
  }

  function labelCsvPath(project) {
    return join(safeProjectDir(dataDir, project), 'label.csv');
  }

  return {
    dataDir,
    listProjects,
    listVideos,
    readProjectRows,
    saveProjectLabels,
    loadLabelConfig,
    saveLabelConfig,
  };
}

export function buildMigration(previous, next) {
  const nextSeriesById = new Map(next.series.map((series) => [series.id, series]));
  const seriesRenames = [];
  const removedSeries = [];
  const labelRenames = [];
  const removedLabels = [];

  previous.series.forEach((oldSeries) => {
    const newSeries = nextSeriesById.get(oldSeries.id);
    if (!newSeries) {
      removedSeries.push(oldSeries.name);
      return;
    }

    const seriesName = newSeries.name;
    if (oldSeries.name !== newSeries.name) {
      seriesRenames.push({ from: oldSeries.name, to: newSeries.name });
    }

    const newLabelsById = new Map(newSeries.labels.map((label) => [label.id, label]));
    oldSeries.labels.forEach((oldLabel) => {
      const newLabel = newLabelsById.get(oldLabel.id);
      if (!newLabel) {
        removedLabels.push({ series: seriesName, label: oldLabel.name });
      } else if (oldLabel.name !== newLabel.name) {
        labelRenames.push({ series: seriesName, from: oldLabel.name, to: newLabel.name });
      }
    });
  });

  return { seriesRenames, removedSeries, labelRenames, removedLabels };
}

function hasMigration(migration) {
  return migration.seriesRenames.length > 0
    || migration.removedSeries.length > 0
    || migration.labelRenames.length > 0
    || migration.removedLabels.length > 0;
}

export function safeProjectDir(dataDir, project) {
  const resolved = resolve(dataDir, project);
  const base = resolve(dataDir);
  if (resolved !== base && resolved.startsWith(`${base}${sep}`)) {
    return resolved;
  }
  throw new Error('Invalid project path');
}

export function safeMediaPath(dataDir, relativePath) {
  const resolved = resolve(dataDir, relativePath);
  const base = resolve(dataDir);
  if (resolved !== base && resolved.startsWith(`${base}${sep}`)) {
    return resolved;
  }
  throw new Error('Invalid media path');
}

function normalizeConfig(config) {
  return {
    series: [...(config.series ?? [])]
      .map((series, seriesIndex) => ({
        id: series.id || slug(series.name || `series-${seriesIndex + 1}`),
        name: series.name || `标签系列 ${seriesIndex + 1}`,
        enabled: series.enabled !== false,
        order: Number.isFinite(series.order) ? series.order : seriesIndex + 1,
        labels: [...(series.labels ?? [])]
          .map((label, labelIndex) => ({
            id: label.id || slug(label.name || `label-${labelIndex + 1}`),
            name: label.name || `标签 ${labelIndex + 1}`,
            color: label.color || '#157f68',
            hotkey: label.hotkey || '',
            enabled: label.enabled !== false,
            description: label.description || '',
            order: Number.isFinite(label.order) ? label.order : labelIndex + 1,
          }))
          .sort((a, b) => a.order - b.order),
      }))
      .sort((a, b) => a.order - b.order),
  };
}

function isVideo(name) {
  const extension = name.slice(name.lastIndexOf('.')).toLowerCase();
  return VIDEO_EXTENSIONS.has(extension);
}

function slug(value) {
  return String(value)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fa5]+/g, '-')
    .replace(/^-|-$/g, '') || `id-${Date.now()}`;
}
