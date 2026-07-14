export function statusShortText(annotationStatus) {
  return {
    full: '全',
    partial: '半',
    none: '未',
  }[annotationStatus] ?? (annotationStatus ? '全' : '未');
}

export function toggleSeriesLabel(draftLabels, seriesName, labelName) {
  const next = { ...draftLabels };
  if (next[seriesName] === labelName) {
    delete next[seriesName];
  } else {
    next[seriesName] = labelName;
  }
  return next;
}
