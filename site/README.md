# GapFuzz 프로젝트 사이트

공개 주소: https://gapfuzz.github.io/
배포 저장소: https://github.com/gapfuzz/gapfuzz.github.io

홈은 최신 프로젝트 설명과 최종 실험 결과를 보여 줍니다. 기존 분석기는 `analyzer.html`에서 개발 단계 진단 예시로 유지합니다. 분석기의 8개 라이브러리 기록은 최종 10개 라이브러리 집계와 실험 조건이 다릅니다.

## 수정과 빌드

- `index.src.html`: 홈의 소개, 평가 범위, 아키텍처, 빠른 시작
- `styles.css`, `app.js`: 반응형 화면, 비교 조건 전환, 명령 복사
- `analyzer.src.html`, `data.json`: 개발 단계 진단 예시와 로컬 `gap.json` 뷰어
- `build_site.py`: 두 HTML 생성. Python 표준 라이브러리만 사용
- `index.html`, `analyzer.html`: 생성물. 직접 수정하지 않고 빌드로 갱신

```bash
python3 site/build_site.py
python3 -m http.server 8765 --bind 127.0.0.1 --directory site
```

`http://127.0.0.1:8765/`에서 데스크톱·모바일 화면, 비교 조건 전환, 진단 예시를 확인합니다.

그래프는 `evaluation/results/<라이브러리>/union_1h/`의 회차별 JSON에서 계산하고 `UNION.md`와 대조합니다. 상승폭은 같은 회차끼리 비교한 차이의 중앙값입니다. 동일 계산량 모드도 회차별 차이로 계산합니다. expat은 README의 최종 집계 기준에 따라 제외합니다. 홈의 요약 수치·집계 제외 사유·안정성 설명을 수정할 때는 루트 README를 함께 확인하세요.

## 배포

이 저장소의 `.github/workflows/pages.yml`은 활성화된 경우 빌드 후 배포용 파일을 `gapfuzz-site` 아티팩트로 제공합니다. 워크플로가 수동 비활성화된 상태에서는 위 로컬 빌드 절차를 사용합니다. 공개 사이트는 별도 저장소 `gapfuzz/gapfuzz.github.io`의 `main` 루트에서 GitHub Pages로 배포됩니다.

로컬 빌드 후 아래 다섯 파일을 배포 저장소에 복사하고, `.nojekyll`을 둔 상태로 커밋·푸시합니다.

```text
index.html
analyzer.html
styles.css
app.js
.nojekyll
```

Pages 빌드 완료 후 공개 주소의 응답과 실제 화면을 확인합니다. 프로젝트의 `site/`와 배포 저장소 양쪽에 같은 생성물을 반영해야 합니다.
