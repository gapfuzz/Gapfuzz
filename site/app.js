'use strict';

const pages = [...document.querySelectorAll('[data-page]')];
const labels = {home: 'Home', why: '00. Overview', results: '02. Results', architecture: '01. How It Works', project: '03. Resources'};
const navigation = document.getElementById('section-nav');

function route(focus = false) {
  const hash = location.hash.slice(1);
  const current = pages.find(page => !page.hidden)?.dataset.page || 'home';
  const resultAnchor = hash === 'scope' || hash === 'method' || hash.startsWith('result-');
  const pageName = hash === 'start' ? 'home' : resultAnchor ? 'results'
    : hash === 'about' ? 'architecture' : hash === 'main' ? current : labels[hash] ? hash : 'home';
  for (const page of pages) page.hidden = page.dataset.page !== pageName;
  document.getElementById('page-bar').hidden = pageName === 'home';
  document.getElementById('page-label').textContent = labels[pageName];
  for (const link of navigation.querySelectorAll('a')) {
    const active = link.hash === (hash === 'start' ? '#start' : '#' + pageName);
    if (active) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  document.title = pageName === 'home' ? 'GapFuzz — 퍼저가 확인할 수 있는 코드 범위를 넓힙니다' : labels[pageName] + ' · GapFuzz';
  const target = hash === 'start' ? document.getElementById('start-title')
    : resultAnchor ? document.getElementById(hash)
    : hash === 'main' ? document.getElementById('main')
    : document.getElementById(pageName === 'home' ? 'hero-title' : pageName + '-title');
  if (hash === 'method' && target) target.open = true;
  requestAnimationFrame(() => {
    if (focus && target) {
      target.setAttribute('tabindex', '-1');
      target.focus({preventScroll: true});
    }
    if ((hash === 'start' || resultAnchor) && target) {
      target.scrollIntoView({behavior: 'instant', block: 'start'});
    } else window.scrollTo({top: 0, behavior: 'instant'});
  });
}
window.addEventListener('hashchange', () => route(true));
for (const link of document.querySelectorAll('a[href^="#"]')) {
  link.addEventListener('click', event => {
    if (link.hash === location.hash) {
      event.preventDefault();
      route(true);
    }
  });
}
route();

const results = JSON.parse(document.getElementById('evaluation-data').textContent);
const modes = [...document.querySelectorAll('[data-mode]')];
const comparison = document.getElementById('comparison');
const note = document.getElementById('comparison-note');
let budget = 'full';
function updateComparison() {
  const pair = comparison.value;
  if (pair === 'ab') budget = 'full';
  const equal = budget === 'equal';
  const first = pair === 'bc' ? 'B' : 'A';
  const second = pair === 'ab' ? 'B' : 'C';
  for (const button of modes) {
    button.disabled = pair === 'ab';
    button.setAttribute('aria-pressed', String(button.dataset.mode === budget));
  }
  document.getElementById('base-label').textContent = first === 'A' ? 'A · OSS-Fuzz 기준' : 'B · 기존 하네스 수정';
  document.getElementById('improved-label').textContent = second === 'B' ? 'B · 기존 하네스 수정' : equal ? 'C · 동일 계산량' : 'C · 수정 + API 확장';
  document.getElementById('coverage-column').textContent = `${first} → ${second}${equal ? ' (동일 계산량)' : ''}`;
  note.textContent = pair === 'ab'
    ? 'A와 B는 하네스 수와 총 퍼징 시간이 같습니다. 기존 하네스를 수정한 효과만 비교합니다.'
    : equal ? 'C의 총 퍼징 시간을 A·B와 맞춘 비교입니다. 일부 기록은 코퍼스 파일 시각으로 근사했으며, 각 보고서에 조건이 표시되어 있습니다.'
    : `C는 ${first}보다 하네스 1개를 더 실행하므로 총 CPU 시간이 많습니다. 동일 총 계산량 모드에서도 비교할 수 있습니다.`;
  const deltaKey = pair === 'ab' ? 'ab_delta' : pair === 'bc' ? (equal ? 'bc_equal_delta' : 'bc_delta') : (equal ? 'equal_delta' : 'delta');
  for (const result of [...results].sort((a, b) => b[deltaKey] - a[deltaKey])) {
    const row = document.getElementById('result-' + result.id);
    const base = pair === 'bc' ? result.fixed : result.base;
    const value = pair === 'ab' ? result.fixed : equal ? result.equal : result.improved;
    const delta = result[deltaKey];
    row.querySelector('[data-base-bar]').style.width = base + '%';
    row.querySelector('[data-base-value]').textContent = base.toFixed(1);
    row.querySelector('[data-improved-bar]').style.width = value + '%';
    row.querySelector('[data-improved-value]').textContent = value.toFixed(1);
    row.querySelector('[data-delta]').textContent = (delta >= 0 ? '+' : '') + delta.toFixed(1);
    row.querySelector('[data-bars]').setAttribute('aria-label', `분기 커버리지: ${first} ${base.toFixed(1)}%, ${second}${equal ? ' 동일 계산량' : ''} ${value.toFixed(1)}%`);
    row.parentNode.appendChild(row);
  }
}
comparison.disabled = false;
comparison.addEventListener('change', updateComparison);
for (const button of modes) button.addEventListener('click', () => {
  budget = button.dataset.mode;
  updateComparison();
});
updateComparison();

for (const copy of document.querySelectorAll('[data-copy]')) {
  copy.disabled = false;
  let resetTimer;
  copy.addEventListener('click', async () => {
    const code = document.getElementById(copy.dataset.copy);
    const status = document.getElementById(copy.dataset.copy + '-status');
    window.clearTimeout(resetTimer);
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
    resetTimer = window.setTimeout(() => { copy.textContent = copy.dataset.copyLabel; }, 2500);
  });
}

// Keep both diagrams in sync, while always respecting the system motion setting.
const motionButtons = [...document.querySelectorAll('[data-motion-toggle]')];
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let motionPaused = false;
try { motionPaused = localStorage.getItem('gapfuzz-motion-paused') === 'true'; } catch {}
function updateMotion() {
  const reduced = reducedMotion.matches;
  document.documentElement.dataset.motionPaused = String(motionPaused || reduced);
  for (const button of motionButtons) {
    button.disabled = reduced;
    button.setAttribute('aria-pressed', String(motionPaused || reduced));
    button.setAttribute('aria-label', reduced ? '시스템 동작 줄이기 설정으로 애니메이션 중지됨' : motionPaused ? '애니메이션 재생' : '애니메이션 일시정지');
    button.querySelector('[data-motion-label]').textContent = reduced ? '동작 줄이기 적용됨' : motionPaused ? '재생' : '일시정지';
    button.querySelector('.motion-icon').textContent = motionPaused && !reduced ? '▶' : 'Ⅱ';
  }
}
for (const button of motionButtons) button.addEventListener('click', () => {
  motionPaused = !motionPaused;
  try { localStorage.setItem('gapfuzz-motion-paused', String(motionPaused)); } catch {}
  updateMotion();
});
reducedMotion.addEventListener('change', updateMotion);
updateMotion();

// The illustration describes reachability, not a measured result.
const reachDemo = document.querySelector('.reach-demo');
const reachButtons = [...document.querySelectorAll('[data-reach]')];
for (const button of reachButtons) {
  button.disabled = false;
  button.addEventListener('click', () => {
    const open = button.dataset.reach === 'open';
    reachDemo.dataset.state = open ? 'open' : 'blocked';
    for (const control of reachButtons) control.setAttribute('aria-pressed', String(control === button));
    document.getElementById('reach-status').textContent = open
      ? '하네스의 차단이 해제되면, 입력이 경로를 따라 사각지대까지 도달합니다.'
      : '입력이 X에서 차단됩니다. 그 뒤의 사각지대에는 도달하지 못합니다.';
  });
}
