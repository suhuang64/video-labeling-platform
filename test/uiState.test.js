import test from 'node:test';
import assert from 'node:assert/strict';

import {
  statusShortText,
  toggleSeriesLabel,
} from '../public/uiState.js';

test('statusShortText returns compact Chinese video status', () => {
  assert.equal(statusShortText(true), '已');
  assert.equal(statusShortText(false), '未');
});

test('toggleSeriesLabel selects a new value and clears the same value', () => {
  assert.deepEqual(toggleSeriesLabel({}, '阶段', '切开'), { '阶段': '切开' });
  assert.deepEqual(toggleSeriesLabel({ '阶段': '切开', '质量': '好' }, '阶段', '切开'), { '质量': '好' });
  assert.deepEqual(toggleSeriesLabel({ '阶段': '切开' }, '阶段', '剥离'), { '阶段': '剥离' });
});

