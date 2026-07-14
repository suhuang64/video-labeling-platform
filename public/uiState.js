export function statusShortText(annotated) {
  return annotated ? '已' : '未';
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

