<template>
  <div class="app-shell">
    <header class="topbar">
      <div class="brand" aria-label="视频标注工作台">
        <span class="brand-mark" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none">
            <path d="M5 6.5A2.5 2.5 0 0 1 7.5 4h9A2.5 2.5 0 0 1 19 6.5v11a2.5 2.5 0 0 1-2.5 2.5h-9A2.5 2.5 0 0 1 5 17.5v-11Z" stroke="currentColor" stroke-width="1.8"/>
            <path d="m10 9 5 3-5 3V9Z" fill="currentColor"/>
          </svg>
        </span>
        <span class="brand-copy">
          <span class="eyebrow">CLINICAL VISION LAB</span>
          <strong>视频标注工作台</strong>
        </span>
      </div>

      <nav class="top-navigation" aria-label="主导航">
        <button
          class="top-nav-item"
          :class="{ active: state.view === 'annotate' }"
          type="button"
          :aria-current="state.view === 'annotate' ? 'page' : undefined"
          @click="selectView('annotate')"
        >
          <span class="nav-glyph" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none">
              <path d="M4.5 6.5A2.5 2.5 0 0 1 7 4h10a2.5 2.5 0 0 1 2.5 2.5v11A2.5 2.5 0 0 1 17 20H7a2.5 2.5 0 0 1-2.5-2.5v-11Z" stroke="currentColor" stroke-width="1.7"/>
              <path d="m10 9 5 3-5 3V9Z" fill="currentColor"/>
            </svg>
          </span>
          <span><strong>视频标注</strong></span>
        </button>
        <button
          class="top-nav-item"
          :class="{ active: state.view === 'labels' }"
          type="button"
          :aria-current="state.view === 'labels' ? 'page' : undefined"
          @click="selectView('labels')"
        >
          <span class="nav-glyph" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none">
              <path d="M5 6.5h14M5 12h14M5 17.5h8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
              <circle cx="18" cy="17.5" r="2" fill="currentColor"/>
            </svg>
          </span>
          <span><strong>标签管理</strong></span>
        </button>
      </nav>

      <div class="topbar-actions">
        <el-switch
          class="theme-switch series-status-heading-switch"
          :model-value="state.theme === 'dark'"
          inline-prompt
          active-text="深色"
          inactive-text="浅色"
          aria-label="切换界面主题"
          @change="setTheme"
        />
      </div>
    </header>

    <main class="app-main">
      <div v-if="isBooting" class="boot-state">
        <div class="boot-orb" aria-hidden="true"></div>
        <p>正在准备标注工作台</p>
      </div>

      <div v-else-if="pageError" class="page-error" role="alert">
        <div class="empty-visual error-visual" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none"><path d="M12 4 21 19H3L12 4Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M12 9v4m0 3h.01" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
        </div>
        <h1>工作台暂时无法加载</h1>
        <p>{{ pageError }}</p>
        <el-button type="primary" @click="reloadPage">重新加载</el-button>
      </div>

      <section
        v-else-if="state.view === 'annotate'"
        ref="annotationWorkspace"
        class="workspace annotation-workspace"
        :style="annotationWorkspaceStyle"
        aria-label="数据标注"
      >
        <aside class="panel project-panel">
          <div class="panel-heading panel-heading-separated">
            <div class="panel-heading-top">
              <div class="panel-heading-copy">
                <span class="eyebrow">WORKSPACE</span>
                <h2>项目</h2>
              </div>
              <el-tag size="small" effect="plain">{{ state.projects.length }}</el-tag>
            </div>
            <el-input
              v-model="projectLocator"
              class="panel-locate-input"
              size="small"
              clearable
              placeholder="定位"
              aria-label="定位项目"
            />
          </div>
          <div class="panel-scroll list-scroll" aria-label="项目列表" @scroll="showListScrollbar">
            <button
              v-for="project in state.projects"
              :key="project"
              class="nav-list-item"
              :data-project="project"
              :class="{ active: project === state.selectedProject }"
              type="button"
              :aria-current="project === state.selectedProject ? 'true' : undefined"
              @click="selectProject(project)"
            >
              <span class="selection-dot" aria-hidden="true"></span>
              <span class="nav-item-copy">
                <strong>{{ project }}</strong>
                <span
                  v-if="projectProgress[project]"
                  class="project-progress"
                  :aria-label="`标注进度 ${projectProgress[project].annotated}/${projectProgress[project].total}`"
                >
                  {{ projectProgress[project].annotated }}/{{ projectProgress[project].total }}
                </span>
              </span>
              <svg class="chevron-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m9 5 7 7-7 7" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
            </button>
            <el-empty v-if="!state.projects.length" :image-size="70" description="data 目录下还没有项目" />
          </div>
          <div
            class="column-resizer middle-resizer"
            role="separator"
            tabindex="0"
            aria-orientation="vertical"
            aria-label="调整项目栏与视频栏宽度"
            @pointerdown="startResize('sidebars', $event)"
            @keydown="handleResizerKeydown('sidebars', $event)"
          ></div>
        </aside>

        <aside class="panel video-panel">
          <div class="panel-heading panel-heading-separated">
            <div class="panel-heading-top">
              <div class="panel-heading-copy">
                <span class="eyebrow">MEDIA QUEUE</span>
                <h2>视频</h2>
              </div>
              <el-tag
                size="small"
                effect="plain"
                :aria-label="`${state.videos.length} 个视频`"
              >
                {{ state.videos.length }}
              </el-tag>
            </div>
            <div class="video-filter-controls">
              <el-input
                v-model="videoLocator"
                class="panel-locate-input"
                size="small"
                clearable
                placeholder="定位"
                aria-label="定位视频"
              />
              <el-select
                v-model="videoLabelFilter"
                class="video-label-filter-select"
                :class="{ 'has-value': Boolean(videoLabelFilter) }"
                size="small"
                clearable
                :disabled="!enabledLabelGroups.length"
                :placeholder="enabledLabelGroups.length ? '标签' : '暂无标签'"
                aria-label="按标签筛选视频"
                popper-class="video-label-filter-popper"
              >
                <el-option-group
                  v-for="group in enabledLabelGroups"
                  :key="group.id"
                  :label="group.name"
                >
                  <el-option
                    v-for="label in group.labels"
                    :key="label.id"
                    :label="label.name"
                    :value="labelFilterValue(group, label)"
                  >
                    <span class="video-label-filter-option">
                      <span class="video-label-filter-dot" :style="{ '--filter-label-color': label.color }"></span>
                      <span>{{ label.name }}</span>
                    </span>
                  </el-option>
                </el-option-group>
              </el-select>
            </div>
          </div>
          <div class="panel-scroll list-scroll" aria-label="视频列表" @scroll="showListScrollbar">
            <button
              v-for="video in filteredVideos"
              :key="video.path"
              class="video-list-item"
              :data-video-path="video.path"
              :class="{ active: video.path === state.selectedVideoPath }"
              type="button"
              :aria-current="video.path === state.selectedVideoPath ? 'true' : undefined"
              @click="selectVideo(video.path)"
            >
              <el-icon
                class="video-status-icon"
                :class="{ 'is-annotated': video.annotated }"
                role="img"
                :aria-label="video.annotated ? 'Annotated' : 'Unannotated'"
              >
                <CircleCheckFilled v-if="video.annotated" aria-hidden="true" />
                <Clock v-else aria-hidden="true" />
              </el-icon>
              <span class="video-item-copy">
                <strong>{{ video.name }}</strong>
                <span
                  v-if="videoLabels(video).length"
                  class="video-item-labels"
                  :aria-label="`已有标签：${videoLabelNames(video)}`"
                >
                  <span
                    v-for="label in videoLabels(video)"
                    :key="label.key"
                    class="video-item-label"
                    :style="{ '--label-color': label.color }"
                  >
                    <span class="video-label-dot" aria-hidden="true"></span>
                    <span>{{ label.name }}</span>
                  </span>
                </span>
                <span v-else class="video-item-labels is-empty" aria-label="无标注">
                  无标注
                </span>
              </span>
              <svg class="chevron-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m9 5 7 7-7 7" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
            </button>
            <el-empty v-if="!state.videos.length" :image-size="70" description="当前项目没有视频" />
            <el-empty v-else-if="!filteredVideos.length" :image-size="70" description="该标签暂无视频" />
          </div>
          <div class="progress-summary">
            <div><span>标注进度</span><strong>{{ annotatedCount }}/{{ state.videos.length }}</strong></div>
            <el-progress :percentage="progressPercent" :show-text="false" :stroke-width="5" />
          </div>
          <div
            class="column-resizer console-resizer"
            role="separator"
            tabindex="0"
            aria-orientation="vertical"
            aria-label="调整视频栏与控制台宽度"
            @pointerdown="startResize('video-console', $event)"
            @keydown="handleResizerKeydown('video-console', $event)"
          ></div>
        </aside>

        <section class="console-column" :style="consoleColumnStyle" aria-label="视频标注控制台">
          <div class="console-toolbar surface-glass">
            <div class="console-title">
              <span class="eyebrow">ANNOTATION CONSOLE</span>
              <h1>{{ selectedVideoName || '选择视频开始标注' }}</h1>
            </div>
            <div class="playback-options" aria-label="播放设置">
              <el-switch
                class="playback-switch"
                v-model="state.autoPlay"
                inline-prompt
                active-text="自动"
                inactive-text="手动"
                aria-label="自动播放"
                @change="onAutoPlayChange"
              />
              <el-switch
                class="playback-switch"
                v-model="state.loopPlay"
                inline-prompt
                active-text="循环"
                inactive-text="单次"
                aria-label="循环播放"
                @change="onLoopPlayChange"
              />
            </div>
          </div>

          <div class="video-stage-shell">
            <div class="video-stage" :class="{ 'has-video': hasVideo }">
              <video v-if="hasVideo" ref="videoPlayer" controls preload="metadata" @loadedmetadata="requestAutoPlay"></video>
              <div v-else class="video-empty">
                <div class="empty-visual" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none"><path d="M5 6.5A2.5 2.5 0 0 1 7.5 4h9A2.5 2.5 0 0 1 19 6.5v11a2.5 2.5 0 0 1-2.5 2.5h-9A2.5 2.5 0 0 1 5 17.5v-11Z" stroke="currentColor" stroke-width="1.5"/><path d="m10 9 5 3-5 3V9Z" fill="currentColor"/></svg>
                </div>
                <h2>选择一个视频开始标注</h2>
                <p>从左侧队列中选择视频，使用快捷键快速浏览与标注。</p>
              </div>
              <div v-if="hasVideo" class="video-overlay" aria-hidden="true">
                <span class="live-indicator"><span></span> PREVIEW</span>
                <span class="mono">{{ playbackRate }}×</span>
              </div>
            </div>
            <div
              class="horizontal-resizer"
              role="separator"
              tabindex="0"
              aria-orientation="horizontal"
              aria-label="调整视频区域与标签区域高度"
              @pointerdown="startResize('video-labels', $event)"
              @keydown="handleResizerKeydown('video-labels', $event)"
            ></div>
          </div>

          <section class="annotation-panel panel" aria-label="标签选择">
            <div class="section-heading">
              <div>
                <span class="eyebrow">LABELS</span>
                <h2>请选择标签</h2>
              </div>
              <div class="save-stack">
                <el-button class="save-nav-button save-previous-button" aria-keyshortcuts="ArrowUp" :disabled="!relativeVideo(-1)" @click="moveVideo(-1)">
                  上一条
                </el-button>
                <el-button class="save-nav-button save-next-button" aria-keyshortcuts="ArrowDown" :disabled="!relativeVideo(1)" @click="moveVideo(1)">
                  下一条
                </el-button>
                <div class="save-divider" aria-hidden="true"></div>
                <el-button class="save-button" type="primary" aria-keyshortcuts="/" :loading="state.savingAction === 'save'" :disabled="!hasVideo" @click="saveCurrent(false)">保存</el-button>
                <el-button class="continue-button" type="primary" aria-keyshortcuts="Enter" :loading="state.savingAction === 'next'" :disabled="!hasVideo" @click="saveCurrent(true)">继续</el-button>
              </div>
            </div>
            <div class="label-workspace">
              <div class="series-grid">
                <article v-for="(series, index) in activeSeries" :key="series.id" class="series-card">
                  <div class="series-card-head">
                    <div class="series-title-wrap">
                      <span class="series-index">{{ formatSeriesIndex(index) }}</span>
                      <strong>{{ series.name }}</strong>
                    </div>
                    <span class="series-count">{{ activeLabels(series).length }} options</span>
                  </div>
                  <div class="pill-row">
                    <el-button
                      v-for="label in activeLabels(series)"
                      :key="label.id"
                      class="label-chip"
                      :class="{ selected: isLabelSelected(series, label) }"
                      :style="{ '--pill-color': label.color }"
                      type="default"
                      :aria-pressed="isLabelSelected(series, label)"
                      @click="toggleLabel(series, label)"
                    >
                      <span class="chip-color" aria-hidden="true"></span>
                      <span>{{ label.name }}</span>
                      <kbd v-if="label.hotkey">{{ label.hotkey }}</kbd>
                    </el-button>
                    <el-button v-if="hasDisabledValue(series)" class="label-chip disabled-value" disabled>已停用：{{ selectedValue(series) }}</el-button>
                  </div>
                </article>
                <el-empty v-if="!activeSeries.length" :image-size="80" description="没有启用的标签系列" />
              </div>
            </div>
          </section>
        </section>
      </section>

      <section v-else class="workspace label-manager" :style="labelManagerStyle" aria-label="标签管理">
        <aside class="panel series-panel">
          <div class="panel-heading panel-heading-separated">
            <div>
              <span class="eyebrow">CONFIGURATION</span>
              <h2>标签系列</h2>
            </div>
            <el-tag
              size="small"
              effect="plain"
              :aria-label="`${state.labelsConfig.series.length} 个标签系列`"
            >
              {{ state.labelsConfig.series.length }}
            </el-tag>
          </div>
          <div class="panel-scroll list-scroll" aria-label="标签系列列表" @scroll="showListScrollbar">
            <button
              v-for="series in sortedSeries()"
              :key="series.id"
              class="series-list-item"
              :class="{
                active: series.id === state.selectedSeriesId,
                'is-pressing': series.id === seriesDrag.pressedId && series.id !== seriesDrag.sourceId,
                'is-dragging': series.id === seriesDrag.sourceId,
                'is-drag-over': series.id === seriesDrag.overId && series.id !== seriesDrag.sourceId,
              }"
              type="button"
              :data-series-id="series.id"
              :aria-current="series.id === state.selectedSeriesId ? 'true' : undefined"
              :aria-grabbed="series.id === seriesDrag.sourceId ? 'true' : 'false'"
              title="按住拖动以调整顺序"
              @click="selectSeriesFromList(series, $event)"
              @pointerdown="startSeriesPointerDrag(series, $event)"
            >
              <span class="series-list-index">{{ formatSeriesIndex(sortedSeries().indexOf(series)) }}</span>
              <span class="series-list-copy">
                <strong>{{ series.name || '未命名系列' }}</strong>
                <span>{{ series.labels.length }} 个标签</span>
              </span>
              <span class="series-state-dot" :class="{ off: !series.enabled }" aria-hidden="true"></span>
            </button>
            <el-empty v-if="!state.labelsConfig.series.length" :image-size="70" description="还没有标签系列" />
          </div>
          <div class="series-panel-footer">
            <el-button class="continue-button" type="primary" @click="addSeries" aria-label="新增标签系列">新增</el-button>
          </div>
          <div
            class="column-resizer manager-resizer"
            role="separator"
            tabindex="0"
            aria-orientation="vertical"
            aria-label="调整标签系列与配置区域宽度"
            @pointerdown="startResize('label-manager', $event)"
            @keydown="handleResizerKeydown('label-manager', $event)"
          ></div>
        </aside>

        <section class="manager-detail panel">
          <div class="manager-scroll">
            <template v-if="selectedSeries">
              <div class="settings-card">
                <div class="settings-card-heading">
                  <div class="settings-card-title">
                    <span class="eyebrow">IDENTITY</span>
                    <div class="settings-card-title-row">
                      <h2>系列设置</h2>
                      <el-input
                        class="series-name-heading-input"
                        :model-value="selectedSeries.name"
                        aria-label="标签系列显示名"
                        @update:model-value="value => updateSelectedSeries('name', value)"
                      />
                    </div>
                  </div>
                  <div class="settings-card-actions">
                    <el-switch
                      class="series-status-heading-switch"
                      :model-value="selectedSeries.enabled"
                      inline-prompt
                      active-text="启用"
                      inactive-text="停用"
                      aria-label="标签系列状态"
                      @update:model-value="value => updateSelectedSeries('enabled', value)"
                    />
                    <el-button class="add-series-label-button" type="success" @click="addLabel">
                      新增标签
                    </el-button>
                    <el-button class="delete-button" type="danger" @click="deleteSeries">
                      删除系列
                    </el-button>
                    <el-button class="config-save-button" type="primary" :loading="state.configSaving" :disabled="!selectedSeries" @click="saveLabelConfig">
                      保存配置
                    </el-button>
                  </div>
                </div>
              </div>

              <div class="label-table-section">
                <div class="table-section-heading">
                  <div>
                    <span class="eyebrow">LABEL DEFINITIONS</span>
                    <h2>标签定义</h2>
                  </div>
                  <span class="table-count">{{ selectedLabels.length }} labels</span>
                </div>
                <el-table
                  class="label-table"
                  :class="{ 'is-label-dragging': Boolean(labelDrag.sourceId) }"
                  :data="selectedLabels"
                  row-key="id"
                  empty-text="该系列还没有标签"
                  @scroll="showListScrollbar"
                >
                  <el-table-column label="标签名" min-width="180">
                    <template #default="{ row }">
                      <div
                        class="label-name-cell"
                        :class="{
                          'is-label-pressing': row.id === labelDrag.pressedId && row.id !== labelDrag.sourceId,
                          'is-label-dragging': row.id === labelDrag.sourceId,
                          'is-label-drag-over': row.id === labelDrag.overId && row.id !== labelDrag.sourceId,
                        }"
                        :data-label-id="row.id"
                      >
                        <button
                          class="label-drag-handle"
                          :class="{
                            'is-label-pressing': row.id === labelDrag.pressedId && row.id !== labelDrag.sourceId,
                            'is-label-dragging': row.id === labelDrag.sourceId,
                          }"
                          type="button"
                          aria-label="拖动标签以调整顺序"
                          title="按住拖动以调整标签顺序"
                          @pointerdown="startLabelPointerDrag(row, $event)"
                        >
                          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                            <path d="M5 7.5h14M5 12h14M5 16.5h14" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
                          </svg>
                        </button>
                        <el-input class="label-name-input" :model-value="row.name" aria-label="标签名" @update:model-value="value => updateLabelField(row, 'name', value)" />
                      </div>
                    </template>
                  </el-table-column>
                  <el-table-column label="定义" min-width="320">
                    <template #default="{ row }">
                      <el-input class="label-description-input" :model-value="row.description" aria-label="标签定义" placeholder="补充定义" @update:model-value="value => updateLabelField(row, 'description', value)" />
                    </template>
                  </el-table-column>
                  <el-table-column label="快捷键" width="110">
                    <template #default="{ row }">
                      <el-input :model-value="row.hotkey" maxlength="1" aria-label="标签快捷键" @update:model-value="value => updateLabelField(row, 'hotkey', value)" />
                    </template>
                  </el-table-column>
                  <el-table-column label="颜色" width="86" align="center">
                    <template #default="{ row }">
                      <el-color-picker class="row-color-picker" v-model="row.color" size="small" aria-label="标签颜色" />
                    </template>
                  </el-table-column>
                  <el-table-column label="状态" width="100" align="center">
                    <template #default="{ row }">
                      <el-switch class="row-status-switch" v-model="row.enabled" aria-label="标签状态" />
                    </template>
                  </el-table-column>
                  <el-table-column label="" width="72" align="right">
                    <template #default="{ row }">
                      <el-button class="row-delete-button" type="danger" aria-label="删除标签" title="删除标签" @click="deleteLabel(row.id)">
                        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                          <path d="M5 7h14M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7m-8 0 .75 12.25A1.9 1.9 0 0 0 9.65 21h4.7a1.9 1.9 0 0 0 1.9-1.75L17 7M10 11v6m4-6v6" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" />
                        </svg>
                      </el-button>
                    </template>
                  </el-table-column>
                </el-table>
              </div>
            </template>

            <div v-else class="manager-empty">
              <el-empty :image-size="100" description="选择或新增一个标签系列" />
            </div>
          </div>
        </section>
      </section>
    </main>

    <footer class="app-footer">
      <div class="shortcut-strip" :aria-label="state.view === 'labels' ? undefined : '快捷键提示'">
        <template v-if="state.view !== 'labels'">
          <span><kbd>Space</kbd> 播放/暂停</span>
          <span><kbd>←</kbd><kbd>→</kbd> 逐帧</span>
          <span><kbd>J</kbd><kbd>L</kbd> 快退/快进</span>
          <span><kbd>↑</kbd><kbd>↓</kbd> 上一条 下一条</span>
          <span><kbd>/</kbd> 保存</span>
          <span><kbd>Enter</kbd> 继续</span>
          <span><kbd>1</kbd><kbd>2</kbd><kbd>3</kbd> 调速</span>
        </template>
        <span v-if="notice" class="notice-chip" role="status" aria-live="polite">
          <span class="notice-dot" aria-hidden="true"></span>
          <span>{{ notice }}</span>
        </span>
      </div>
    </footer>
  </div>

