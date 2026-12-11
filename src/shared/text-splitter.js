export function splitText3D(el) {
  if (!el || el.dataset.splitDone === '1') {
    return el ? [...el.querySelectorAll('.char-3d')] : [];
  }
  const raw = el.textContent.replace(/\s+/g, ' ').trim();
  el.setAttribute('aria-label', raw);
  el.dataset.originalText = raw;
  el.dataset.splitDone = '1';
  el.innerHTML = '';

  const chars = [];
  raw.split(' ').forEach((word, wIdx, arr) => {
    const wSpan = document.createElement('span');
    wSpan.className = 'word-3d';
    wSpan.setAttribute('aria-hidden', 'true');
    for (const ch of word) {
      const cSpan = document.createElement('span');
      cSpan.className = 'char-3d';
      cSpan.textContent = ch;
      wSpan.appendChild(cSpan);
      chars.push(cSpan);
    }
    el.appendChild(wSpan);
    if (wIdx < arr.length - 1) el.appendChild(document.createTextNode(' '));
  });
  return chars;
}

export function splitWordsOnly(el) {
  if (!el || el.dataset.splitDone === '1') {
    return el ? [...el.querySelectorAll('.word-3d')] : [];
  }
  const raw = el.textContent.replace(/\s+/g, ' ').trim();
  el.setAttribute('aria-label', raw);
  el.dataset.originalText = raw;
  el.dataset.splitDone = '1';
  el.innerHTML = '';

  const words = [];
  raw.split(' ').forEach((word, idx, arr) => {
    const span = document.createElement('span');
    span.className = 'word-3d';
    span.setAttribute('aria-hidden', 'true');
    span.textContent = word;
    el.appendChild(span);
    words.push(span);
    if (idx < arr.length - 1) el.appendChild(document.createTextNode(' '));
  });
  return words;
}

export function restoreSplitText(el) {
  if (!el || el.dataset.splitDone !== '1') return;
  el.textContent = el.dataset.originalText || el.textContent;
  delete el.dataset.splitDone;
}
