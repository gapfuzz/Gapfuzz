'use strict';

// Preserve links from the previous single-page site.
function legacyRoute() {
  const hash = location.hash.slice(1);
  const examples = ['tinyxml2', 'pugixml', 'cjson', 'jsoncpp', 'zlib', 'expat', 'json-c', 'libyaml'];
  if (hash === 'analyzer' || examples.includes(hash)) {
    location.replace('analyzer.html' + (hash === 'analyzer' ? '' : '#' + hash));
  } else if (hash === 'home' || hash === 'about') {
    location.replace(hash === 'home' ? '#main' : '#architecture');
  }
}
window.addEventListener('hashchange', legacyRoute);
legacyRoute();

const results = JSON.parse(document.getElementById('evaluation-data').textContent);
const modes = document.querySelectorAll('[data-mode]');
const note = document.getElementById('comparison-note');
for (const button of modes) {
  button.disabled = false;
  button.addEventListener('click', () => {
    const equal = button.dataset.mode === 'equal';
    for (const control of modes) control.setAttribute('aria-pressed', String(control === button));
    note.textContent = equal
      ? 'C의 총 퍼징 시간을 A·B와 맞춘 비교입니다. 일부 기록은 코퍼스 파일 시각으로 근사했으며, 각 보고서에 조건이 표시되어 있습니다.'
      : 'C는 기존 하네스를 수정하고 확장 하네스 1개를 더 실행하므로, A보다 총 CPU 시간이 많습니다.';
    for (const result of results) {
      const row = document.getElementById('result-' + result.id);
      const value = equal ? result.equal : result.improved;
      const delta = equal ? result.equal_delta : result.delta;
      row.querySelector('[data-improved-bar]').style.width = value + '%';
      row.querySelector('[data-improved-value]').textContent = value.toFixed(1);
      row.querySelector('[data-delta]').textContent = '+' + delta.toFixed(1);
      row.querySelector('[data-bars]').setAttribute('aria-label', `분기 커버리지: 기준 ${result.base.toFixed(1)}%, 적용 후 ${value.toFixed(1)}%`);
    }
  });
}

const copy = document.querySelector('[data-copy]');
copy.disabled = false;
copy.addEventListener('click', async () => {
  const code = document.getElementById(copy.dataset.copy);
  const status = document.getElementById('copy-status');
  try {
    await navigator.clipboard.writeText(code.textContent);
    copy.textContent = '복사 완료';
    status.textContent = '실행 명령을 클립보드에 복사했습니다.';
  } catch {
    const range = document.createRange();
    range.selectNodeContents(code);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    copy.textContent = '명령 선택됨';
    status.textContent = '자동 복사가 지원되지 않아 명령을 선택했습니다. 복사 단축키를 사용하세요.';
  }
  window.setTimeout(() => { copy.textContent = '명령 복사'; }, 2500);
});