</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { CircleCheckFilled, Clock } from '@element-plus/icons-vue';

import {
  toggleSeriesLabel,
} from './uiState.js';

const state = reactive({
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
  savingAction: '',
  configSaving: false,
});
const videoPlayer = ref(null);
const isBooting = ref(true);
const pageError = ref('');
const notice = ref('');
const playbackRate = ref(1);
const projectLocator = ref('');
const videoLocator = ref('');
const videoLabelFilter = ref('');
const annotationWorkspace = ref(null);
const layout = reactive({
  projectWidth: 0,
  videoWidth: 0,
  videoHeight: 0,
});
const managerLayout = reactive({
  seriesWidth: 0,
});
const projectProgress = reactive({});
let pendingWorkspaceLayout = null;
let pendingManagerSeriesWidth = 0;
let resizeSession = null;
let noticeTimer;
let projectLocationSequence = 0;
const scrollbarTimers = new WeakMap();
const seriesDrag = reactive({
  pressedId: '',
  sourceId: '',
  overId: '',
});
let seriesPointerSession = null;
let suppressNextSeriesClick = false;
let seriesClickResetTimer;
const labelDrag = reactive({
  pressedId: '',
  sourceId: '',
  overId: '',
});
let labelPointerSession = null;

const sortedSeries = () => [...state.labelsConfig.series].sort(
  (a, b) => (a.order || 0) - (b.order || 0),
);
const selectedSeries = computed(
  () => state.labelsConfig.series.find((series) => series.id === state.selectedSeriesId) || null,
);
const selectedLabels = computed(() => sortedLabels(selectedSeries.value));
const activeSeries = computed(() => sortedSeries().filter((series) => series.enabled));
const enabledLabelGroups = computed(() => activeSeries.value
  .map((series) => ({
    id: series.id,
    name: series.name,
    labels: activeLabels(series),
  }))
  .filter((group) => group.labels.length));
