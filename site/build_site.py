"""Build the project home with Python's standard library.

Usage: python3 site/build_site.py
Sources: index.src.html, evaluation/results/.
"""
from __future__ import annotations

import html
import hashlib
import json
import re
import statistics
import subprocess
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
RESULTS = ROOT / 'evaluation' / 'results'
LIBRARIES = {
    'cjson': 'cJSON', 'http-parser': 'http-parser', 'json-c': 'json-c',
    'jsoncpp': 'jsoncpp', 'libucl': 'libucl', 'libyaml': 'libyaml',
    'pugixml': 'pugixml', 'tinyxml2': 'TinyXML2', 'yyjson': 'yyjson', 'zlib': 'zlib',
}
REPO = 'https://github.com/gapfuzz/Gapfuzz'


def trials(lib: str, side: str) -> dict[int, float]:
    records = [json.loads(p.read_text(encoding='utf-8'))
               for p in sorted((RESULTS / lib / 'union_1h' / side).glob('r*.json'))]
    data = {r['trial']: float(r['coverage']['branches']['pct']) for r in records}
    if len(records) != 10 or set(data) != set(range(1, 11)):
        raise ValueError(f'{lib}/{side}: expected ten distinct trials')
    if any(not 0 <= value <= 100 for value in data.values()):
        raise ValueError(f'{lib}/{side}: invalid coverage')
    return data


def result_data() -> list[dict]:
    output = []
    for lib, name in LIBRARIES.items():
        base, fixed, improved, equal = (trials(lib, side) for side in ('base', 'fixed', 'fixed_ops', 'fixed_ops_equal'))
        row = {'id': lib, 'name': name,
               'base': statistics.median(base.values()),
               'fixed': statistics.median(fixed.values()),
               'improved': statistics.median(improved.values()),
               'equal': statistics.median(equal.values()),
               'ab_delta': statistics.median(fixed[n] - base[n] for n in base),
               'bc_delta': statistics.median(improved[n] - fixed[n] for n in base),
               'bc_equal_delta': statistics.median(equal[n] - fixed[n] for n in base),
               'delta': statistics.median(improved[n] - base[n] for n in base),
               'equal_delta': statistics.median(equal[n] - base[n] for n in base)}
        # Ensure the data shown on the site agrees with the published report.
        report = (RESULTS / lib / 'UNION.md').read_text(encoding='utf-8')
        labels = {'A 기준': 'base', 'B 수정': 'fixed', 'C 수정 + gapfuzz_ops': 'improved', 'C 동일 계산량': 'equal'}
        for label, key in labels.items():
            line = next(line for line in report.splitlines() if line.startswith(f'| {label} |'))
            cells = [cell.strip() for cell in line.strip('|').split('|')]
            reported = float(re.match(r'[\d.]+', cells[4])[0])
            if abs(reported - row[key]) > .011:
                raise ValueError(f'{lib}: {key} disagrees with UNION.md')
        output.append(row)
    return sorted(output, key=lambda row: row['delta'], reverse=True)


def result_rows(data: list[dict]) -> str:
    rows = []
    for r in data:
        rows.append(f'''        <div class="coverage-row" id="result-{r['id']}" role="row">
          <a role="rowheader" href="{REPO}/blob/main/evaluation/results/{r['id']}/UNION.md">{html.escape(r['name'])}</a>
          <div class="bar-pair" role="cell" data-bars aria-label="분기 커버리지: 기준 {r['base']:.1f}%, 적용 후 {r['improved']:.1f}%">
            <div class="bar-line" aria-hidden="true"><span class="bar-track"><i class="baseline" data-base-bar style="width:{r['base']:.3f}%"></i></span><span class="bar-value" data-base-value>{r['base']:.1f}</span></div>
            <div class="bar-line" aria-hidden="true"><span class="bar-track"><i class="improved" data-improved-bar style="width:{r['improved']:.3f}%"></i></span><span class="bar-value" data-improved-value>{r['improved']:.1f}</span></div>
          </div>
          <span class="delta" role="cell"><span data-delta>+{r['delta']:.1f}</span><small>%p</small></span>
        </div>''')
    return '\n'.join(rows)


