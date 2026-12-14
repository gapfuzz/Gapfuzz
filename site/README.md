# GapFuzz 프로젝트 사이트

공개 주소: https://gapfuzz.github.io/
배포 저장소: https://github.com/gapfuzz/gapfuzz.github.io

메인 홈은 핵심 소개와 빠른 시작으로 구성합니다. 메뉴에서 ‘왜 GapFuzz인가?’, 실험 결과, 작동 방식, 프로젝트 자료를 각각 열 수 있습니다. URL 해시와 브라우저 뒤로 가기를 지원합니다. 진단 예시 페이지는 제공하지 않습니다.

## 수정과 빌드

- `index.src.html`: 소개, 실험 설계·범위, 아키텍처, 빠른 시작
- `styles.css`, `app.js`: 반응형 화면, 메뉴·화면 전환, A/B/C·시간 조건 비교, 명령 복사
- `assets/`: 프로젝트 배경 이미지, 장식 SVG, 자체 호스팅 글꼴과 라이선스
- `build_site.py`: HTML 생성. Python 표준 라이브러리만 사용
- `index.html`: 생성물. 직접 수정하지 않고 빌드로 갱신

```bash
python3 site/build_site.py
python3 -m http.server 8765 --bind 127.0.0.1 --directory site
```

`http://127.0.0.1:8765/`에서 데스크톱·모바일 화면, 메뉴 이동, 비교 조건 전환을 확인합니다.

## 내용과 출처

최종 발표 자료 `gapfuzz 최종 발표 (3).pdf`의 배경(3~5쪽), 전체 구조·진단·검증(7~9쪽), 실험 설계·결과(10~17쪽), 후속 과제(19쪽)를 바탕으로 설명을 구성했습니다. 수치와 중단 원인은 최신 루트 README 및 저장소 실험 기록을 우선합니다. 특히 cJSON의 중단 원인은 최신 기록의 NaN→int 변환 UB 분류를 사용합니다.

- `assets/harness-blind-spots.png`: 발표 4쪽의 개념을 내장 이미지 생성 도구로 재디자인한 흑백 도식. 슬라이드 캡처와 원본 이미지는 배포하지 않습니다. 생성 프롬프트는 `ASSETS.md`에 기록합니다.
- 전체 아키텍처·수정 검증 루프: 슬라이드 7·9쪽과 최신 README를 바탕으로 HTML/CSS 도식으로 재구성합니다. 모바일에서는 세로 흐름으로 전환하고, 글자를 이미지에 굽지 않아 확대해도 선명합니다.
- 마우스 상호작용: 메인 그래픽의 커서 반응, 카드·노드 강조, 그래프 전환을 제공합니다. `prefers-reduced-motion`에서는 움직임을 끕니다.
- `assets/coverage-cubes.svg`: 직접 작성한 장식용 벡터 이미지. 다운로드한 디자인 참고 이미지 `EX8 Software.jpeg`의 흑백, 픽셀 타이포그래피, 가는 구분선과 입체 격자 분위기를 적용했습니다. 참고 이미지 자체는 배포하지 않습니다.
- `assets/fonts/Silkscreen-Regular.ttf`: Google Fonts의 Silkscreen. SIL Open Font License는 같은 폴더의 `OFL.txt`에 포함합니다. 출처: https://github.com/google/fonts/tree/main/ofl/silkscreen

분기 커버리지 그래프는 `evaluation/results/<라이브러리>/union_1h/`의 `base`, `fixed`, `fixed_ops`, `fixed_ops_equal` 회차별 JSON에서 계산하고 `UNION.md`와 대조합니다. 상승폭은 같은 회차끼리 비교한 차이의 중앙값이며, A→B·B→C·A→C를 각각 계산합니다. A→B는 원래 총 시간이 같으므로 시간 보정 전환을 비활성화합니다. expat은 최종 집계에서 제외합니다.

라이브러리·하네스 수 표도 원본 JSON에서 생성합니다. 장시간 비교와 zlib 시간대별 표는 `union_24h/`의 최종·중간 기록을 사용합니다. 24시간 1회 실험은 1시간 10회 중앙값과 구분하며, libyaml과 expat을 제외한 9개를 비교합니다.

## 배포

`.github/workflows/pages.yml`은 활성화된 경우 빌드 후 배포용 파일을 `gapfuzz-site` 아티팩트로 제공합니다. 워크플로가 수동 비활성화된 상태에서는 위 로컬 빌드 절차를 사용합니다. 공개 사이트는 별도 저장소 `gapfuzz/gapfuzz.github.io`의 `main` 루트에서 GitHub Pages로 배포됩니다.

로컬 빌드 후 아래 파일·디렉터리를 배포 저장소에 복사하고 커밋·푸시합니다.

```text
index.html
styles.css
app.js
assets/
.nojekyll
```

Pages 빌드 완료 후 공개 주소와 이미지·글꼴의 응답, 실제 화면을 확인합니다. 프로젝트의 `site/`와 배포 저장소 양쪽에 같은 생성물을 반영해야 합니다.