const currentVideo = computed(
  () => state.videos.find((video) => video.path === state.selectedVideoPath) || null,
);
const selectedVideoLabelFilter = computed(() => {
  if (!videoLabelFilter.value) return null;
  const [seriesId, labelId] = videoLabelFilter.value.split('::');
  const group = enabledLabelGroups.value.find((item) => item.id === seriesId);
  const label = group?.labels.find((item) => item.id === labelId);
  return label ? { seriesName: group.name, labelName: label.name } : null;
});
const filteredVideos = computed(() => {
  const filter = selectedVideoLabelFilter.value;
  if (!filter) return state.videos;
  return state.videos.filter((video) => video.labels?.[filter.seriesName] === filter.labelName);
});
const selectedVideoName = computed(() => currentVideo.value?.name || '');
const hasVideo = computed(() => Boolean(state.selectedVideoPath));
const annotatedCount = computed(() => state.videos.filter((video) => video.annotated).length);
const progressPercent = computed(() => (
  state.videos.length
    ? Math.round((annotatedCount.value / state.videos.length) * 100)
    : 0
));
const annotationWorkspaceStyle = computed(() => {
  if (!layout.projectWidth || !layout.videoWidth) return undefined;
  return {
    gridTemplateColumns: `${layout.projectWidth}px ${layout.videoWidth}px minmax(0, 1fr)`,
  };
});
const labelManagerStyle = computed(() => {
  if (!managerLayout.seriesWidth) return undefined;
  return {
    gridTemplateColumns: `${managerLayout.seriesWidth}px minmax(0, 1fr)`,
  };
});
const consoleColumnStyle = computed(() => {
  if (!layout.videoHeight) return undefined;
  return {
    gridTemplateRows: `max-content ${layout.videoHeight}px minmax(180px, auto)`,
  };
});

watch(projectLocator, locateProject);
watch(videoLocator, locateVideo);
watch(enabledLabelGroups, () => {
  if (videoLabelFilter.value && !selectedVideoLabelFilter.value) {
    videoLabelFilter.value = '';
  }
});