def dataset_rows() -> str:
    rows = []
    for lib, name in sorted({**LIBRARIES, 'expat': 'expat'}.items()):
        counts = []
        for side in ('base', 'fixed', 'fixed_ops'):
            record = json.loads((RESULTS / lib / 'union_1h' / side / 'r01.json').read_text())
            counts.append(len(record['harnesses']))
        if counts[0] != counts[1] or counts[2] != counts[1] + 1:
            raise ValueError(f'{lib}: unexpected group sizes')
        status = '최종 집계 제외' if lib == 'expat' else '1시간만 포함' if lib == 'libyaml' else '1시간 · 24시간 포함'
        cells = ''.join(f'<td>{n}</td>' for n in counts)
        rows.append(f'<tr><th scope="row">{html.escape(name)}</th>{cells}<td>{status}</td></tr>')
    return '\n'.join(rows)


def long_run_rows() -> str:
    rows = []
    for lib, name in LIBRARIES.items():
        if lib == 'libyaml':
            continue
        root = RESULTS / lib / 'union_24h'
        a = json.loads((root / 'base/r01.json').read_text())['coverage']['branches']['pct']
        c = json.loads((root / 'curve/fixed_ops_3600s/r01.json').read_text())['coverage']['branches']['pct']
        rows.append(f'<tr><th scope="row"><a href="{REPO}/blob/main/evaluation/results/{lib}/UNION_24h.md">{html.escape(name)}</a></th><td>{a:.1f}%</td><td>{c:.1f}%</td><td>{c-a:+.1f}%p</td></tr>')
    return '\n'.join(rows)


def zlib_curve_rows() -> str:
    rows = []
    root = RESULTS / 'zlib/union_24h'
    for hours in (1, 6, 12, 24):
        values = []
        for side in ('base', 'fixed', 'fixed_ops'):
            path = root / (f'{side}/r01.json' if hours == 24 else f'curve/{side}_{hours*3600}s/r01.json')
            values.append(json.loads(path.read_text())['coverage']['branches']['pct'])
        cells = ''.join(f'<td>{value:.1f}%</td>' for value in values)
        rows.append(f'<tr><th scope="row">{hours}시간</th>{cells}</tr>')
    return '\n'.join(rows)


def main() -> None:
    data = result_data()
    # Only the revision of the source records matters, not later website edits.
    revision = subprocess.check_output(
        ['git', 'log', '-1', '--format=%H', '--', 'README.md', 'evaluation/results'],
        cwd=ROOT, text=True).strip()
    page = (HERE / 'index.src.html').read_text(encoding='utf-8')
    page = page.replace('<!--@@REACH_ART@@-->', (HERE / 'assets/reach-simulation.svg').read_text(encoding='utf-8'))
    page = page.replace('<!--@@HERO_ART@@-->', (HERE / 'assets/coverage-flow.svg').read_text(encoding='utf-8'))
    page = page.replace('<!--@@RESULT_ROWS@@-->', result_rows(data))
    page = page.replace('<!--@@DATASET_ROWS@@-->', dataset_rows())
    page = page.replace('<!--@@LONG_RUN_ROWS@@-->', long_run_rows())
    page = page.replace('<!--@@ZLIB_CURVE_ROWS@@-->', zlib_curve_rows())
    page = page.replace('/*@@RESULTS@@*/', json.dumps(data, ensure_ascii=False).replace('</', '<\\/'))
    page = page.replace('@@SOURCE_REV@@', revision).replace('@@SOURCE_SHORT@@', revision[:7])
    for name, token in [('styles.css', '@@CSS_REV@@'), ('app.js', '@@JS_REV@@'),
                        ('assets/social-card.png', '@@SOCIAL_REV@@')]:
        page = page.replace(token, hashlib.sha256((HERE / name).read_bytes()).hexdigest()[:12])
    if '@@' in page:
        raise ValueError('index.html: unexpanded build placeholder')
    (HERE / 'index.html').write_text(page, encoding='utf-8')
    print(f'index.html: {len(page.encode()):,} bytes')
    print(f'{len(data)} libraries, median paired improvement {statistics.median(r["delta"] for r in data):.1f}%p')


if __name__ == '__main__':
    main()
