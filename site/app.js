'use strict';

const pages = [...document.querySelectorAll('[data-page]')];
const labels = {home: 'Home', why: '00. Overview', results: '01. Results', architecture: '02. How It Works', project: '03. Resources'};
const navigation = document.getElementById('section-nav');

function route(focus = false) {
  const hash = location.hash.slice(1);
  const current = pages.find(page => !page.hidden)?.dataset.page || 'home';
  const pageName = hash === 'start' ? 'home' : hash === 'scope' || hash.startsWith('result-') ? 'results'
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
    : hash === 'scope' || hash.startsWith('result-') ? document.getElementById(hash)
    : hash === 'main' ? document.getElementById('main')
    : document.getElementById(pageName === 'home' ? 'hero-title' : pageName + '-title');
  requestAnimationFrame(() => {
    if (focus && target) {
      target.setAttribute('tabindex', '-1');
      target.focus({preventScroll: true});
    }
    if ((hash === 'start' || hash === 'scope' || hash.startsWith('result-')) && target) {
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

// A subtle pointer response on the hero; never track touch or reduced-motion input.
const hero = document.querySelector('.hero');
const art = document.querySelector('.hero-art');
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
function resetHero() {
  for (const key of ['--tilt-x', '--tilt-y', '--move-x', '--move-y']) art.style.removeProperty(key);
}
hero.addEventListener('pointermove', event => {
  if (!finePointer.matches || reducedMotion.matches) return;
  const rect = hero.getBoundingClientRect();
  const x = (event.clientX - rect.left) / rect.width - .5;
  const y = (event.clientY - rect.top) / rect.height - .5;
  art.style.setProperty('--tilt-x', (-y * 6).toFixed(2) + 'deg');
  art.style.setProperty('--tilt-y', (x * 8).toFixed(2) + 'deg');
  art.style.setProperty('--move-x', (x * 10).toFixed(2) + 'px');
  art.style.setProperty('--move-y', (y * 8).toFixed(2) + 'px');
});
hero.addEventListener('pointerleave', resetHero);
finePointer.addEventListener('change', resetHero);
reducedMotion.addEventListener('change', resetHero);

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
      ? '빠진 호출과 고정된 인자를 바꾸면, 입력이 새로운 경로로 이어집니다.'
      : '입력은 바뀌어도, 하네스가 만들지 않은 경로는 실행되지 않습니다.';
  });
}