function workspaceMeasurements() {
  const workspace = annotationWorkspace.value;
  if (!workspace) return null;

  const [projectPanel, videoPanel, consoleColumn] = workspace.children;
  if (!projectPanel || !videoPanel || !consoleColumn) return null;

  const [consoleToolbar, videoStageShell, annotationPanel] = consoleColumn.children;
  if (!consoleToolbar || !videoStageShell || !annotationPanel) return null;

  const workspaceStyle = getComputedStyle(workspace);
  const consoleStyle = getComputedStyle(consoleColumn);
  return {
    workspaceWidth: workspace.getBoundingClientRect().width,
    gap: Number.parseFloat(workspaceStyle.columnGap) || 16,
    projectWidth: projectPanel.getBoundingClientRect().width,
    videoWidth: videoPanel.getBoundingClientRect().width,
    consoleWidth: consoleColumn.getBoundingClientRect().width,
    consoleHeight: consoleColumn.getBoundingClientRect().height,
    toolbarHeight: consoleToolbar.getBoundingClientRect().height,
    videoHeight: videoStageShell.getBoundingClientRect().height,
    consoleRowGap: Number.parseFloat(consoleStyle.rowGap) || 12,
    videoMinHeight: 240,
    annotationMinHeight: 180,
    sideColumnMin: window.innerWidth <= 1240 ? 180 : 196,
    consoleMin: 420,
  };
}

function labelManagerMeasurements() {
  const manager = document.querySelector('.label-manager');
  if (!manager) return null;

  const [seriesPanel, managerDetail] = manager.children;
  if (!seriesPanel || !managerDetail) return null;

  const managerStyle = getComputedStyle(manager);
  return {
    managerWidth: manager.getBoundingClientRect().width,
    gap: Number.parseFloat(managerStyle.columnGap) || 12,
    seriesWidth: seriesPanel.getBoundingClientRect().width,
    seriesMin: window.innerWidth <= 1240 ? 180 : 196,
    detailMin: 420,
  };
}

async function selectView(view) {
  state.view = view;
  await nextTick();
  if (view === 'labels') restoreLabelManagerLayout();
  syncListOverflows();
}

function restoreLabelManagerLayout() {
  if (!pendingManagerSeriesWidth) return;

  const measurements = labelManagerMeasurements();
  if (!measurements) return;

  const maximumSeriesWidth = Math.max(
    measurements.seriesMin,
    measurements.managerWidth - measurements.gap - measurements.detailMin,
  );
  managerLayout.seriesWidth = Math.round(
    clamp(pendingManagerSeriesWidth, measurements.seriesMin, maximumSeriesWidth),
  );
  pendingManagerSeriesWidth = 0;
}

function clamp(value, minimum, maximum) {
  return Math.max(minimum, Math.min(value, maximum));
}

function applyColumnResize(type, delta, measurements = workspaceMeasurements()) {
  if (!measurements) return;

  const projectWidth = layout.projectWidth || measurements.projectWidth;
  const videoWidth = layout.videoWidth || measurements.videoWidth;

  if (type === 'sidebars') {
    const maximumDelta = videoWidth - measurements.sideColumnMin;
    const minimumDelta = measurements.sideColumnMin - projectWidth;
    const safeDelta = clamp(delta, minimumDelta, maximumDelta);
    const nextProjectWidth = projectWidth + safeDelta;
    const nextVideoWidth = videoWidth - safeDelta;

    if (nextProjectWidth + nextVideoWidth + (measurements.gap * 2) + measurements.consoleMin > measurements.workspaceWidth) {
      return;
    }

    layout.projectWidth = Math.round(nextProjectWidth);
    layout.videoWidth = Math.round(nextVideoWidth);
    return;
  }

  if (type !== 'video-console') return;

  const maximumDelta = measurements.consoleWidth - measurements.consoleMin;
  const minimumDelta = measurements.sideColumnMin - videoWidth;
  const safeDelta = clamp(delta, minimumDelta, maximumDelta);
  const nextVideoWidth = videoWidth + safeDelta;

  if (projectWidth + nextVideoWidth + (measurements.gap * 2) + measurements.consoleMin > measurements.workspaceWidth) {
    return;
  }

  layout.projectWidth = Math.round(projectWidth);
  layout.videoWidth = Math.round(nextVideoWidth);
}

function applyManagerResize(delta, measurements = labelManagerMeasurements()) {
  if (!measurements) return;

  const seriesWidth = managerLayout.seriesWidth || measurements.seriesWidth;
  const maximumSeriesWidth = Math.max(
    measurements.seriesMin,
    measurements.managerWidth - measurements.gap - measurements.detailMin,
  );
  const safeDelta = clamp(
    delta,
    measurements.seriesMin - seriesWidth,
    maximumSeriesWidth - seriesWidth,
  );

  managerLayout.seriesWidth = Math.round(seriesWidth + safeDelta);
}

function applyRowResize(delta, measurements = workspaceMeasurements()) {
  if (!measurements) return;

  const videoHeight = layout.videoHeight || measurements.videoHeight;
  const minimumVideoHeight = measurements.videoMinHeight;
  const maximumVideoHeight = Math.max(
    minimumVideoHeight,
    measurements.consoleHeight
      - measurements.toolbarHeight
      - (measurements.consoleRowGap * 2)
      - measurements.annotationMinHeight,
  );
  const safeDelta = clamp(
    delta,
    minimumVideoHeight - videoHeight,
    maximumVideoHeight - videoHeight,
  );

  layout.videoHeight = Math.round(videoHeight + safeDelta);
}

function startResize(type, event) {
  if (!['sidebars', 'video-console', 'video-labels', 'label-manager'].includes(type)) return;
  if (event.pointerType === 'mouse' && event.button !== 0) return;

  const measurements = type === 'label-manager'
    ? labelManagerMeasurements()
    : workspaceMeasurements();
  if (!measurements) return;

  if (type === 'label-manager') {
    managerLayout.seriesWidth = Math.round(measurements.seriesWidth);
  } else if (type === 'video-labels') {
    layout.videoHeight = Math.round(measurements.videoHeight);
  } else {
    layout.projectWidth = Math.round(measurements.projectWidth);
    layout.videoWidth = Math.round(measurements.videoWidth);
  }

  resizeSession = {
    type,
    startX: event.clientX,
    startY: event.clientY,
    projectWidth: layout.projectWidth,
    videoWidth: layout.videoWidth,
    videoHeight: layout.videoHeight,
    seriesWidth: managerLayout.seriesWidth,
    measurements,
    element: event.currentTarget,
    pointerId: event.pointerId,
  };

  event.preventDefault();
  if (typeof event.currentTarget?.setPointerCapture === 'function' && event.pointerId != null) {
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  event.currentTarget?.classList.add('is-active');
  document.body.classList.add('is-resizing');
  document.body.classList.toggle('is-row-resizing', type === 'video-labels');
  document.body.classList.toggle('is-column-resizing', type !== 'video-labels');
  window.addEventListener('pointermove', handleResize);
  window.addEventListener('pointerup', stopResize);
  window.addEventListener('pointercancel', stopResize);
}

function handleResize(event) {
  if (!resizeSession) return;

  const {
    type,
    startX,
    startY,
    projectWidth,
    videoWidth,
    videoHeight,
    seriesWidth,
    measurements,
  } = resizeSession;

  if (type === 'label-manager') {
    managerLayout.seriesWidth = seriesWidth;
    applyManagerResize(event.clientX - startX, measurements);
  } else if (type === 'video-labels') {
    layout.videoHeight = videoHeight;
    applyRowResize(event.clientY - startY, measurements);
  } else {
    layout.projectWidth = projectWidth;
    layout.videoWidth = videoWidth;
    applyColumnResize(type, event.clientX - startX, measurements);
  }
  event.preventDefault();
}

function stopResize() {
  if (!resizeSession) return;

  const { type, element, pointerId } = resizeSession;
  if (element && pointerId != null && element.hasPointerCapture?.(pointerId)) {
    element.releasePointerCapture(pointerId);
  }
  element?.classList.remove('is-active');
  resizeSession = null;
  document.body.classList.remove('is-resizing');
  document.body.classList.remove('is-row-resizing', 'is-column-resizing');
  window.removeEventListener('pointermove', handleResize);
  window.removeEventListener('pointerup', stopResize);
  window.removeEventListener('pointercancel', stopResize);
  saveWorkspaceLayout();
}

function handleResizerKeydown(type, event) {
  const isVerticalResize = type === 'video-labels';
  const allowedKeys = isVerticalResize
    ? ['ArrowUp', 'ArrowDown']
    : ['ArrowLeft', 'ArrowRight'];
  if (!allowedKeys.includes(event.key)) return;

  event.preventDefault();
  event.stopPropagation();
  const step = event.shiftKey ? 32 : 16;
  const direction = isVerticalResize
    ? (event.key === 'ArrowDown' ? 1 : -1)
    : (event.key === 'ArrowRight' ? 1 : -1);
  if (isVerticalResize) applyRowResize(step * direction);
  else if (type === 'label-manager') applyManagerResize(step * direction);
  else applyColumnResize(type, step * direction);
  saveWorkspaceLayout();
}

function resetWorkspaceLayout() {
  if (resizeSession) return;
  layout.projectWidth = 0;
  layout.videoWidth = 0;
  layout.videoHeight = 0;
  managerLayout.seriesWidth = 0;
}

function saveWorkspaceLayout() {
  savePreferences();
}

function showListScrollbar(event) {
  const element = event?.currentTarget || document.querySelector('.label-table .el-scrollbar__wrap');
  const scrollbar = element?.closest('.el-scrollbar');
  const hasOverflow = element && element.scrollHeight > element.clientHeight + 1;
  element?.classList.toggle('has-overflow', Boolean(hasOverflow));
  scrollbar?.classList.toggle('has-overflow', Boolean(hasOverflow));
  if (!hasOverflow) {
    element?.classList.remove('is-scroll-active');
    scrollbar?.classList.remove('is-scroll-active');
    return;
  }

  element.classList.add('is-scroll-active');
  scrollbar?.classList.add('is-scroll-active');
  const existingTimer = scrollbarTimers.get(element);
  if (existingTimer) window.clearTimeout(existingTimer);

  const timer = window.setTimeout(() => {
    element.classList.remove('is-scroll-active');
    scrollbar?.classList.remove('is-scroll-active');
    scrollbarTimers.delete(element);
  }, 760);
  scrollbarTimers.set(element, timer);
}

function syncListOverflows() {
  const scrollElements = [
    ...document.querySelectorAll('.project-panel .panel-scroll, .video-panel .panel-scroll, .series-panel .panel-scroll'),
    ...document.querySelectorAll('.label-table .el-scrollbar__wrap'),
  ];
  scrollElements.forEach((element) => {
    const scrollbar = element.closest('.el-scrollbar');
    const hasOverflow = element.scrollHeight > element.clientHeight + 1;
    element.classList.toggle('has-overflow', hasOverflow);
    scrollbar?.classList.toggle('has-overflow', hasOverflow);
    if (!hasOverflow) {
      element.classList.remove('is-scroll-active');
      scrollbar?.classList.remove('is-scroll-active');
    }
  });
}

function loadPreferences() {
  const preferences = readPreferences();
  state.theme = preferences.theme === 'dark' ? 'dark' : 'light';
  state.autoPlay = Boolean(preferences.autoPlay);
  state.loopPlay = Boolean(preferences.loopPlay);
  const savedLayout = preferences.workspaceLayout;
  const projectWidth = Number(savedLayout?.projectWidth);
  const videoWidth = Number(savedLayout?.videoWidth);
  const videoHeight = Number(savedLayout?.videoHeight);
  const labelManagerSeriesWidth = Number(savedLayout?.labelManagerSeriesWidth);
  pendingManagerSeriesWidth = Number.isFinite(labelManagerSeriesWidth) && labelManagerSeriesWidth > 0
    ? labelManagerSeriesWidth
    : 0;
  pendingWorkspaceLayout = Number.isFinite(projectWidth)
    && Number.isFinite(videoWidth)
    && projectWidth > 0
    && videoWidth > 0
    ? {
      projectWidth,
      videoWidth,
      videoHeight: Number.isFinite(videoHeight) && videoHeight > 0 ? videoHeight : 0,
    }
    : null;
}

function restoreWorkspaceLayout() {
  if (!pendingWorkspaceLayout) return;

  const measurements = workspaceMeasurements();
  if (!measurements) return;

  const { projectWidth, videoWidth, videoHeight } = pendingWorkspaceLayout;
  const availableSideWidth = measurements.workspaceWidth
    - (measurements.gap * 2)
    - measurements.consoleMin;
  const fitsViewport = projectWidth >= measurements.sideColumnMin
    && videoWidth >= measurements.sideColumnMin
    && projectWidth + videoWidth <= availableSideWidth;

  if (fitsViewport) {
    layout.projectWidth = Math.round(projectWidth);
    layout.videoWidth = Math.round(videoWidth);

    const minimumVideoHeight = measurements.videoMinHeight;
    const maximumVideoHeight = Math.max(
      minimumVideoHeight,
      measurements.consoleHeight
        - measurements.toolbarHeight
        - (measurements.consoleRowGap * 2)
        - measurements.annotationMinHeight,
    );
    if (videoHeight >= minimumVideoHeight && videoHeight <= maximumVideoHeight) {
      layout.videoHeight = Math.round(videoHeight);
    }
  }
  pendingWorkspaceLayout = null;
}

function applyTheme() {
  document.documentElement.dataset.theme = state.theme;
  const themeColor = document.querySelector('meta[name="theme-color"]');
  themeColor?.setAttribute(
    'content',
    state.theme === 'dark' ? '#000000' : '#ffffff',
  );
}

function setTheme(value) {
  state.theme = value ? 'dark' : 'light';
  applyTheme();
  savePreferences();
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
    const preferences = readPreferences();
    preferences.theme = state.theme;
    preferences.autoPlay = state.autoPlay;
    preferences.loopPlay = state.loopPlay;
    const workspaceLayout = preferences.workspaceLayout && typeof preferences.workspaceLayout === 'object'
      ? { ...preferences.workspaceLayout }
      : {};
    if (layout.projectWidth && layout.videoWidth) {
      Object.assign(workspaceLayout, {
        projectWidth: layout.projectWidth,
        videoWidth: layout.videoWidth,
      });
      if (layout.videoHeight) workspaceLayout.videoHeight = layout.videoHeight;
      else delete workspaceLayout.videoHeight;
    }
    if (managerLayout.seriesWidth) {
      workspaceLayout.labelManagerSeriesWidth = managerLayout.seriesWidth;
    }
    if (Object.keys(workspaceLayout).length) {
      preferences.workspaceLayout = workspaceLayout;
    }
    localStorage.setItem('annotationPlatformPreferences', JSON.stringify(preferences));
  } catch {
    // Keep annotation usable when browser storage is unavailable.
  }
}

async function init() {
  loadPreferences();
  applyTheme();
  try {
    await loadLabels();
    await loadProjects();
  } catch (error) {
    pageError.value = error.message || '请检查本地服务是否正常运行。';
    ElMessage.error(pageError.value);
  } finally {
    isBooting.value = false;
    await nextTick();
    restoreWorkspaceLayout();
    await nextTick();
    if (state.view === 'labels') restoreLabelManagerLayout();
    syncListOverflows();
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
  const projectVideos = await Promise.all(
    projects.map(async (project) => {
      const { videos } = await api(`/api/projects/${encodeURIComponent(project)}/videos`);
      return { project, videos };
    }),
  );
  projectVideos.forEach(({ project, videos }) => {
    setProjectProgress(project, videos);
  });
  if (!state.selectedProject && projects[0]) {
    await selectProject(projects[0]);
  }
}

function scrollLocatedItem(selector, predicate) {
  const item = [...document.querySelectorAll(selector)].find(predicate);
  if (!item) return;
  const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  item.scrollIntoView({
    behavior: prefersReducedMotion ? 'auto' : 'smooth',
    block: 'nearest',
    inline: 'nearest',
  });
}

function scrollSelectedVideoIntoView() {
  if (!state.selectedVideoPath) return;
  scrollLocatedItem(
    '.video-panel .video-list-item',
    (item) => item.dataset.videoPath === state.selectedVideoPath,
  );
}

async function locateProject(value) {
  const keyword = value.trim().toLocaleLowerCase();
  if (!keyword) return;
  const project = state.projects.find((item) => item.toLocaleLowerCase().includes(keyword));
  if (!project) return;

  const locationSequence = ++projectLocationSequence;
  if (project !== state.selectedProject) {
    await selectProject(project, locationSequence);
    if (locationSequence !== projectLocationSequence) return;
  }
  await nextTick();
  if (locationSequence !== projectLocationSequence) return;
  scrollLocatedItem('.project-panel .nav-list-item', (item) => item.dataset.project === project);
}

async function locateVideo(value) {
  const keyword = value.trim().toLocaleLowerCase();
  if (!keyword) return;
  const video = filteredVideos.value.find((item) => (item.name || '').toLocaleLowerCase().includes(keyword));
  if (!video) return;

  if (video.path !== state.selectedVideoPath) {
    await selectVideo(video.path);
  }
  await nextTick();
  scrollLocatedItem('.video-panel .video-list-item', (item) => item.dataset.videoPath === video.path);
}

async function selectProject(project, locateSequence = null) {
  if (locateSequence === null) {
    projectLocationSequence += 1;
  } else if (locateSequence !== projectLocationSequence) {
    return;
  }
  state.selectedProject = project;
  state.selectedVideoPath = '';
  state.draftLabels = {};
  videoLocator.value = '';
  const { videos } = await api(`/api/projects/${encodeURIComponent(project)}/videos`);
  if (locateSequence !== null && locateSequence !== projectLocationSequence) return;
  state.videos = videos;
  setProjectProgress(project, videos);
  await nextTick();
  syncListOverflows();
  if (videos[0]) {
    await selectVideo(videos[0].path);
  }
}

function setProjectProgress(project, videos) {
  projectProgress[project] = {
    annotated: videos.filter((video) => video.annotated).length,
    total: videos.length,
  };
}

async function selectVideo(path) {
  state.selectedVideoPath = path;
  const video = currentVideo.value;
  state.draftLabels = { ...(video?.labels ?? {}) };
  await nextTick();
  scrollSelectedVideoIntoView();
  const player = videoPlayer.value;
  if (!player) return;
  player.src = `/media/${encodeURIComponent(path).replaceAll('%2F', '/')}`;
  player.loop = state.loopPlay;
  player.playbackRate = playbackRate.value;
  player.load();
  requestAutoPlay();
}

function requestAutoPlay() {
  const player = videoPlayer.value;
  if (!state.autoPlay || !player || !state.selectedVideoPath) return;
  const play = () => {
    if (player !== videoPlayer.value) return;
    player.play().catch(() => {
      player.muted = true;
      player.play().catch(() => {});
    });
  };
  if (player.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
    play();
    return;
  }
  player.addEventListener('loadedmetadata', play, { once: true });
  player.addEventListener('canplay', play, { once: true });
}

function onAutoPlayChange() {
  savePreferences();
  requestAutoPlay();
}

function onLoopPlayChange() {
  if (videoPlayer.value) videoPlayer.value.loop = state.loopPlay;
  savePreferences();
}

function sortedLabels(series) {
  return [...(series?.labels ?? [])].sort(
    (a, b) => (a.order || 0) - (b.order || 0),
  );
}

function activeLabels(series) {
  return sortedLabels(series).filter((label) => label.enabled);
}

function labelFilterValue(series, label) {
  return `${series.id}::${label.id}`;
}

function selectedValue(series) {
  return state.draftLabels[series.name] || '';
}

function isLabelSelected(series, label) {
  return selectedValue(series) === label.name;
}

function hasDisabledValue(series) {
  const value = selectedValue(series);
  return Boolean(value) && !activeLabels(series).some((label) => label.name === value);
}

function toggleLabel(series, label) {
  state.draftLabels = toggleSeriesLabel(state.draftLabels, series.name, label.name);
}

function videoLabels(video) {
  const labels = video?.labels ?? {};
  return sortedSeries().flatMap((series) => {
    const name = labels[series.name];
    if (!name) return [];
    const label = (series.labels ?? []).find((item) => item.name === name);
    return [{
      key: `${series.id}:${name}`,
      name,
      color: label?.color || '#94a3b8',
    }];
  });
}

function videoLabelNames(video) {
  return videoLabels(video).map((label) => label.name).join('、');
}

function formatSeriesIndex(index) {
  return String(index + 1).padStart(2, '0');
}

function applySeriesOrder(series) {
  series.forEach((item, index) => {
    item.order = index + 1;
  });
}

function selectSeriesFromList(series, event) {
  if (suppressNextSeriesClick) {
    event.preventDefault();
    event.stopPropagation();
    suppressNextSeriesClick = false;
    clearTimeout(seriesClickResetTimer);
    return;
  }
  state.selectedSeriesId = series.id;
}

function suppressSeriesListClick() {
  suppressNextSeriesClick = true;
  clearTimeout(seriesClickResetTimer);
  seriesClickResetTimer = setTimeout(() => {
    suppressNextSeriesClick = false;
  }, 450);
}

function removeSeriesPointerListeners() {
  window.removeEventListener('pointermove', handleSeriesPointerMove);
  window.removeEventListener('pointerup', handleSeriesPointerUp);
  window.removeEventListener('pointercancel', cancelSeriesPointerDrag);
  window.removeEventListener('blur', cancelSeriesPointerDrag);
}

function updateSeriesDragPreview(clientX, clientY) {
  const session = seriesPointerSession;
  if (!session?.preview) return;
  session.preview.style.transform = `translate3d(${Math.round(clientX - session.grabOffsetX)}px, ${Math.round(clientY - session.grabOffsetY)}px, 0)`;
}

function setSeriesDragTarget(target) {
  const session = seriesPointerSession;
  if (!session) return;
  const nextRow = target?.element || null;
  if (session.targetRow && session.targetRow !== nextRow) {
    session.targetRow.classList.remove('is-series-drag-over');
  }
  if (nextRow && nextRow !== session.sourceRow) {
    nextRow.classList.add('is-series-drag-over');
  }
  session.targetRow = nextRow;
}

function createSeriesDragPreview(session) {
  const row = session.sourceRow;
  if (!row) return;
  const rowRect = row.getBoundingClientRect();
  const preview = row.cloneNode(true);
  preview.classList.add('series-drag-preview');
  preview.setAttribute('aria-hidden', 'true');
  preview.tabIndex = -1;
  preview.removeAttribute('data-series-id');
  preview.removeAttribute('aria-current');
  preview.removeAttribute('aria-grabbed');
  preview.style.width = `${rowRect.width}px`;
  preview.style.height = `${rowRect.height}px`;
  preview.querySelectorAll('[id]').forEach((element) => element.removeAttribute('id'));
  preview.querySelectorAll('input, textarea, button').forEach((element) => {
    element.tabIndex = -1;
  });

  session.grabOffsetX = session.startX - rowRect.left;
  session.grabOffsetY = session.startY - rowRect.top;
  session.preview = preview;
  document.body.appendChild(preview);
  updateSeriesDragPreview(session.startX, session.startY);
}

function finishSeriesPointerDrag() {
  const session = seriesPointerSession;
  if (session?.element?.hasPointerCapture?.(session.pointerId)) {
    session.element.releasePointerCapture(session.pointerId);
  }
  session?.sourceRow?.classList.remove('is-series-drag-source');
  session?.targetRow?.classList.remove('is-series-drag-over');
  session?.preview?.remove();
  removeSeriesPointerListeners();
  seriesPointerSession = null;
  seriesDrag.pressedId = '';
  seriesDrag.sourceId = '';
  seriesDrag.overId = '';
  document.body.classList.remove('is-dragging-series');
}

function seriesElementAtPoint(clientX, clientY) {
  const candidates = typeof document.elementsFromPoint === 'function'
    ? document.elementsFromPoint(clientX, clientY)
    : [document.elementFromPoint(clientX, clientY)];
  const element = candidates
    .map((candidate) => candidate?.closest?.('.series-list-item'))
    .find((item) => item?.closest('.series-panel'));
  const items = [...document.querySelectorAll('.series-panel .series-list-item')];
  const listRect = document.querySelector('.series-panel .list-scroll')?.getBoundingClientRect();
  const isInsideList = listRect
    && clientX >= listRect.left
    && clientX <= listRect.right
    && clientY >= listRect.top
    && clientY <= listRect.bottom;
  const fallback = isInsideList
    ? items.find((item) => {
      const rect = item.getBoundingClientRect();
      return clientY <= rect.top + (rect.height / 2);
    }) || items[items.length - 1]
    : null;
  const target = element || fallback;
  if (!target) return null;
  const series = state.labelsConfig.series.find((item) => item.id === target.dataset.seriesId);
  return series ? { element: target, series } : null;
}

function startSeriesPointerDrag(series, event) {
  if (!event.isPrimary || (event.pointerType === 'mouse' && event.button !== 0)) return;
  if (seriesPointerSession) finishSeriesPointerDrag();

  const element = event.currentTarget;
  seriesPointerSession = {
    element,
    pointerId: event.pointerId,
    seriesId: series.id,
    startX: event.clientX,
    startY: event.clientY,
    active: false,
    sourceRow: element,
    targetRow: null,
    preview: null,
  };
  seriesDrag.pressedId = series.id;
  element.setPointerCapture?.(event.pointerId);
  window.addEventListener('pointermove', handleSeriesPointerMove, { passive: false });
  window.addEventListener('pointerup', handleSeriesPointerUp, { passive: false });
  window.addEventListener('pointercancel', cancelSeriesPointerDrag);
  window.addEventListener('blur', cancelSeriesPointerDrag);
}

function handleSeriesPointerMove(event) {
  const session = seriesPointerSession;
  if (!session || event.pointerId !== session.pointerId) return;

  if (!session.active) {
    const distance = Math.hypot(event.clientX - session.startX, event.clientY - session.startY);
    if (distance < 8) return;
    session.active = true;
    seriesDrag.sourceId = session.seriesId;
    seriesDrag.overId = session.seriesId;
    session.sourceRow?.classList.add('is-series-drag-source');
    createSeriesDragPreview(session);
    suppressSeriesListClick();
    document.body.classList.add('is-dragging-series');
  }

  event.preventDefault();
  const target = seriesElementAtPoint(event.clientX, event.clientY);
  seriesDrag.overId = target?.series.id || '';
  setSeriesDragTarget(target);
  updateSeriesDragPreview(event.clientX, event.clientY);
}

function reorderSeriesAtDrop(sourceId, target, clientY) {
  if (!target) return;
  const ordered = sortedSeries();
  const sourceIndex = ordered.findIndex((item) => item.id === sourceId);
  const targetIndex = ordered.findIndex((item) => item.id === target.series.id);
  if (sourceIndex < 0 || targetIndex < 0) return;

  let insertionIndex = targetIndex;
  const targetRect = target.element.getBoundingClientRect();
  if (clientY > targetRect.top + (targetRect.height / 2)) insertionIndex += 1;
  if (sourceIndex < insertionIndex) insertionIndex -= 1;

  if (sourceIndex !== insertionIndex) {
    const nextOrder = ordered.slice();
    const [movedSeries] = nextOrder.splice(sourceIndex, 1);
    nextOrder.splice(insertionIndex, 0, movedSeries);
    applySeriesOrder(nextOrder);
    showNotice('标签系列顺序已调整，请点击保存配置');
  }
}

function handleSeriesPointerUp(event) {
  const session = seriesPointerSession;
  if (!session || event.pointerId !== session.pointerId) return;

  if (session.active) {
    event.preventDefault();
    state.selectedSeriesId = session.seriesId;
    reorderSeriesAtDrop(
      session.seriesId,
      seriesElementAtPoint(event.clientX, event.clientY),
      event.clientY,
    );
  }
  finishSeriesPointerDrag();
}

function cancelSeriesPointerDrag() {
  finishSeriesPointerDrag();
}

function removeLabelPointerListeners() {
  window.removeEventListener('pointermove', handleLabelPointerMove);
  window.removeEventListener('pointerup', handleLabelPointerUp);
  window.removeEventListener('pointercancel', cancelLabelPointerDrag);
  window.removeEventListener('blur', cancelLabelPointerDrag);
}

function updateLabelDragPreview(clientX, clientY) {
  const session = labelPointerSession;
  if (!session?.preview) return;
  session.preview.style.transform = `translate3d(${Math.round(clientX - session.grabOffsetX)}px, ${Math.round(clientY - session.grabOffsetY)}px, 0)`;
}

function setLabelDragTarget(target) {
  const session = labelPointerSession;
  if (!session) return;
  const nextRow = target?.element.closest('tr') || null;
  if (session.targetRow && session.targetRow !== nextRow) {
    session.targetRow.classList.remove('is-label-drag-over');
  }
  if (nextRow && nextRow !== session.sourceRow) {
    nextRow.classList.add('is-label-drag-over');
  }
  session.targetRow = nextRow;
}

function createLabelDragPreview(session) {
  const row = session.sourceRow;
  if (!row) return;
  const rowRect = row.getBoundingClientRect();
  const cells = [...row.children];
  const preview = document.createElement('div');
  preview.className = 'label-drag-preview';
  preview.setAttribute('aria-hidden', 'true');
  preview.style.width = `${rowRect.width}px`;
  preview.style.height = `${rowRect.height}px`;
  preview.style.gridTemplateColumns = cells
    .map((cell) => `${cell.getBoundingClientRect().width}px`)
    .join(' ');

  cells.forEach((cell) => {
    const clone = cell.cloneNode(true);
    clone.classList.add('label-drag-preview-cell');
    clone.style.width = `${cell.getBoundingClientRect().width}px`;
    clone.style.height = `${rowRect.height}px`;
    clone.querySelectorAll('[id]').forEach((element) => element.removeAttribute('id'));
    clone.querySelectorAll('input, textarea, button').forEach((element) => {
      element.tabIndex = -1;
    });
    preview.appendChild(clone);
  });

  session.grabOffsetX = session.startX - rowRect.left;
  session.grabOffsetY = session.startY - rowRect.top;
  session.preview = preview;
  document.body.appendChild(preview);
  updateLabelDragPreview(session.startX, session.startY);
}

function finishLabelPointerDrag() {
  const session = labelPointerSession;
  if (session?.element?.hasPointerCapture?.(session.pointerId)) {
    session.element.releasePointerCapture(session.pointerId);
  }
  session?.sourceRow?.classList.remove('is-label-drag-source');
  session?.targetRow?.classList.remove('is-label-drag-over');
  session?.preview?.remove();
  removeLabelPointerListeners();
  labelPointerSession = null;
  labelDrag.pressedId = '';
  labelDrag.sourceId = '';
  labelDrag.overId = '';
  document.body.classList.remove('is-dragging-labels');
}

function labelElementAtPoint(clientX, clientY) {
  const candidates = typeof document.elementsFromPoint === 'function'
    ? document.elementsFromPoint(clientX, clientY)
    : [document.elementFromPoint(clientX, clientY)];
  const element = candidates
    .map((candidate) => candidate?.closest?.('.label-name-cell'))
    .find((item) => item?.closest('.label-table'));
  const anchors = [...document.querySelectorAll('.label-table .label-name-cell')];
  const bodyRect = document.querySelector('.label-table .el-table__body-wrapper')?.getBoundingClientRect();
  const isInsideBody = bodyRect
    && clientX >= bodyRect.left
    && clientX <= bodyRect.right
    && clientY >= bodyRect.top
    && clientY <= bodyRect.bottom;
  const fallback = isInsideBody
    ? anchors.find((item) => {
      const rect = item.getBoundingClientRect();
      return clientY >= rect.top && clientY <= rect.bottom;
    })
    : null;
  const target = element || fallback;
  if (!target) return null;
  const label = selectedSeries.value?.labels.find((item) => item.id === target.dataset.labelId);
  return label ? { element: target, label } : null;
}

function startLabelPointerDrag(label, event) {
  if (!event.isPrimary || (event.pointerType === 'mouse' && event.button !== 0)) return;
  if (labelPointerSession) finishLabelPointerDrag();

  const element = event.currentTarget;
  labelPointerSession = {
    element,
    pointerId: event.pointerId,
    labelId: label.id,
    startX: event.clientX,
    startY: event.clientY,
    active: false,
    sourceRow: element.closest('tr'),
    targetRow: null,
    preview: null,
  };
  labelDrag.pressedId = label.id;
  element.setPointerCapture?.(event.pointerId);
  window.addEventListener('pointermove', handleLabelPointerMove, { passive: false });
  window.addEventListener('pointerup', handleLabelPointerUp, { passive: false });
  window.addEventListener('pointercancel', cancelLabelPointerDrag);
  window.addEventListener('blur', cancelLabelPointerDrag);
}

function handleLabelPointerMove(event) {
  const session = labelPointerSession;
  if (!session || event.pointerId !== session.pointerId) return;

  if (!session.active) {
    const distance = Math.hypot(event.clientX - session.startX, event.clientY - session.startY);
    if (distance < 8) return;
    session.active = true;
    labelDrag.sourceId = session.labelId;
    labelDrag.overId = session.labelId;
    session.sourceRow?.classList.add('is-label-drag-source');
    createLabelDragPreview(session);
    document.body.classList.add('is-dragging-labels');
  }

  event.preventDefault();
  const target = labelElementAtPoint(event.clientX, event.clientY);
  labelDrag.overId = target?.label.id || '';
  setLabelDragTarget(target);
  updateLabelDragPreview(event.clientX, event.clientY);
}

function reorderLabelAtDrop(sourceId, target, clientY) {
  if (!target || !selectedSeries.value) return;
  const ordered = selectedLabels.value;
  const sourceIndex = ordered.findIndex((item) => item.id === sourceId);
  const targetIndex = ordered.findIndex((item) => item.id === target.label.id);
  if (sourceIndex < 0 || targetIndex < 0) return;

  let insertionIndex = targetIndex;
  const targetRect = target.element.getBoundingClientRect();
  if (clientY > targetRect.top + (targetRect.height / 2)) insertionIndex += 1;
  if (sourceIndex < insertionIndex) insertionIndex -= 1;

  if (sourceIndex !== insertionIndex) {
    const nextOrder = ordered.slice();
    const [movedLabel] = nextOrder.splice(sourceIndex, 1);
    nextOrder.splice(insertionIndex, 0, movedLabel);
    nextOrder.forEach((item, index) => {
      item.order = index + 1;
    });
    showNotice('标签顺序已调整，请点击保存配置');
  }
}

function handleLabelPointerUp(event) {
  const session = labelPointerSession;
  if (!session || event.pointerId !== session.pointerId) return;

  if (session.active) {
    event.preventDefault();
    reorderLabelAtDrop(
      session.labelId,
      labelElementAtPoint(event.clientX, event.clientY),
      event.clientY,
    );
  }
  finishLabelPointerDrag();
}

function cancelLabelPointerDrag() {
  finishLabelPointerDrag();
}

function relativeVideo(offset) {
  const videos = filteredVideos.value;
  const index = videos.findIndex((video) => video.path === state.selectedVideoPath);
  return videos[index + offset] || null;
}

function moveVideo(offset) {
  const next = relativeVideo(offset);
  if (next) selectVideo(next.path);
}

function nextUnannotatedVideo() {
  const videos = filteredVideos.value;
  const index = videos.findIndex((video) => video.path === state.selectedVideoPath);
  return videos.slice(index + 1).find((video) => !video.annotated)
    || videos.find((video) => !video.annotated);
}

async function saveCurrent(goNext) {
  if (!state.selectedProject || !state.selectedVideoPath || state.savingAction) return;
  state.savingAction = goNext ? 'next' : 'save';
  try {
    const seriesNames = sortedSeries()
      .filter((series) => series.enabled)
      .map((series) => series.name);
    const projectPath = encodeURIComponent(state.selectedProject);
    const videoPath = encodeURIComponent(state.selectedVideoPath).replaceAll('%2F', '/');
    const savePath = `/api/projects/${projectPath}/labels/${videoPath}`;

    await api(savePath, {
      method: 'PUT',
      body: JSON.stringify({ labels: state.draftLabels, seriesNames }),
    });
    const { videos } = await api(`/api/projects/${encodeURIComponent(state.selectedProject)}/videos`);
    state.videos = videos;
    setProjectProgress(state.selectedProject, videos);
    await nextTick();
    syncListOverflows();
    showNotice('已保存');
    if (goNext) {
      const next = nextUnannotatedVideo() || relativeVideo(1);
      if (next) await selectVideo(next.path);
    }
  } catch (error) {
    ElMessage.error(error.message || '保存失败，请重试。');
  } finally {
    state.savingAction = '';
  }
}

function updateSelectedSeries(field, value) {
  if (!selectedSeries.value) return;
  if (field === 'order') {
    selectedSeries.value.order = Number(value) || 1;
  } else if (field === 'enabled') {
    selectedSeries.value.enabled = Boolean(value);
  } else {
    selectedSeries.value[field] = String(value ?? '').trim();
  }
}

function updateLabelField(label, field, value) {
  if (field === 'hotkey') {
    label.hotkey = String(value ?? '').slice(0, 1).toUpperCase();
    return;
  }
  label[field] = value;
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
  state.view = 'labels';
  showNotice('已新增标签系列');
}

async function deleteSeries() {
  const series = selectedSeries.value;
  const message = `删除标签系列「${series?.name || '未命名系列'}」？对应 CSV 列会在保存配置后删除。`;
  if (!series || !(await confirmDelete(message))) return;
  state.labelsConfig.series = state.labelsConfig.series.filter((item) => item.id !== series.id);
  state.selectedSeriesId = sortedSeries()[0]?.id || '';
  showNotice('标签系列已删除');
}

function addLabel() {
  if (!selectedSeries.value) return;
  selectedSeries.value.labels.push({
    id: uniqueId('label'),
    name: '',
    color: randomLabelColor(),
    hotkey: '',
    enabled: true,
    description: '',
    order: selectedSeries.value.labels.length + 1,
  });
  showNotice('已新增标签');
}

async function deleteLabel(labelId) {
  const series = selectedSeries.value;
  const label = series?.labels.find((item) => item.id === labelId);
  const message = `删除标签「${label?.name || '未命名标签'}」？对应 CSV 值会在保存配置后清空。`;
  if (!series || !label || !(await confirmDelete(message))) return;
  series.labels = series.labels.filter((item) => item.id !== labelId);
  showNotice('标签已删除');
}

async function saveLabelConfig() {
  const validation = validateLabelsConfig();
  if (!validation.valid) {
    ElMessage.error(validation.message);
    return;
  }
  state.configSaving = true;
  try {
    await api('/api/labels', {
      method: 'PUT',
      body: JSON.stringify(state.labelsConfig),
    });
    await loadLabels();
    if (state.selectedProject) await selectProject(state.selectedProject);
    showNotice('标签配置已保存并迁移 CSV');
  } catch (error) {
    ElMessage.error(error.message || '标签配置保存失败，请重试。');
  } finally {
    state.configSaving = false;
  }
}

function validateLabelsConfig() {
  const seriesNameMap = new Map();
  for (const series of state.labelsConfig.series) {
    const seriesName = series.name.trim();
    if (!seriesName) {
      return { valid: false, message: '标签系列名不能为空' };
    }
    if (seriesNameMap.has(seriesName)) {
      return {
        valid: false,
        message: `标签系列名不能重复：${seriesName}`,
      };
    }
    seriesNameMap.set(seriesName, true);

    const labelNameMap = new Map();
    for (const label of series.labels ?? []) {
      const labelName = label.name.trim();
      if (!labelName) {
        return {
          valid: false,
          message: `标签系列「${seriesName}」内的标签名不能为空`,
        };
      }
      if (labelNameMap.has(labelName)) {
        return {
          valid: false,
          message: `标签系列「${seriesName}」内标签名不能重复：${labelName}`,
        };
      }
      labelNameMap.set(labelName, true);
    }
  }
  return { valid: true, message: '' };
}

async function confirmDelete(message) {
  try {
    await ElMessageBox.confirm(message, '确认删除', {
      confirmButtonText: '确认删除',
      cancelButtonText: '取消',
      type: 'warning',
      distinguishCancelAndClose: true,
    });
    return true;
  } catch {
    return false;
  }
}

function handleHotkeys(event) {
  const target = event.target;
  const isEditing = target instanceof HTMLElement
    && target.closest('input, textarea, select, button, [contenteditable="true"]');
  if (isEditing) return;

  const player = videoPlayer.value;
  const key = event.key.toUpperCase();

  if (event.code === 'Space' && player) {
    event.preventDefault();
    if (player.paused) player.play().catch(() => {});
    else player.pause();
    return;
  }
  if (event.key === 'ArrowLeft' && player) {
    event.preventDefault();
    player.currentTime = Math.max(0, player.currentTime - 1 / 30);
    return;
  }
  if (event.key === 'ArrowRight' && player) {
    event.preventDefault();
    player.currentTime += 1 / 30;
    return;
  }
  if (event.key === 'ArrowUp') {
    event.preventDefault();
    moveVideo(-1);
    return;
  }
  if (event.key === 'ArrowDown') {
    event.preventDefault();
    moveVideo(1);
    return;
  }
  if (event.key === 'Enter') {
    event.preventDefault();
    saveCurrent(true);
    return;
  }
  if (event.key === '/' || event.code === 'Slash') {
    event.preventDefault();
    saveCurrent(false);
    return;
  }
  if (key === 'J' && player) {
    player.currentTime = Math.max(0, player.currentTime - 5);
    return;
  }
  if (key === 'L' && player) {
    player.currentTime += 5;
    return;
  }
  if (['1', '2', '3'].includes(event.key) && player) {
    playbackRate.value = { 1: 0.5, 2: 1, 3: 2 }[event.key];
    player.playbackRate = playbackRate.value;
    showNotice(`播放速度 ${playbackRate.value}x`);
    return;
  }

  activeSeries.value.forEach((series) => {
    activeLabels(series).forEach((label) => {
      if (label.hotkey && label.hotkey.toUpperCase() === key) {
        state.draftLabels[series.name] = label.name;
      }
    });
  });
}

function showNotice(message) {
  notice.value = message;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => {
    notice.value = '';
  }, 3200);
}

function randomLabelColor() {
  return `#${Math.floor(Math.random() * 0xffffff)
    .toString(16)
    .padStart(6, '0')}`;
}

function uniqueId(prefix) {
  return [
    prefix,
    Date.now().toString(36),
    Math.random().toString(36).slice(2, 7),
  ].join('-');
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

const reloadPage = () => window.location.reload();

onMounted(() => {
  window.addEventListener('keydown', handleHotkeys);
  window.addEventListener('resize', resetWorkspaceLayout);
  window.addEventListener('resize', syncListOverflows);
  init();
});

onBeforeUnmount(() => {
  stopResize();
  finishSeriesPointerDrag();
  finishLabelPointerDrag();
  window.removeEventListener('keydown', handleHotkeys);
  window.removeEventListener('resize', resetWorkspaceLayout);
  window.removeEventListener('resize', syncListOverflows);
  clearTimeout(noticeTimer);
  clearTimeout(seriesClickResetTimer);
});

</script>
